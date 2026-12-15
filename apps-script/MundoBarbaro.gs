const MUNDO_BARBARO_MAX_BYTES = 3 * 1024 * 1024;
const MUNDO_BARBARO_ID = /^[a-f0-9]{64}$/;

// No início de doGet(e) e de doPost(e), chame mundoBarbaroRoute_(e).
// Se a função retornar null, prossiga com o código original.
function mundoBarbaroRoute_(e) {
  const action = e && e.parameter && e.parameter.gallery;
  if (!["list", "image", "upload"].includes(action)) return null;
  try {
    if (Boolean(e.postData) !== (action === "upload")) {
      return mundoBarbaroJson_({ error: "Método inválido." });
    }
    const folderId = PropertiesService.getScriptProperties().getProperty("MUNDO_BARBARO_FOLDER_ID");
    if (!folderId) return mundoBarbaroJson_({ error: "A pasta da galeria ainda não foi configurada." });
    const folder = DriveApp.getFolderById(folderId);

    if (action === "list") {
      const files = folder.getFilesByType("image/webp");
      const items = [];
      while (files.hasNext()) {
        const file = files.next();
        const id = file.getName().slice(0, -5);
        if (file.getName() !== id + ".webp" || !MUNDO_BARBARO_ID.test(id)) continue;
        items.push({ ...mundoBarbaroItem_(file, id), created: file.getDateCreated().getTime() });
      }
      items.sort((a, b) => a.created - b.created || a.id.localeCompare(b.id));
      return mundoBarbaroJson_({ items });
    }

    if (action === "image") {
      const id = e.parameter.id || "";
      const file = MUNDO_BARBARO_ID.test(id) ? mundoBarbaroFile_(folder, id) : null;
      if (!file || file.getSize() > MUNDO_BARBARO_MAX_BYTES) {
        return mundoBarbaroJson_({ error: "Imagem indisponível." });
      }
      return mundoBarbaroJson_({ image: Utilities.base64Encode(file.getBlob().getBytes()) });
    }

    return mundoBarbaroUpload_(folder, e.postData.contents);
  } catch (error) {
    console.error("Erro na galeria Mundo Bárbaro", error);
    return mundoBarbaroJson_({ error: "A galeria está indisponível no momento." });
  }
}

function mundoBarbaroUpload_(folder, contents) {
  const maxEncoded = Math.ceil(MUNDO_BARBARO_MAX_BYTES / 3) * 4;
  if (!contents || contents.length > maxEncoded + 1024) {
    return mundoBarbaroJson_({ error: "A imagem convertida deve ter até 3 MB." });
  }
  let data;
  try { data = JSON.parse(contents); } catch (_) {}
  const image = data && data.image;
  const caption = data && data.caption;
  if (typeof image !== "string" || image.length > maxEncoded || image.length % 4 !== 0 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(image) || typeof caption !== "string" || caption.length > 120) {
    return mundoBarbaroJson_({ error: "Imagem ou legenda inválida." });
  }
  const bytes = Utilities.base64Decode(image);
  if (bytes.length > MUNDO_BARBARO_MAX_BYTES || !mundoBarbaroWebp_(bytes)) {
    return mundoBarbaroJson_({ error: "Envie uma imagem WebP válida de até 3 MB." });
  }
  const id = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes)
    .map(byte => (byte & 255).toString(16).padStart(2, "0")).join("");
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return mundoBarbaroJson_({ error: "Galeria ocupada. Tente novamente." });
  try {
    let file = mundoBarbaroFile_(folder, id);
    if (!file) {
      file = folder.createFile(Utilities.newBlob(bytes, "image/webp", id + ".webp"));
      file.setDescription(caption.trim());
    }
    return mundoBarbaroJson_(mundoBarbaroItem_(file, id));
  } finally {
    lock.releaseLock();
  }
}

function mundoBarbaroWebp_(bytes) {
  if (bytes.length < 20) return false;
  const ascii = (offset, size) => String.fromCharCode(...bytes.slice(offset, offset + size));
  const size = (bytes[4] & 255) + ((bytes[5] & 255) << 8) +
    ((bytes[6] & 255) << 16) + (bytes[7] & 255) * 16777216;
  return ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP" && size + 8 === bytes.length &&
    ["VP8 ", "VP8L", "VP8X"].includes(ascii(12, 4));
}

function mundoBarbaroFile_(folder, id) {
  const matches = folder.getFilesByName(id + ".webp");
  while (matches.hasNext()) {
    const file = matches.next();
    if (file.getMimeType() === "image/webp") return file;
  }
  return null;
}

function mundoBarbaroItem_(file, id) {
  return { id, caption: file.getDescription().slice(0, 120) };
}

function mundoBarbaroJson_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
