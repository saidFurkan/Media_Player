// Stands in for the yt-dlp binary so the tests never touch the network.
// The video id in the URL selects the behaviour.
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const valueOf = (flag) => args[args.indexOf(flag) + 1];
const id = new URL(args.at(-1)).searchParams.get('v');
const format = valueOf('-t');

if (id === 'unavailable') {
	console.error('WARNING: something minor');
	console.error(`ERROR: [youtube] ${id}: Video unavailable`);
	process.exit(1);
} else if (id === 'live_stream') {
	process.exit(0);
} else if (id === 'never__ends') {
	fs.writeFileSync(process.env.FAKE_PID_FILE, String(process.pid));
	setInterval(() => {}, 1000);
} else {
	fs.writeFileSync(path.join(valueOf('-P'), `media.${format}`), `${format} data`);
	console.log('Şarkı: AC/DC "Live"');
}
