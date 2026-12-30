import { formatTime } from '../player/format-time.ts';
import { Player } from '../player/player.ts';
import { Playlist, type Track } from '../player/playlist.ts';
import { showMessage } from './dialog.ts';
import { byId } from './dom.ts';
import { bindShortcuts, showShortcuts } from './keyboard.ts';
import { createTrackList } from './track-list.ts';

const SEEK_SECONDS = 5;
const VOLUME_STEP = 0.05;

interface Options {
  /** Adds something in front of each name in the list, such as a thumbnail. */
  createMedia?: (track: Track) => HTMLElement;
  /** Turns full screen on or off, on pages that support it. */
  toggleFullscreen?: () => void;
}

/** Connects the controls, playlist and keyboard shortcuts that the music and video pages share. */
export function createPlayerView(media: HTMLMediaElement, options: Options = {}): Player {
  const { createMedia, toggleFullscreen } = options;
  const playlist = new Playlist();
  const player = new Player(media, playlist);
  const renderList = createTrackList(byId('trackList', HTMLElement), playlist, player, createMedia);

  const name = byId('name', HTMLElement);
  const empty = byId('empty', HTMLElement);
  const playButton = byId('play', HTMLButtonElement);
  const previousButton = byId('previous', HTMLButtonElement);
  const nextButton = byId('next', HTMLButtonElement);
  const shuffleButton = byId('shuffle', HTMLButtonElement);
  const seek = byId('seek', HTMLInputElement);
  const currentTime = byId('currentTime', HTMLElement);
  const durationTime = byId('durationTime', HTMLElement);
  const muteButton = byId('mute', HTMLButtonElement);
  const volume = byId('volume', HTMLInputElement);
  const fileInput = byId('fileInput', HTMLInputElement);

  const setButton = (button: HTMLButtonElement, icon: string, label: string) => {
    button.querySelector('use')?.setAttribute('href', `/icons/sprite.svg#${icon}`);
    button.ariaLabel = label;
    button.title = label;
  };
  const setRange = (range: HTMLInputElement, fraction: number) => {
    range.value = String(fraction * Number(range.max));
    range.style.setProperty('--fill', `${fraction * 100}%`);
  };
  const fractionOf = (range: HTMLInputElement) => Number(range.value) / Number(range.max);

  const showTime = () => {
    const known = Number.isFinite(media.duration) && media.duration > 0;
    setRange(seek, known ? media.currentTime / media.duration : 0);
    seek.disabled = !known;
    currentTime.textContent = formatTime(media.currentTime);
    durationTime.textContent = formatTime(media.duration);
    seek.setAttribute('aria-valuetext', `${currentTime.textContent} of ${durationTime.textContent}`);
  };
  const showPlaying = () => {
    if (media.paused) setButton(playButton, 'play', 'Play');
    else setButton(playButton, 'pause', 'Pause');
    document.body.classList.toggle('playing', !media.paused);
  };
  const showVolume = () => {
    const level = player.volume;
    setRange(volume, level);
    const icon = level === 0 ? 'volume-off' : level < 0.5 ? 'volume-down' : 'volume-up';
    setButton(muteButton, icon, level === 0 ? 'Unmute' : 'Mute');
  };
  const showPlaylist = () => {
    const isEmpty = playlist.tracks.length === 0;
    empty.hidden = !isEmpty;
    for (const button of [playButton, previousButton, nextButton, shuffleButton]) button.disabled = isEmpty;
    shuffleButton.ariaPressed = String(playlist.shuffled);
    if (playlist.current) name.textContent = playlist.current.name;
    renderList();
  };

  const toggleShuffle = () => {
    if (playlist.tracks.length === 0) return;
    playlist.toggleShuffle();
    showPlaylist();
  };
  const help = () => showShortcuts((action) => action !== 'fullscreen' || Boolean(toggleFullscreen));

  playButton.addEventListener('click', () => player.toggle());
  previousButton.addEventListener('click', () => player.step(-1));
  nextButton.addEventListener('click', () => player.step(1));
  shuffleButton.addEventListener('click', toggleShuffle);
  muteButton.addEventListener('click', () => player.toggleMute());
  byId('help', HTMLButtonElement).addEventListener('click', help);
  seek.addEventListener('input', () => player.seek(fractionOf(seek)));
  volume.addEventListener('input', () => player.setVolume(fractionOf(volume)));

  bindShortcuts({
    toggle: () => player.toggle(),
    back: () => player.seekBy(-SEEK_SECONDS),
    forward: () => player.seekBy(SEEK_SECONDS),
    louder: () => player.changeVolume(VOLUME_STEP),
    quieter: () => player.changeVolume(-VOLUME_STEP),
    mute: () => player.toggleMute(),
    previous: () => player.step(-1),
    next: () => player.step(1),
    shuffle: toggleShuffle,
    help,
    ...(toggleFullscreen && { fullscreen: toggleFullscreen }),
  });

  byId('addFiles', HTMLButtonElement).addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const duplicates = playlist.addFiles(fileInput.files ?? []);
    // Without this, choosing the same files again would not fire "change"
    fileInput.value = '';
    showPlaylist();
    if (duplicates.length > 0) showMessage('Already in the list', duplicates.join(', '));
  });

  player.addEventListener('trackchange', showPlaylist);
  for (const event of ['timeupdate', 'durationchange', 'seeking', 'emptied']) {
    media.addEventListener(event, showTime);
  }
  for (const event of ['play', 'pause', 'emptied']) media.addEventListener(event, showPlaying);
  // Loading a track discards a pending "volumechange", so "emptied" refreshes it too
  for (const event of ['volumechange', 'emptied']) media.addEventListener(event, showVolume);
  media.addEventListener('error', () => {
    showMessage('Cannot play this file', `The browser does not support "${playlist.current?.name}".`);
  });

  showTime();
  showPlaying();
  showVolume();
  showPlaylist();
  return player;
}
