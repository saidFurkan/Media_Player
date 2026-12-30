import type { Playlist, Track } from './playlist.ts';

/** The part of an <audio> or <video> element that Player needs. */
export type Media = EventTarget &
  Pick<
    HTMLMediaElement,
    'src' | 'currentTime' | 'duration' | 'volume' | 'muted' | 'paused' | 'play' | 'pause'
  >;

/** Plays a playlist on a media element. Fires "trackchange" when a track is loaded. */
export class Player extends EventTarget {
  readonly #media: Media;
  readonly #playlist: Playlist;

  constructor(media: Media, playlist: Playlist) {
    super();
    this.#media = media;
    this.#playlist = playlist;
    media.addEventListener('ended', () => this.step(1));
  }

  play(track: Track): void {
    this.#playlist.current = track;
    this.#media.src = track.url;
    this.dispatchEvent(new Event('trackchange'));
    this.#resume();
  }

  step(offset: 1 | -1): void {
    const track = this.#playlist.step(offset);
    if (track) this.play(track);
  }

  toggle(): void {
    if (!this.#playlist.current) this.step(1);
    else if (this.#media.paused) this.#resume();
    else this.#media.pause();
  }

  /** Jumps to a position given as a fraction (0 to 1) of the duration. */
  seek(fraction: number): void {
    if (Number.isFinite(this.#media.duration)) {
      this.#media.currentTime = fraction * this.#media.duration;
    }
  }

  /** Moves by a number of seconds, staying within the track. */
  seekBy(seconds: number): void {
    const { currentTime, duration } = this.#media;
    if (Number.isFinite(duration)) {
      this.#media.currentTime = Math.min(duration, Math.max(0, currentTime + seconds));
    }
  }

  /** The audible volume from 0 to 1; 0 while muted. */
  get volume(): number {
    return this.#media.muted ? 0 : this.#media.volume;
  }

  setVolume(volume: number): void {
    this.#media.muted = false;
    this.#media.volume = volume;
  }

  /** Changes the audible volume by a step such as 0.05, staying between 0 and 1. */
  changeVolume(delta: number): void {
    // Rounding keeps repeated steps from drifting (0.1 + 0.2 = 0.30000000000000004)
    const volume = Math.round((this.volume + delta) * 100) / 100;
    this.setVolume(Math.min(1, Math.max(0, volume)));
  }

  toggleMute(): void {
    if (this.volume > 0) {
      this.#media.muted = true;
    } else {
      this.setVolume(this.#media.volume || 0.5);
    }
  }

  #resume(): void {
    // play() rejects when another track is loaded meanwhile or the file cannot be
    // decoded; the element's own "pause" and "error" events cover what the UI needs
    this.#media.play().catch(() => {});
  }
}
