// Share, QR and copy controls for the card pages. Everything else works without JavaScript.
const byId = (id) => document.getElementById(id);
const dialog = byId('qr');
const share = byId('share');
const openQr = byId('open-qr');
const copy = byId('copy');
const status = byId('copy-status');
const { url } = copy.dataset;

openQr.addEventListener('click', () => dialog.showModal());

share.addEventListener('click', async () => {
  if (!navigator.share) return dialog.showModal();
  try {
    await navigator.share({ title: document.title, text: 'You can view my Digital Business Card here:', url });
  } catch (error) {
    // AbortError means the person closed the share sheet themselves.
    if (error.name !== 'AbortError') dialog.showModal();
  }
});

let timer;
copy.addEventListener('click', async () => {
  clearTimeout(timer);
  try {
    await navigator.clipboard.writeText(url);
    status.textContent = 'Copied';
    timer = setTimeout(() => (status.textContent = ''), 2000);
  } catch {
    status.textContent = `Couldn’t copy. The address is ${url}`;
  }
});
dialog.addEventListener('close', () => (status.textContent = ''));

// Safari doesn't support closedby="any" yet, so close on a press that starts and ends outside.
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (e) => (pressedOutside = outside(e)));
  dialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && outside(e)) dialog.close();
  });
}

openQr.hidden = share.hidden = false;
