import { byId } from '../ui/dom.ts';
import { createPlayerView } from '../ui/player-view.ts';
import { createThumbnail } from '../ui/thumbnail.ts';

const video = byId('media', HTMLVideoElement);
const stage = byId('stage', HTMLElement);

// The whole stage goes full screen, so the controls stay available there
const toggleFullscreen = () => {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void stage.requestFullscreen();
};

const player = createPlayerView(video, {
  createMedia: (track) => createThumbnail(track.url),
  toggleFullscreen,
});
byId('fullscreen', HTMLButtonElement).addEventListener('click', toggleFullscreen);
video.addEventListener('click', () => player.toggle());
