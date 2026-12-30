const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { setTimeout: sleep } = require('node:timers/promises');
const { createApp } = require('../app');

const FAKE = [process.execPath, path.join(__dirname, 'fake-yt-dlp.js')];

async function start(t, options = {}) {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), 'download-test-'));
	const storageDir = path.join(root, 'storage');
	process.env.FAKE_PID_FILE = path.join(root, 'pid');
	const app = createApp({ storageDir, ytDlp: FAKE, ...options });
	const server = await new Promise((resolve) => {
		const s = app.listen(0, '127.0.0.1', () => resolve(s));
	});
	t.after(() => {
		server.closeAllConnections();
		server.close();
		fs.rmSync(root, { recursive: true, force: true });
	});
	const base = `http://127.0.0.1:${server.address().port}`;
	const request = (id, format, init) =>
		fetch(`${base}/download`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ url: `https://www.youtube.com/watch?v=${id}`, format }),
			...init,
		});
	return { base, storageDir, request, pidFile: process.env.FAKE_PID_FILE };
}

async function waitFor(check) {
	for (let i = 0; i < 100; i++) {
		if (check()) return;
		await sleep(30);
	}
	assert.fail('condition was not met in time');
}

const isRunning = (pid) => {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
};

for (const format of ['mp3', 'mp4']) {
	test(`prepares an ${format} and serves it under the video title`, async (t) => {
		const { base, request } = await start(t);
		const created = await request('jNQXAC9IVRw', format);
		assert.equal(created.status, 201);
		const { url } = await created.json();

		const file = await fetch(base + url);
		assert.equal(file.status, 200);
		assert.equal(await file.text(), `${format} data`);
		const disposition = decodeURIComponent(file.headers.get('content-disposition'));
		assert.match(disposition, /^attachment/);
		assert.ok(disposition.includes(`Şarkı_ AC_DC _Live_.${format}`), disposition);
	});
}

test('deletes the file once it has been downloaded', async (t) => {
	const { base, request, storageDir } = await start(t);
	const { url } = await (await request('jNQXAC9IVRw', 'mp3')).json();
	await (await fetch(base + url)).text();
	await waitFor(() => fs.readdirSync(storageDir).length === 0);
	assert.equal((await fetch(base + url)).status, 404);
});

test('rejects a link that is not a YouTube video', async (t) => {
	const { request } = await start(t);
	const res = await request('', 'mp3', { body: JSON.stringify({ url: 'notalink', format: 'mp3' }) });
	assert.equal(res.status, 400);
	assert.match((await res.json()).error, /YouTube/);
});

test('rejects an unknown format', async (t) => {
	const { request } = await start(t);
	const res = await request('jNQXAC9IVRw', 'exe');
	assert.equal(res.status, 400);
	assert.match((await res.json()).error, /mp3 or mp4/);
});

test('ignores bodies that are not JSON, so other sites cannot start downloads', async (t) => {
	const { request, storageDir } = await start(t);
	const res = await request('jNQXAC9IVRw', 'mp3', { headers: { 'Content-Type': 'text/plain' } });
	assert.equal(res.status, 400);
	assert.deepEqual(fs.readdirSync(storageDir), []);
});

test('reports why yt-dlp failed and leaves no files behind', async (t) => {
	const { request, storageDir } = await start(t);
	const res = await request('unavailable', 'mp4');
	assert.equal(res.status, 502);
	assert.deepEqual(await res.json(), { error: 'Video unavailable' });
	assert.deepEqual(fs.readdirSync(storageDir), []);
});

test('explains that live streams cannot be downloaded', async (t) => {
	const { request } = await start(t);
	const res = await request('live_stream', 'mp4');
	assert.equal(res.status, 502);
	assert.match((await res.json()).error, /live/i);
});

test('stops yt-dlp when it exceeds the time limit', async (t) => {
	const { request, pidFile } = await start(t, { timeoutMs: 500 });
	const res = await request('never__ends', 'mp4');
	assert.equal(res.status, 504);
	assert.equal(isRunning(Number(fs.readFileSync(pidFile, 'utf8'))), false);
});

test('stops yt-dlp when the browser cancels the request', async (t) => {
	const { request, pidFile, storageDir } = await start(t);
	const controller = new AbortController();
	const pending = request('never__ends', 'mp4', { signal: controller.signal });
	await waitFor(() => fs.existsSync(pidFile) && fs.readFileSync(pidFile, 'utf8'));
	const pid = Number(fs.readFileSync(pidFile, 'utf8'));
	controller.abort();
	await assert.rejects(pending, { name: 'AbortError' });
	await waitFor(() => !isRunning(pid));
	await waitFor(() => fs.readdirSync(storageDir).length === 0);
});

test('removes files left over from a previous run', async (t) => {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), 'download-test-'));
	t.after(() => fs.rmSync(root, { recursive: true, force: true }));
	fs.writeFileSync(path.join(root, 'old.mp4'), 'old');
	createApp({ storageDir: root, ytDlp: FAKE });
	assert.deepEqual(fs.readdirSync(root), []);
});

test('serves the frontend', async (t) => {
	const { base } = await start(t);
	const res = await fetch(base + '/');
	assert.equal(res.status, 200);
	assert.match(await res.text(), /<title>Media Player<\/title>/);
});
