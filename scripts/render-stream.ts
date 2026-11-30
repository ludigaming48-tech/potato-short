// Streamer: SSR + resvg, prints one line per frame to stdout:
//   FRAME <n> <base64-png>
// Writes NO files itself (it loads the resvg native module, which seems to
// poison file writes in this sandbox) — a separate plain-node writer process
// receives the stream and writes the PNG files.
// Backpressure is respected (await drain) so a dead writer can't make this
// process buffer hundreds of MB and OOM; EPIPE exits fast.
import * as React from 'react';
import * as ReactDOMServer from 'react-dom/server';
import {once} from 'events';
import {VideoInner} from '../src/Video';

declare const require: NodeRequire;
const RESVG_PKG = ['/home/hatch/workspace/openmausbot-test/omb-npm/node_modules/@resvg', 'resvg-js'].join('/');
const {Resvg} = require(RESVG_PKG);

const START = parseInt(process.argv[2] ?? '0', 10);
const END = parseInt(process.argv[3] ?? '1673', 10);
const FONT_FILES = [
	'/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
	'/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
];

process.stdout.on('error', (e: Error) => {
	console.error('STDOUT ERROR, exiting:', (e as NodeJS.ErrnoException).code);
	process.exit(1);
});

async function main(): Promise<void> {
	for (let f = START; f < END; f++) {
		const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(VideoInner, {frame: f}));
		const resvg = new Resvg(svg, {
			fitTo: {mode: 'width', value: 1080},
			font: {fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'DejaVu Sans'},
		});
		const png = resvg.render().asPng();
		const ok = process.stdout.write(`FRAME ${f} ${Buffer.from(png).toString('base64')}\n`);
		if (!ok) await once(process.stdout, 'drain');
		if (f % 500 === 0) console.error(`streamed frame ${f}`);
	}
	console.error('STREAM DONE');
}

main().catch((e) => {
	console.error('STREAMER FAIL:', e);
	process.exit(1);
});
