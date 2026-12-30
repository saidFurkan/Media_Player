import assert from 'node:assert/strict';
import test from 'node:test';
import { Player } from '../src/player/player.ts';
import { Playlist } from '../src/player/playlist.ts';
import { FakeMedia } from './fake-media.ts';

function setup(...names: string[]) {
  const playlist = new Playlist();
  playlist.addFiles(names.map((name) => new File(['x'], name)));
  const media = new FakeMedia();
  const player = new Player(media, playlist);
  return { playlist, media, player };
}

test('the first selected track starts playing right away', () => {
  const { playlist, media, player } = setup('a', 'b');
  player.play(playlist.tracks[1]!);
  assert.equal(media.src, playlist.tracks[1]!.url);
  assert.equal(media.paused, false);
  assert.equal(playlist.current?.name, 'b');
});

test('continues with the next track when one ends', () => {
  const { playlist, media, player } = setup('a', 'b');
  player.play(playlist.tracks[0]!);
  media.dispatchEvent(new Event('ended'));
  assert.equal(media.src, playlist.tracks[1]!.url);
  assert.equal(media.paused, false);
});

test('announces the new track', () => {
  const { player } = setup('a');
  let announced = 0;
  player.addEventListener('trackchange', () => announced++);
  player.step(1);
  assert.equal(announced, 1);
});

test('toggle starts the first track, then pauses and resumes it', () => {
  const { playlist, media, player } = setup('a');
  player.toggle();
  assert.equal(media.src, playlist.tracks[0]!.url);
  player.toggle();
  assert.equal(media.paused, true);
  player.toggle();
  assert.equal(media.paused, false);
});

test('does nothing when the playlist is empty', () => {
  const { media, player } = setup();
  player.toggle();
  player.step(1);
  assert.equal(media.paused, true);
});

test('seeks to a fraction of the duration', () => {
  const { media, player } = setup('a');
  media.duration = 200;
  player.seek(0.25);
  assert.equal(media.currentTime, 50);
});

test('ignores seeking while the duration is unknown', () => {
  const { media, player } = setup('a');
  player.seek(0.5);
  assert.equal(media.currentTime, 0);
});

test('unmuting returns to the previous volume', () => {
  const { media, player } = setup('a');
  player.setVolume(0.3);
  player.toggleMute();
  assert.equal(player.volume, 0);
  player.toggleMute();
  assert.equal(player.volume, 0.3);
  assert.equal(media.volume, 0.3);
});

test('changing the volume unmutes', () => {
  const { player } = setup('a');
  player.toggleMute();
  player.setVolume(0.6);
  assert.equal(player.volume, 0.6);
});

test('unmuting from zero volume becomes audible', () => {
  const { player } = setup('a');
  player.setVolume(0);
  player.toggleMute();
  assert.equal(player.volume, 0.5);
});

test('skips forwards and backwards within the track', () => {
  const { media, player } = setup('a');
  media.duration = 100;
  media.currentTime = 50;
  player.seekBy(5);
  assert.equal(media.currentTime, 55);
  player.seekBy(-60);
  assert.equal(media.currentTime, 0);
  player.seekBy(500);
  assert.equal(media.currentTime, 100);
});

test('changes the volume in steps between silent and full', () => {
  const { player } = setup('a');
  player.changeVolume(-0.3);
  assert.equal(player.volume, 0.7);
  player.changeVolume(1);
  assert.equal(player.volume, 1);
  player.changeVolume(-2);
  assert.equal(player.volume, 0);
});

test('raising the volume while muted starts from silence', () => {
  const { player } = setup('a');
  player.toggleMute();
  player.changeVolume(0.05);
  assert.equal(player.volume, 0.05);
});
