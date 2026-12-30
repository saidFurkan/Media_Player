const POSTER_SECOND = 25;

/** Returns a canvas that shows a frame of the video once it has been decoded. */
export function createThumbnail(url: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 150;
  canvas.height = 80;

  const video = document.createElement('video');
  video.muted = true;
  video.preload = 'auto';
  video.addEventListener('loadedmetadata', () => {
    const middle = Number.isFinite(video.duration) ? video.duration / 2 : 0;
    video.currentTime = Math.min(POSTER_SECOND, middle);
  });
  video.addEventListener(
    'seeked',
    () => {
      canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
      // Lets the browser free the decoder
      video.removeAttribute('src');
      video.load();
    },
    { once: true },
  );
  video.src = url;
  return canvas;
}
