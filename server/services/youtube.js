const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com']);
const VIDEO_ID = /^[\w-]{11}$/;

class DownloadError extends Error {
	constructor(message, status = 502) {
		super(message);
		this.status = status;
		this.expose = true;
	}
}

// Returns a clean watch URL built from the video id alone, or null. User input
// never reaches the yt-dlp command line directly.
function parseYouTubeUrl(input) {
	if (typeof input !== 'string' || !URL.canParse(input.trim())) return null;
	const { protocol, hostname, pathname, searchParams } = new URL(input.trim());
	if (protocol !== 'https:' && protocol !== 'http:') return null;

	const [first, second] = pathname.split('/').filter(Boolean);
	let id;
	if (hostname === 'youtu.be') id = first;
	else if (HOSTS.has(hostname) && first === 'watch') id = searchParams.get('v');
	else if (HOSTS.has(hostname) && ['shorts', 'live', 'embed'].includes(first)) id = second;

	return VIDEO_ID.test(id ?? '') ? `https://www.youtube.com/watch?v=${id}` : null;
}

// Runs the command and resolves with its output once it has fully stopped.
function run([command, ...args], signal) {
	return new Promise((resolve, reject) => {
		// detached puts yt-dlp in its own process group, so stopping it also
		// stops the ffmpeg process it may have started
		const child = spawn(command, args, { detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
		const stop = () => {
			try {
				process.kill(-child.pid, 'SIGTERM');
			} catch {
				// It has already exited
			}
		};
		let stdout = '';
		let stderr = '';
		child.stdout.setEncoding('utf8').on('data', (chunk) => (stdout += chunk));
		child.stderr.setEncoding('utf8').on('data', (chunk) => (stderr += chunk));
		child.on('error', reject);
		child.on('close', (code) => {
			signal.removeEventListener('abort', stop);
			resolve({ code, stdout, stderr });
		});
		signal.addEventListener('abort', stop);
		if (signal.aborted) stop();
	});
}

function failureReason(stderr) {
	const line = stderr.split('\n').findLast((text) => text.startsWith('ERROR:'));
	return line?.replace(/^ERROR:\s*(\[[^\]]+\]\s*)?([\w-]{11}:\s*)?/, '').trim() || 'The download failed';
}

// Downloads a video into dir as "mp3" or "mp4" and returns the file.
async function downloadMedia({ url, format, dir, signal, ytDlp }) {
	const { code, stdout, stderr } = await run(
		[
			...ytDlp,
			'--ignore-config',
			'--no-playlist',
			'--no-progress',
			...['--js-runtimes', 'node'],
			...['--match-filters', '!is_live'],
			// yt-dlp's presets: real conversion for mp3, widely playable codecs for mp4
			...['-t', format],
			...['-P', dir],
			...['-o', 'media.%(ext)s'],
			...['--print', 'after_move:title'],
			'--',
			url,
		],
		signal,
	);

	if (signal.aborted) throw signal.reason;
	if (code !== 0) {
		console.error(stderr.trim());
		throw new DownloadError(failureReason(stderr));
	}
	const filePath = path.join(dir, `media.${format}`);
	if (!fs.existsSync(filePath)) {
		throw new DownloadError('Nothing was downloaded. Live streams are not supported.');
	}
	const title = stdout.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g, '_') || 'media';
	return { filePath, fileName: `${title}.${format}` };
}

module.exports = { DownloadError, downloadMedia, parseYouTubeUrl };
