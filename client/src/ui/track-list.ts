import type { Player } from '../player/player.ts';
import type { Playlist, Track } from '../player/playlist.ts';

/**
 * Returns a function that draws the playlist into the element. createMedia can add
 * something in front of the name, such as a thumbnail; it runs once per track.
 */
export function createTrackList(
  element: HTMLElement,
  playlist: Playlist,
  player: Player,
  createMedia?: (track: Track) => HTMLElement,
): () => void {
  const items = new Map<Track, HTMLLIElement>();

  const createItem = (track: Track) => {
    const button = document.createElement('button');
    button.className = 'track';
    button.type = 'button';
    const name = document.createElement('span');
    name.className = 'track-name';
    name.textContent = track.name;
    button.append(...(createMedia ? [createMedia(track)] : []), name);
    button.addEventListener('click', () => player.play(track));
    const item = document.createElement('li');
    item.append(button);
    items.set(track, item);
    return item;
  };

  return () => {
    const wanted = playlist.tracks.map((track) => items.get(track) ?? createItem(track));
    // Moving elements drops the keyboard focus, so only do it when the order changed
    if (wanted.some((item, index) => element.children[index] !== item)) element.replaceChildren(...wanted);
    for (const [track, item] of items) {
      const current = track === playlist.current;
      item.firstElementChild!.ariaCurrent = current ? 'true' : null;
      if (current) item.scrollIntoView({ block: 'nearest' });
    }
  };
}
