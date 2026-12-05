(() => {
  const dialog = document.querySelector("#atlanticador-dialog");
  const gallery = dialog.querySelector(".atl-gallery");
  const slides = Array.from(dialog.querySelectorAll(".atl-slide"));
  const count = dialog.querySelector("#atl-count");
  let current = 0;
  let touchStart = null;
  function render() {
    slides.forEach((slide, index) => {
      slide.hidden = index !== current;
      // Preload adjacent screens only when the presentation is opened.
      if ([current, (current + 1) % slides.length, (current - 1 + slides.length) % slides.length].includes(index)) {
        const image = slide.querySelector("img");
        if (!image.hasAttribute("src")) image.src = image.dataset.src;
      }
    });
    count.textContent = `${current + 1} / ${slides.length}`;
  }
  function move(direction) {
    current = (current + direction + slides.length) % slides.length;
    render();
  }
  dialog.querySelector("#atl-prev").addEventListener("click", () => move(-1));
  dialog.querySelector("#atl-next").addEventListener("click", () => move(1));
  document.querySelector('[data-dialog="atlanticador-dialog"]').addEventListener("click", render);
  gallery.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  gallery.addEventListener("touchstart", event => {
    touchStart = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  }, { passive: true });
  gallery.addEventListener("touchend", event => {
    if (!touchStart) return;
    const deltaX = event.changedTouches[0].clientX - touchStart.x;
    const deltaY = event.changedTouches[0].clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY)) move(deltaX < 0 ? 1 : -1);
  }, { passive: true });
  gallery.addEventListener("touchcancel", () => { touchStart = null; });
})();
