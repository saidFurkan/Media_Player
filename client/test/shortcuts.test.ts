import assert from 'node:assert/strict';
import test from 'node:test';
import { type Focus, shortcutFor } from '../src/player/shortcuts.ts';

const press = (key: string, focus: Focus = 'page', extra = {}) =>
  shortcutFor({ key, ctrlKey: false, metaKey: false, altKey: false, repeat: false, ...extra }, focus);

const cases: [string, string][] = [
  [' ', 'toggle'],
  ['k', 'toggle'],
  ['ArrowLeft', 'back'],
  ['ArrowRight', 'forward'],
  ['ArrowUp', 'louder'],
  ['ArrowDown', 'quieter'],
  ['m', 'mute'],
  ['M', 'mute'],
  ['n', 'next'],
  ['p', 'previous'],
  ['s', 'shuffle'],
  ['f', 'fullscreen'],
  ['?', 'help'],
];
for (const [key, action] of cases) {
  test(`"${key}" triggers ${action}`, () => assert.equal(press(key), action));
}

test('other keys do nothing', () => assert.equal(press('x'), null));

test('browser shortcuts such as Ctrl+P are left alone', () => {
  assert.equal(press('p', 'page', { ctrlKey: true }), null);
  assert.equal(press('ArrowLeft', 'page', { altKey: true }), null);
  assert.equal(press('m', 'page', { metaKey: true }), null);
});

test('typing in a text field triggers nothing', () => {
  assert.equal(press('m', 'text'), null);
  assert.equal(press(' ', 'text'), null);
});

test('space on a focused button presses that button instead', () => {
  assert.equal(press(' ', 'button'), null);
  assert.equal(press('m', 'button'), 'mute');
});

test('arrows on a focused slider move that slider instead', () => {
  assert.equal(press('ArrowUp', 'slider'), null);
  assert.equal(press(' ', 'slider'), 'toggle');
});

test('holding a key repeats seeking and volume only', () => {
  assert.equal(press('ArrowRight', 'page', { repeat: true }), 'forward');
  assert.equal(press('ArrowUp', 'page', { repeat: true }), 'louder');
  assert.equal(press(' ', 'page', { repeat: true }), null);
});
