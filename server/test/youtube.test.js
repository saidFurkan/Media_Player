const test = require('node:test');
const assert = require('node:assert/strict');
const { parseYouTubeUrl } = require('../services/youtube');

const CANONICAL = 'https://www.youtube.com/watch?v=jNQXAC9IVRw';

for (const link of [
	'https://www.youtube.com/watch?v=jNQXAC9IVRw',
	'https://youtube.com/watch?list=PL123&v=jNQXAC9IVRw&t=5s',
	'https://m.youtube.com/watch?v=jNQXAC9IVRw',
	'https://music.youtube.com/watch?v=jNQXAC9IVRw',
	'https://youtu.be/jNQXAC9IVRw?si=abc',
	'https://www.youtube.com/shorts/jNQXAC9IVRw',
	'  https://www.youtube.com/live/jNQXAC9IVRw  ',
]) {
	test(`accepts ${link.trim()}`, () => {
		assert.equal(parseYouTubeUrl(link), CANONICAL);
	});
}

for (const link of [
	undefined,
	42,
	'',
	'notalink',
	'--exec=whoami',
	'file:///etc/passwd',
	'https://example.com/watch?v=jNQXAC9IVRw',
	'https://youtube.com.evil.test/watch?v=jNQXAC9IVRw',
	'https://www.youtube.com/watch?v=short',
	'https://www.youtube.com/playlist?list=PL123',
]) {
	test(`rejects ${JSON.stringify(link)}`, () => {
		assert.equal(parseYouTubeUrl(link), null);
	});
}
