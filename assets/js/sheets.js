// About's Lab members: a portrait opens that member's design sheet in a
// dialog. The sheet is fetched only on the first open.
(() => {
  const dialog = document.querySelector('.sheet-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') {
    return;
  }
  const img = dialog.querySelector('img');

  document.querySelectorAll('.member-sheet-open').forEach((button) => {
    button.addEventListener('click', () => {
      img.src = button.dataset.sheet;
      img.alt = `${button.getAttribute('aria-label').replace(/^Open /, '')}: full body, expressions and props`;
      dialog.showModal();
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'sheet_open', { member: button.dataset.member });
      }
    });
  });

  dialog.querySelector('.sheet-dialog-close').addEventListener('click', () => dialog.close());

  // Cleared on close, so the next member's sheet never opens showing the last
  // one while it loads.
  dialog.addEventListener('close', () => {
    img.removeAttribute('src');
  });

  // A click on the backdrop lands on the dialog itself, outside its content.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
})();
