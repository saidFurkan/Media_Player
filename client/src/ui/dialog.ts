function openDialog(title: string, content: string | HTMLElement, buttonLabel: string): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  dialog.className = 'dialog';
  const heading = document.createElement('h2');
  heading.id = 'dialogTitle';
  heading.textContent = title;
  dialog.setAttribute('aria-labelledby', heading.id);
  let body = content;
  if (typeof body === 'string') {
    const paragraph = document.createElement('p');
    paragraph.textContent = body;
    body = paragraph;
  }
  const button = document.createElement('button');
  button.className = 'button';
  button.type = 'button';
  button.textContent = buttonLabel;
  button.addEventListener('click', () => dialog.close());
  dialog.append(heading, body, button);
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

export function showMessage(title: string, content: string | HTMLElement): void {
  openDialog(title, content, 'Close');
}

/** Shows a waiting dialog. Returns a function that closes it without calling onCancel. */
export function showProgress(title: string, text: string, onCancel: () => void): () => void {
  const dialog = openDialog(title, text, 'Cancel');
  const bar = document.createElement('div');
  bar.className = 'progress';
  dialog.querySelector('p')?.after(bar);
  dialog.addEventListener('close', onCancel);
  return () => {
    dialog.removeEventListener('close', onCancel);
    dialog.close();
  };
}
