import { showMessage, showProgress } from '../ui/dialog.ts';
import { byId } from '../ui/dom.ts';

const urlInput = byId('ytLink', HTMLInputElement);
const form = byId('downloadForm', HTMLFormElement);

/** Asks the server to prepare the file and returns the address to download it from. */
async function prepareDownload(url: string, format: string, signal: AbortSignal): Promise<string> {
  const response = await fetch('/download', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, format }),
    signal,
  });
  const body = (await response.json()) as { url: string; error?: string };
  if (!response.ok) throw new Error(body.error);
  return body.url;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const url = urlInput.value.trim();
  if (!url) {
    showMessage('Link missing', 'Enter a YouTube URL.');
    return;
  }

  const format = String(new FormData(form).get('format'));
  const controller = new AbortController();
  const closeProgress = showProgress('Preparing your file', 'Long videos can take a few minutes.', () =>
    controller.abort(),
  );
  try {
    window.location.href = await prepareDownload(url, format, controller.signal);
    closeProgress();
  } catch (error) {
    if (controller.signal.aborted) return;
    closeProgress();
    showMessage('Download failed', error instanceof Error ? error.message : String(error));
  }
});
