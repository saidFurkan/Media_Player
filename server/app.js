const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const createDownloadRouter = require('./routes/downloadRoute');

const PUBLIC_DIR = path.join(__dirname, '..', 'client', 'dist');

function createApp({
	storageDir = path.join(os.tmpdir(), 'media-player'),
	ytDlp = ['yt-dlp'],
	timeoutMs = 30 * 60 * 1000,
} = {}) {
	// Prepared files are tracked in memory, so files from a previous run are orphans
	fs.rmSync(storageDir, { recursive: true, force: true });
	fs.mkdirSync(storageDir, { recursive: true });

	const app = express();
	app.use('/download', createDownloadRouter({ storageDir, ytDlp, timeoutMs }));
	app.use(express.static(PUBLIC_DIR));

	app.use((err, req, res, next) => {
		if (res.headersSent) return next(err);
		if (!err.expose) console.error(err);
		res.status(err.status ?? 500).json({ error: err.expose ? err.message : 'Unexpected server error' });
	});
	return app;
}

module.exports = { createApp };
