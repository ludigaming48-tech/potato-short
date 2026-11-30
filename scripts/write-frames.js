// Writer: plain node (never loads resvg), reads FRAME lines from stdin and
// writes the PNG files. The write gate flaps (open windows of seconds to
// minutes); each frame's write RETRIES IN PLACE for up to 120s instead of
// exiting on the first EPERM, so a pass rides out closed periods and bursts
// when a window opens. Exits 1 only if a single frame can't be written in
// 120s; the launcher then respawns and resumes.
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const OUT = process.argv[2] ?? 'frames_v5';
fs.mkdirSync(OUT, {recursive: true});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function writeWithRetry(file, data) {
	const t0 = Date.now();
	for (;;) {
		try {
			fs.writeFileSync(file, data);
			if (fs.statSync(file).size === data.length) return true;
		} catch {
			/* gate closed, retry */
		}
		if (Date.now() - t0 > 120000) return false;
		await sleep(1000);
	}
}

const rl = readline.createInterface({input: process.stdin, crlfDelay: Infinity});
let written = 0;
let skipped = 0;
let queue = Promise.resolve();

rl.on('line', (line) => {
	if (!line.startsWith('FRAME ')) return;
	// Serialize writes in arrival order.
	queue = queue.then(async () => {
		const sp1 = line.indexOf(' ', 6);
		const n = parseInt(line.slice(6, sp1), 10);
		const b64 = line.slice(sp1 + 1);
		const file = path.join(OUT, `f_${String(n).padStart(4, '0')}.png`);
		if (fs.existsSync(file) && fs.statSync(file).size > 10000) {
			skipped++;
			return;
		}
		const data = Buffer.from(b64, 'base64');
		const ok = await writeWithRetry(file, data);
		if (!ok) {
			console.error(`WRITE TIMEOUT frame ${n} (120s), exiting`);
			process.exit(1);
		}
		written++;
		if (written % 500 === 0) console.error(`writer: ${written} written, ${skipped} skipped`);
	});
});

rl.on('close', async () => {
	await queue;
	console.error(`WRITER DONE written=${written} skipped=${skipped}`);
	process.exit(0);
});
