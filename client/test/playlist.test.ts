import assert from 'node:assert/strict';
import test from 'node:test';
import { Playlist } from '../src/player/playlist.ts';

const files = (...names: string[]) => names.map((name) => new File(['x'], name));
const names = (playlist: Playlist) => playlist.tracks.map((track) => track.name);

test('adds files in order and gives each a playable url', () => {
  const playlist = new Playlist();
  playlist.addFiles(files('a', 'b'));
  assert.deepEqual(names(playlist), ['a', 'b']);
  assert.match(playlist.tracks[0]!.url, /^blob:/);
});

test('skips files that are already listed and reports them', () => {
  const playlist = new Playlist();
  playlist.addFiles(files('a'));
  assert.deepEqual(playlist.addFiles(files('a', 'b')), ['a']);
  assert.deepEqual(names(playlist), ['a', 'b']);
});

test('steps forwards and backwards, wrapping at both ends', () => {
  const playlist = new Playlist();
  playlist.addFiles(files('a', 'b', 'c'));
  assert.equal(playlist.step(1)?.name, 'a');
  assert.equal(playlist.step(-1)?.name, 'c');
  assert.equal(playlist.step(1)?.name, 'a');
  assert.equal(playlist.step(1)?.name, 'b');
});

test('has nothing to step to when empty', () => {
  assert.equal(new Playlist().step(1), null);
});

test('shuffling keeps every track and the current one', () => {
  const playlist = new Playlist();
  playlist.addFiles(files('a', 'b', 'c', 'd'));
  playlist.step(1);
  playlist.toggleShuffle(() => 0);
  assert.notDeepEqual(names(playlist), ['a', 'b', 'c', 'd']);
  assert.deepEqual(names(playlist).sort(), ['a', 'b', 'c', 'd']);
  assert.equal(playlist.current?.name, 'a');
});

test('turning shuffle off restores the order, including files added meanwhile', () => {
  const playlist = new Playlist();
  playlist.addFiles(files('a', 'b', 'c'));
  playlist.toggleShuffle(() => 0);
  playlist.addFiles(files('d'));
  playlist.toggleShuffle();
  assert.deepEqual(names(playlist), ['a', 'b', 'c', 'd']);
});
