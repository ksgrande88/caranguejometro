# Galeria Mundo Bárbaro

O Caranguejômetro converte imagens para WebP e usa o Apps Script configurado em `config.js`. O script guarda as imagens em uma pasta exclusiva no Drive. A galeria lê somente os WebPs criados pelo fluxo de envio nessa pasta.

1. Crie uma pasta vazia **Mundo Bárbaro** no Drive. Mantenha a pasta privada e copie o ID que aparece depois de `/folders/` no endereço.
2. No projeto que atende o endereço de `config.js`, crie a propriedade de script `MUNDO_BARBARO_FOLDER_ID` com esse ID e acrescente `MundoBarbaro.gs`.
3. No início de `doGet(e)` e de `doPost(e)`, antes da lógica existente, inclua:

   ```js
   const gallery = mundoBarbaroRoute_(e);
   if (gallery) return gallery;
   ```

   Se o projeto ainda não tiver um `doPost`, adicione:

   ```js
   function doPost(e) {
     return mundoBarbaroRoute_(e) ||
       mundoBarbaroJson_({ error: "Operação indisponível." });
   }
   ```

4. Publique uma nova versão do mesmo deploy. Use a conta que tem acesso à pasta. O endpoint da galeria precisa responder ao público do Caranguejômetro.
5. Rode uma busca com a configuração atual e consulte `?gallery=list` no endpoint sem login. Uma pasta nova deve responder com `{"items":[]}`.
6. Publique os arquivos atualizados no GitHub Pages. Envie uma imagem de teste e abra o Caranguejômetro em outro navegador ou em janela anônima para verificar se ela aparece.

A galeria transmite o conteúdo de cada imagem pelo próprio Apps Script. O Drive pode manter a pasta privada. Cada imagem enviada pelo formulário fica visível na galeria pública. O limite por WebP é de 3 MB. Enviar o mesmo WebP outra vez reutiliza o registro existente.
