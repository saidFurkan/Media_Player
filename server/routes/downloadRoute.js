const { randomUUID } = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const { DownloadError, downloadMedia, parseYouTubeUrl } = require('../services/youtube');

const FORMATS = ['mp3', 'mp4'];
const KEEP_FILES_MS = 60 * 60 * 1000;

// POST / prepares a file and returns its address, GET /:id sends it.
// Two steps let the page show progress and errors while yt-dlp is working.
function createDownloadRouter({ storageDir, ytDlp, timeoutMs }) {
	const router = express.Router();
	const files = new Map();

	const remove = (id) => {
		files.delete(id);
		fs.rmSync(path.join(storageDir, id), { recursive: true, force: true });
	};

	router.post('/', express.json(), async (req, res) => {
		const { url: link, format } = req.body ?? {};
		const url = parseYouTubeUrl(link);
		if (!url) throw new DownloadError('Enter a valid YouTube video link', 400);
		if (!FORMATS.includes(format)) throw new DownloadError('Format must be mp3 or mp4', 400);

		const cancelled = new AbortController();
		res.on('close', () => cancelled.abort());
		const timeout = AbortSignal.timeout(timeoutMs);

		const id = randomUUID();
		const dir = path.join(storageDir, id);
		fs.mkdirSync(dir);
		try {
			const signal = AbortSignal.any([cancelled.signal, timeout]);
			files.set(id, await downloadMedia({ url, format, dir, signal, ytDlp }));
		} catch (err) {
			remove(id);
			if (cancelled.signal.aborted) return;
			if (timeout.aborted) throw new DownloadError('The download took too long', 504);
			throw err;
		}
		setTimeout(remove, KEEP_FILES_MS, id).unref();
		res.status(201).json({ url: `/download/${id}` });
	});

	router.get('/:id', (req, res, next) => {
		const file = files.get(req.params.id);
		if (!file) throw new DownloadError('This file is no longer available', 404);
		res.download(file.filePath, file.fileName, (err) => {
			if (err && !res.headersSent) return next(err);
			// Keep the file after a partial or cancelled transfer so it can be retried
			if (!err && req.method === 'GET' && res.statusCode === 200) remove(req.params.id);
		});
	});

	return router;
}

module.exports = createDownloadRouter;
