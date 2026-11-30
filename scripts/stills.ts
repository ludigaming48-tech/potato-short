// Render daftar frame tertentu (argumen) ke PNG di OUT, untuk look-check.
import * as React from 'react';
import * as ReactDOMServer from 'react-dom/server';
import {VideoInner} from '../src/Video';

declare const require: NodeRequire;
const RESVG_PKG = ['/home/hatch/workspace/openmausbot-test/omb-npm/node_modules/@resvg', 'resvg-js'].join('/');
const {Resvg} = require(RESVG_PKG);
const fs = require('fs');
const FONT_FILES = [
	'/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
	'/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
];
const OUT = process.argv[2];
const frames = process.argv.slice(3).map((x) => parseInt(x, 10));
fs.mkdirSync(OUT, {recursive: true});
for (const f of frames) {
	const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(VideoInner, {frame: f}));
	console.error(`frame ${f} svg len ${svg.length} head: ${svg.slice(0, 80)}`);
	const resvg = new Resvg(svg, {
		fitTo: {mode: 'width', value: 1080},
		font: {fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'DejaVu Sans'},
	});
	const png = resvg.render().asPng();
	fs.writeFileSync(`${OUT}/f_${String(f).padStart(4, '0')}.png`, png);
	console.error(`still frame ${f} ok (${png.length} bytes)`);
}
console.error('STILLS DONE');
