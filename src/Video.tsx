import React from 'react';
import {interpolate} from 'remotion';
import {WORDS} from './captions';

// Eiffel Short v2 — rebuild total. Gaya referensi: bean-head outline tinta,
// dunia bertekstur (rumput bercak, jalan batu, rumah atap merah), menara
// Eiffel rangka terbuka (kaki melengkung, lengkung dasar terbuka, 3 tingkat),
// caption kata-per-kata putih outline hitam sinkron words.json.
// 1080x1920 @30fps, 1673 frame (VO v2 55,75 dtk). Pure SVG, render via resvg stream (v1).

const SHOTS: {start: number; end: number}[] = [
	{start: 0, end: 117},
	{start: 117, end: 259},
	{start: 259, end: 391},
	{start: 391, end: 457},
	{start: 457, end: 541},
	{start: 541, end: 610},
	{start: 610, end: 702},
	{start: 702, end: 751},
	{start: 751, end: 838},
	{start: 838, end: 911},
	{start: 911, end: 1006},
	{start: 1006, end: 1133},
	{start: 1133, end: 1270},
	{start: 1270, end: 1342},
	{start: 1342, end: 1432},
	{start: 1432, end: 1530},
	{start: 1530, end: 1673},
];

function ease(p: number): number {
	const c = Math.max(0, Math.min(1, p));
	return c * c * (3 - 2 * c);
}

function hash(n: number): number {
	const h = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return h - Math.floor(h);
}

// ---- geometri halus (Catmull-Rom -> bezier) ----
type Pt = [number, number];
function smoothSegs(pts: Pt[]): string {
	// segmen C dari pts[0] (posisi pena saat ini) melalui pts[1..]
	let d = '';
	for (let i = 0; i < pts.length - 1; i++) {
		const p0 = pts[Math.max(0, i - 1)];
		const p1 = pts[i];
		const p2 = pts[i + 1];
		const p3 = pts[Math.min(pts.length - 1, i + 2)];
		const c1x = p1[0] + (p2[0] - p0[0]) / 6;
		const c1y = p1[1] + (p2[1] - p0[1]) / 6;
		const c2x = p2[0] - (p3[0] - p1[0]) / 6;
		const c2y = p2[1] - (p3[1] - p1[1]) / 6;
		d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0]} ${p2[1]}`;
	}
	return d;
}
function smoothPath(pts: Pt[]): string {
	return `M ${pts[0][0]} ${pts[0][1]}` + smoothSegs(pts);
}

// ---- Menara Eiffel: koordinat lokal, 0,0 = tengah kaki, y negatif ke atas ----
// Kaki: pita melengkung; tepi dalam melengkung ke tengah -> lengkung dasar TERBUKA.
const LEG_OUTER_L: Pt[] = [[-340, 0], [-318, -190], [-292, -380], [-250, -580]];
const LEG_INNER_L: Pt[] = [[-60, -580], [-90, -500], [-120, -400], [-160, -280], [-178, -150], [-185, 0]];
const LEG_OUTER_R: Pt[] = [[340, 0], [318, -190], [292, -380], [250, -580]];
const LEG_INNER_R: Pt[] = [[60, -580], [90, -500], [120, -400], [160, -280], [178, -150], [185, 0]];
const SHAFT_L: Pt[] = [[-250, -580], [-215, -740], [-160, -880], [-130, -1030], [-85, -1180], [-55, -1260], [-34, -1330]];
const SHAFT_R: Pt[] = [[34, -1330], [55, -1260], [85, -1180], [130, -1030], [160, -880], [215, -740], [250, -580]];

const LEG_L_D = smoothPath(LEG_OUTER_L) + ' L -60 -580' + smoothSegs(LEG_INNER_L) + ' Z';
const LEG_R_D = smoothPath(LEG_OUTER_R) + ' L 60 -580' + smoothSegs(LEG_INNER_R) + ' Z';
const SHAFT_D =
	'M -250 -580' + smoothSegs(SHAFT_L) + ' L 34 -1330' + smoothSegs(SHAFT_R) + ' L 250 -580 Z';
const GHOST_D =
	smoothPath(LEG_OUTER_L) +
	smoothSegs(SHAFT_L) +
	' L 34 -1330' +
	smoothSegs(SHAFT_R) +
	smoothSegs([...LEG_OUTER_R].reverse()) +
	' L 185 0 C 170 -160 120 -280 0 -310 C -120 -280 -170 -160 -185 0 L -340 0 Z';

// setengah lebar poros pada kedalaman d (untuk kisi & paku keling)
const WPTS: Pt[] = [[580, 250], [880, 160], [1180, 85], [1330, 34]];
function halfW(d: number): number {
	for (let i = 0; i < WPTS.length - 1; i++) {
		const [d0, w0] = WPTS[i];
		const [d1, w1] = WPTS[i + 1];
		if (d >= d0 && d <= d1) return w0 + ((w1 - w0) * (d - d0)) / (d1 - d0);
	}
	return 34;
}

const INK = '#141414';

const Svg: React.FC<{children: React.ReactNode}> = ({children}) => (
	<svg width={1080} height={1920} viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg" x={0} y={0}>
		<defs>
			<linearGradient id="skyDay" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1920">
				<stop offset="0%" stopColor="#2f8fe0" />
				<stop offset="55%" stopColor="#7cc3f2" />
				<stop offset="100%" stopColor="#cfeeff" />
			</linearGradient>
			<linearGradient id="skyDusk" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1920">
				<stop offset="0%" stopColor="#e8541e" />
				<stop offset="55%" stopColor="#ff8a2e" />
				<stop offset="100%" stopColor="#ffc46b" />
			</linearGradient>
			<linearGradient id="skyNight" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1920">
				<stop offset="0%" stopColor="#070d24" />
				<stop offset="100%" stopColor="#22345c" />
			</linearGradient>
			<linearGradient id="skyGold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1920">
				<stop offset="0%" stopColor="#ffb62e" />
				<stop offset="55%" stopColor="#ffd964" />
				<stop offset="100%" stopColor="#fff0b8" />
			</linearGradient>
			<linearGradient id="skyGrey" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1920">
				<stop offset="0%" stopColor="#7e8896" />
				<stop offset="100%" stopColor="#c3c9d2" />
			</linearGradient>
			<linearGradient id="skyDawn" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1920">
				<stop offset="0%" stopColor="#6ea8e0" />
				<stop offset="60%" stopColor="#bcd9f2" />
				<stop offset="100%" stopColor="#ffe3a1" />
			</linearGradient>
			<pattern id="grassPat" width="150" height="150" patternUnits="userSpaceOnUse">
				<ellipse cx="20" cy="30" rx="16" ry="6" fill="#3f7a2e" opacity="0.45" />
				<ellipse cx="90" cy="70" rx="20" ry="7" fill="#3f7a2e" opacity="0.4" />
				<ellipse cx="130" cy="130" rx="14" ry="5" fill="#3f7a2e" opacity="0.45" />
				<ellipse cx="55" cy="120" rx="12" ry="5" fill="#8fd06a" opacity="0.5" />
				<ellipse cx="120" cy="20" rx="14" ry="5" fill="#8fd06a" opacity="0.45" />
				<ellipse cx="40" cy="80" rx="7" ry="3" fill="#2e5c22" opacity="0.5" />
				<ellipse cx="105" cy="105" rx="8" ry="3" fill="#2e5c22" opacity="0.5" />
				<path d="M 70 40 l 3 -12 M 76 42 l 5 -11 M 10 140 l 3 -11" stroke="#2e5c22" strokeWidth="2.5" opacity="0.55" />
			</pattern>
			<pattern id="cobblePat" width="112" height="76" patternUnits="userSpaceOnUse">
				<rect x="0" y="0" width="112" height="76" fill="#c9ab7c" />
				<rect x="2" y="2" width="52" height="32" rx="6" fill="#dcc79c" />
				<rect x="58" y="2" width="52" height="32" rx="6" fill="#d5bd8f" />
				<rect x="-26" y="40" width="52" height="32" rx="6" fill="#d5bd8f" />
				<rect x="30" y="40" width="52" height="32" rx="6" fill="#dcc79c" />
				<rect x="86" y="40" width="52" height="32" rx="6" fill="#d5bd8f" />
			</pattern>
			<clipPath id="shaftClip">
				<path d={SHAFT_D} />
			</clipPath>
			<clipPath id="legClipL">
				<path d={LEG_L_D} />
			</clipPath>
			<clipPath id="legClipR">
				<path d={LEG_R_D} />
			</clipPath>
		</defs>
		{children}
	</svg>
);

type SkyMode = 'day' | 'dusk' | 'night' | 'gold' | 'grey' | 'dawn';
const SKY_FILL: Record<SkyMode, string> = {
	day: 'url(#skyDay)',
	dusk: 'url(#skyDusk)',
	night: 'url(#skyNight)',
	gold: 'url(#skyGold)',
	grey: 'url(#skyGrey)',
	dawn: 'url(#skyDawn)',
};

const STARS: [number, number][] = [
	[120, 180], [300, 90], [480, 220], [660, 120], [840, 200], [960, 90],
	[200, 380], [420, 320], [700, 360], [900, 420], [80, 520], [540, 480],
];

function Sky({mode, frame, sun = true}: {mode: SkyMode; frame: number; sun?: boolean}) {
	const cloudC =
		mode === 'night' ? '#2c3d63' : mode === 'grey' ? '#aab0bb' : mode === 'dusk' ? '#ffe8c8' : mode === 'gold' ? '#fff6d8' : '#ffffff';
	const clouds = [0, 1, 2].map((i) => {
		const base = [80, 480, 820][i];
		const y = [260, 420, 180][i];
		const x = ((base + frame * (0.5 + i * 0.22)) % 1350) - 160;
		const s = 0.8 + i * 0.25;
		return (
			<g key={i} transform={`translate(${x} ${y}) scale(${s})`} opacity={mode === 'night' ? 0.55 : 0.95} stroke={INK} strokeWidth={4}>
				<ellipse cx={0} cy={0} rx={110} ry={34} fill={cloudC} />
				<ellipse cx={70} cy={-18} rx={80} ry={30} fill={cloudC} />
				<ellipse cx={-70} cy={-10} rx={70} ry={26} fill={cloudC} />
			</g>
		);
	});
	return (
		<>
			<rect x={0} y={0} width={1080} height={1920} fill={SKY_FILL[mode]} />
			{mode === 'night' &&
				STARS.map(([x, y], i) => (
					<circle key={i} cx={x} cy={y} r={4 + (i % 3)} fill="#fff8d0" opacity={0.35 + 0.6 * Math.abs(Math.sin(frame / 28 + i * 1.7))} />
				))}
			{mode === 'night' && <circle cx={880} cy={220} r={70} fill="#f5efc8" opacity={0.95} />}
			{mode === 'night' && <circle cx={850} cy={200} r={60} fill="#e8dfae" opacity={0.5} />}
			{sun && mode !== 'night' && (
				<circle cx={870} cy={230} r={85} fill={mode === 'dusk' || mode === 'gold' ? '#ff9d2e' : '#fff3a0'} opacity={0.95} />
			)}
			{clouds}
		</>
	);
}

function Mountains({mode}: {mode: SkyMode}) {
	const fill =
		mode === 'night' ? '#16233f' : mode === 'dusk' ? '#e8a06a' : mode === 'gold' ? '#e8c268' : mode === 'grey' ? '#9aa2ad' : mode === 'dawn' ? '#a9c4e8' : '#b7d2f2';
	return (
		<g fill={fill} opacity={0.9}>
			<polygon points="0,1350 250,860 520,1350" />
			<polygon points="330,1350 650,800 990,1350" />
			<polygon points="700,1350 950,900 1120,1350" />
			<polygon points="250,940 290,880 330,940" fill="#ffffff" opacity={mode === 'night' ? 0.15 : 0.75} />
			<polygon points="610,890 650,800 690,890" fill="#ffffff" opacity={mode === 'night' ? 0.15 : 0.75} />
		</g>
	);
}

const GROUND_BASE: Record<SkyMode, string> = {
	day: '#69aa45',
	dusk: '#8a6b45',
	night: '#1d2a3a',
	gold: '#d9a83e',
	grey: '#6f7680',
	dawn: '#8fae6b',
};
const GROUND_FAR: Record<SkyMode, string> = {
	day: '#8fbf6a',
	dusk: '#a8815a',
	night: '#24344a',
	gold: '#e8c268',
	grey: '#8b93a1',
	dawn: '#a8c183',
};

function Ground({mode, y = 1330, farY = 1200}: {mode: SkyMode; y?: number; farY?: number}) {
	return (
		<>
			<rect x={0} y={farY} width={1080} height={y - farY} fill={GROUND_FAR[mode]} />
			<rect x={0} y={y} width={1080} height={1920 - y} fill={GROUND_BASE[mode]} />
			<rect x={0} y={y} width={1080} height={1920 - y} fill="url(#grassPat)" opacity={mode === 'night' ? 0.35 : 0.8} />
			<rect x={0} y={y} width={1080} height={8} fill="#00000022" />
		</>
	);
}

function PathRoad({y0 = 1330}: {y0?: number}) {
	return (
		<polygon
			points={`470,${y0} 610,${y0} 790,1920 290,1920`}
			fill="url(#cobblePat)"
			stroke="#8a6f4d"
			strokeWidth={4}
		/>
	);
}

function House({x, y, s, night, seed}: {x: number; y: number; s: number; night: boolean; seed: number}) {
	const h = 130 + Math.floor(hash(seed) * 70);
	const w = 165;
	const win = night ? '#ffd76a' : '#33507a';
	return (
		<g transform={`translate(${x} ${y}) scale(${s})`}>
			<rect x={0} y={-h} width={w} height={h} fill={night ? '#2a3350' : '#f6dc9f'} stroke={INK} strokeWidth={4} />
			<polygon
				points={`-8,${-h} ${w / 2},${-h - 70} ${w + 8},${-h}`}
				fill={night ? '#1a2233' : '#c0392b'}
				stroke={INK}
				strokeWidth={4}
				strokeLinejoin="round"
			/>
			<rect x={w - 45} y={-h - 55} width={22} height={55} fill={night ? '#1a2233' : '#a93226'} stroke={INK} strokeWidth={3} />
			<rect x={28} y={-h + 30} width={28} height={36} fill={win} stroke={INK} strokeWidth={3} />
			<line x1={42} y1={-h + 30} x2={42} y2={-h + 66} stroke={INK} strokeWidth={2} />
			<line x1={28} y1={-h + 48} x2={56} y2={-h + 48} stroke={INK} strokeWidth={2} />
			<rect x={100} y={-h + 30} width={28} height={36} fill={win} stroke={INK} strokeWidth={3} />
			<line x1={114} y1={-h + 30} x2={114} y2={-h + 66} stroke={INK} strokeWidth={2} />
			<line x1={100} y1={-h + 48} x2={128} y2={-h + 48} stroke={INK} strokeWidth={2} />
			<rect x={w / 2 - 16} y={-62} width={32} height={62} fill={night ? '#3a2a18' : '#7a4a21'} stroke={INK} strokeWidth={3} />
			<circle cx={w / 2 + 12} cy={-32} r={3} fill="#ffd76a" />
		</g>
	);
}

function HousesRow({y = 1200, night = false}: {y?: number; night?: boolean}) {
	return (
		<g>
			{[0, 1, 2, 3, 4, 5].map((i) => (
				<House key={i} x={16 + i * 180} y={y} s={0.92 + hash(i * 3 + 1) * 0.16} night={night} seed={i * 7 + 2} />
			))}
		</g>
	);
}

function RoundTree({x, y, s, night = false}: {x: number; y: number; s: number; night?: boolean}) {
	const g1 = night ? '#1f4a2a' : '#57a047';
	const g2 = night ? '#2a5c36' : '#6cb85a';
	return (
		<g transform={`translate(${x} ${y}) scale(${s})`}>
			<ellipse cx={0} cy={4} rx={52} ry={10} fill="#00000030" />
			<rect x={-10} y={-90} width={20} height={92} fill="#7a4a21" stroke={INK} strokeWidth={3} />
			<circle cx={-34} cy={-118} r={42} fill={g1} stroke={INK} strokeWidth={4} />
			<circle cx={36} cy={-118} r={42} fill={g1} stroke={INK} strokeWidth={4} />
			<circle cx={0} cy={-148} r={52} fill={g2} stroke={INK} strokeWidth={4} />
			<circle cx={-14} cy={-160} r={10} fill="#00000018" />
			<circle cx={22} cy={-128} r={8} fill="#00000018" />
		</g>
	);
}

function Cypress({x, y, s, night = false}: {x: number; y: number; s: number; night?: boolean}) {
	return (
		<g transform={`translate(${x} ${y}) scale(${s})`}>
			<ellipse cx={0} cy={4} rx={30} ry={8} fill="#00000030" />
			<rect x={-7} y={-34} width={14} height={36} fill="#7a4a21" stroke={INK} strokeWidth={3} />
			<polygon
				points="0,-210 -34,-30 34,-30"
				fill={night ? '#1d4028' : '#2e6b34'}
				stroke={INK}
				strokeWidth={4}
				strokeLinejoin="round"
			/>
			<line x1={-12} y1={-120} x2={12} y2={-120} stroke="#00000025" strokeWidth={5} />
		</g>
	);
}

// ---- Menara Eiffel (rangka terbuka) ----
function Tower({x, y, scale, frame, waves = false, antenna = true, gold = false}: {
	x: number; y: number; scale: number; frame: number; waves?: boolean; antenna?: boolean; gold?: boolean;
}) {
	const bronze = gold ? '#d9a521' : '#9a6b32';
	const shade = gold ? '#a67c10' : '#7c4f1d';
	const dark = gold ? '#8a6410' : '#6b3f16';
	const lat = gold ? '#7a5a10' : '#5a3a1c';
	const sway = Math.sin(frame / 60) * 2;
	const tiers: {y0: number; w0: number; y1: number; w1: number; cells: number}[] = [
		{y0: -580, w0: 250, y1: -880, w1: 160, cells: 2},
		{y0: -880, w0: 160, y1: -1180, w1: 85, cells: 2},
		{y0: -1180, w0: 85, y1: -1330, w1: 34, cells: 1},
	];
	const lattice: React.ReactNode[] = [];
	tiers.forEach((t, ti) => {
		for (let k = 0; k < t.cells; k++) {
			const xa = -t.w0 + (2 * t.w0 * k) / t.cells;
			const xb = -t.w0 + (2 * t.w0 * (k + 1)) / t.cells;
			const xc = -t.w1 + (2 * t.w1 * k) / t.cells;
			const xd = -t.w1 + (2 * t.w1 * (k + 1)) / t.cells;
			[[xa, t.y0, xd, t.y1], [xb, t.y0, xc, t.y1]].forEach(([x1, y1, x2, y2], j) => {
				lattice.push(
					<g key={`${ti}-${k}-${j}`}>
						<line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={13} />
						<line x1={x1} y1={y1} x2={x2} y2={y2} stroke={lat} strokeWidth={8} />
					</g>,
				);
			});
		}
		const ym = (t.y0 + t.y1) / 2;
		const wm = (t.w0 + t.w1) / 2;
		lattice.push(
			<g key={`${ti}-mid`}>
				<line x1={-wm} y1={ym} x2={wm} y2={ym} stroke={INK} strokeWidth={11} />
				<line x1={-wm} y1={ym} x2={wm} y2={ym} stroke={lat} strokeWidth={6} />
			</g>,
		);
	});
	const rivets = [-640, -760, -940, -1060, -1220, -1290].map((yy) => {
		const hw = halfW(-yy) - 14;
		return (
			<g key={yy}>
				<circle cx={-hw} cy={yy} r={4.5} fill={lat} />
				<circle cx={hw} cy={yy} r={4.5} fill={lat} />
			</g>
		);
	});
	const platforms: {y: number; hw: number}[] = [
		{y: -580, hw: 278},
		{y: -880, hw: 186},
		{y: -1180, hw: 107},
		{y: -1330, hw: 46},
	];
	return (
		<g>
			<ellipse cx={x} cy={y + 10} rx={330 * scale} ry={24 * scale} fill="#00000030" />
			<g transform={`translate(${x + sway} ${y}) scale(${scale})`}>
				{/* kaki melengkung (pita) — lengkung dasar terbuka di antara keduanya */}
				<path d={LEG_L_D} fill={bronze} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
				<path d={LEG_R_D} fill={bronze} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
				<g clipPath="url(#legClipL)">
					<line x1={-330} y1={-200} x2={-140} y2={-200} stroke={INK} strokeWidth={10} />
					<line x1={-330} y1={-200} x2={-140} y2={-200} stroke={lat} strokeWidth={6} />
					<line x1={-310} y1={-400} x2={-110} y2={-400} stroke={INK} strokeWidth={10} />
					<line x1={-310} y1={-400} x2={-110} y2={-400} stroke={lat} strokeWidth={6} />
				</g>
				<g clipPath="url(#legClipR)">
					<line x1={140} y1={-200} x2={330} y2={-200} stroke={INK} strokeWidth={10} />
					<line x1={140} y1={-200} x2={330} y2={-200} stroke={lat} strokeWidth={6} />
					<line x1={110} y1={-400} x2={310} y2={-400} stroke={INK} strokeWidth={10} />
					<line x1={110} y1={-400} x2={310} y2={-400} stroke={lat} strokeWidth={6} />
				</g>
				{/* poros atas: padat + kisi X */}
				<path d={SHAFT_D} fill={bronze} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
				<g clipPath="url(#shaftClip)">
					<rect x={10} y={-1330} width={300} height={760} fill={shade} opacity={0.55} />
					<rect x={-260} y={-1330} width={90} height={760} fill="#ffffff" opacity={0.14} />
					{lattice}
					{rivets}
				</g>
				{/* platform 3 tingkat + puncak */}
				{platforms.map((p) => (
					<g key={p.y}>
						<rect x={-p.hw} y={p.y} width={p.hw * 2} height={26} rx={8} fill={dark} stroke={INK} strokeWidth={5} />
						<line x1={-p.hw + 10} y1={p.y + 5} x2={p.hw - 10} y2={p.y + 5} stroke="#ffffff" strokeWidth={3} opacity={0.25} />
					</g>
				))}
				{antenna && (
					<g>
						<line x1={0} y1={-1330} x2={0} y2={-1470} stroke={INK} strokeWidth={12} />
						<line x1={0} y1={-1330} x2={0} y2={-1470} stroke="#3d2712" strokeWidth={8} />
						<line x1={-28} y1={-1390} x2={28} y2={-1390} stroke={INK} strokeWidth={10} />
						<line x1={-28} y1={-1390} x2={28} y2={-1390} stroke="#3d2712" strokeWidth={6} />
						<line x1={-20} y1={-1435} x2={20} y2={-1435} stroke={INK} strokeWidth={10} />
						<line x1={-20} y1={-1435} x2={20} y2={-1435} stroke="#3d2712" strokeWidth={6} />
						<circle cx={0} cy={-1478} r={26} fill="#ff3b30" opacity={0.18 + 0.18 * Math.sin(frame / 9)} />
						<circle cx={0} cy={-1478} r={11} fill="#ff3b30" opacity={0.5 + 0.5 * Math.sin(frame / 9)} />
						<circle cx={0} cy={-1478} r={5} fill="#ff6b60" />
					</g>
				)}
				{waves &&
					[0, 1, 2].map((i) => {
						const r = 55 + (((frame * 2.2 + i * 90) % 270) + 270) % 270;
						const op = Math.max(0, 0.85 - r / 320);
						return <circle key={i} cx={0} cy={-1470} r={r} fill="none" stroke="#7fd4ff" strokeWidth={7} opacity={op} />;
					})}
			</g>
		</g>
	);
}

function GhostTower({x, y, scale, frame}: {x: number; y: number; scale: number; frame: number}) {
	return (
		<g transform={`translate(${x} ${y}) scale(${scale})`} opacity={0.6 + 0.25 * Math.sin(frame / 12)}>
			{/* garis bawah gelap supaya putus-putus putih terbaca di dinding krem */}
			<path d={GHOST_D} fill="none" stroke="#5a6a7a" strokeWidth={18} strokeDasharray="26 18" />
			<path d={GHOST_D} fill="none" stroke="#ffffff" strokeWidth={10} strokeDasharray="26 18" />
			<line x1={0} y1={-1330} x2={0} y2={-1470} stroke="#5a6a7a" strokeWidth={14} strokeDasharray="18 14" />
			<line x1={0} y1={-1330} x2={0} y2={-1470} stroke="#ffffff" strokeWidth={8} strokeDasharray="18 14" />
		</g>
	);
}

// ---- Karakter bean-head: kepala bulat BESAR, badan kecil, lengan/kaki lidi ----
function blink(frame: number, offset = 0): number {
	return (frame + offset) % 110 < 5 ? 0.12 : 1;
}

type Expr = 'happy' | 'angry' | 'wow' | 'neutral';
type ArmPose = 'down' | 'up' | 'fist' | 'brush' | 'hammer' | 'rifle' | 'placard';

function Bean({x, y, s, frame, shirt, skin = '#ffcf9e', expr = 'happy', gear = null as null | 'beret' | 'helmet', gearColor = '#2b3a67', stache = false, armL = 'down' as ArmPose, armR = 'down' as ArmPose, hammerPhase = 0}: {
	x: number; y: number; s: number; frame: number; shirt: string; skin?: string; expr?: Expr;
	gear?: null | 'beret' | 'helmet'; gearColor?: string; stache?: boolean;
	armL?: ArmPose; armR?: ArmPose; hammerPhase?: number;
}) {
	const bob = Math.sin(frame / 18 + x * 0.01) * 4;
	const shake = expr === 'angry' ? Math.sin(frame / 5) * 3 : 0;
	const b = blink(frame, x);
	const swing = Math.sin((frame + hammerPhase) / 9) * 22;
	const arm = (side: -1 | 1, pose: ArmPose) => {
		const shX = side * 26;
		const shY = -138;
		let hx = side * 36;
		let hy = -82;
		let extra: React.ReactNode = null;
		if (pose === 'up') { hx = side * 52; hy = -205; }
		if (pose === 'fist') { hx = side * 46; hy = -215; }
		if (pose === 'brush') {
			hx = side * 48; hy = -150;
			extra = (
				<g>
					<line x1={hx} y1={hy} x2={side * 72} y2={hy - 36} stroke="#8a5a2b" strokeWidth={7} strokeLinecap="round" />
					<circle cx={side * 74} cy={hy - 40} r={9} fill="#e03131" stroke={INK} strokeWidth={3} />
				</g>
			);
		}
		if (pose === 'hammer') {
			hx = side * 44; hy = -168 + swing;
			extra = (
				<g>
					<line x1={hx} y1={hy} x2={side * 70} y2={hy - 34} stroke="#8a5a2b" strokeWidth={8} strokeLinecap="round" />
					<rect x={side * 56} y={hy - 56} width={34} height={18} rx={5} fill="#5b6470" stroke={INK} strokeWidth={3} transform={`translate(${side * 14} 0)`} />
				</g>
			);
		}
		if (pose === 'rifle') {
			hx = side * 40; hy = -108;
			extra = (
				<g>
					<line x1={side * 58} y1={-212} x2={side * 58} y2={-38} stroke="#2c2118" strokeWidth={9} strokeLinecap="round" />
					<rect x={side * 58 - 8} y={-216} width={16} height={26} rx={4} fill="#2c2118" />
				</g>
			);
		}
		if (pose === 'placard') { hx = side * 78; hy = -252; }
		return (
			<g key={side}>
				<line x1={shX} y1={shY} x2={hx} y2={hy} stroke={INK} strokeWidth={7} strokeLinecap="round" />
				<circle cx={hx} cy={hy} r={pose === 'fist' ? 12 : 9} fill={skin} stroke={INK} strokeWidth={3} />
				{extra}
			</g>
		);
	};
	return (
		<g transform={`translate(${x} ${y}) scale(${s})`}>
			<ellipse cx={0} cy={6} rx={56} ry={12} fill="#00000030" />
			<g transform={`translate(${shake} ${bob})`}>
				{/* kaki lidi + sepatu */}
				<line x1={-13} y1={-76} x2={-16} y2={0} stroke={INK} strokeWidth={8} strokeLinecap="round" />
				<line x1={13} y1={-76} x2={16} y2={0} stroke={INK} strokeWidth={8} strokeLinecap="round" />
				<ellipse cx={-17} cy={3} rx={15} ry={8} fill="#1c1c1c" />
				<ellipse cx={17} cy={3} rx={15} ry={8} fill="#1c1c1c" />
				{/* badan kecil */}
				<rect x={-32} y={-148} width={64} height={74} rx={20} fill={shirt} stroke={INK} strokeWidth={5} />
				<circle cx={0} cy={-128} r={3.5} fill="#00000033" />
				<circle cx={0} cy={-110} r={3.5} fill="#00000033" />
				{arm(-1, armL)}
				{arm(1, armR)}
				{/* kepala besar */}
				<circle cx={-54} cy={-196} r={10} fill={skin} stroke={INK} strokeWidth={4} />
				<circle cx={54} cy={-196} r={10} fill={skin} stroke={INK} strokeWidth={4} />
				<circle cx={0} cy={-196} r={56} fill={skin} stroke={INK} strokeWidth={5} />
				{gear === 'beret' && (
					<g>
						<ellipse cx={-4} cy={-242} rx={60} ry={22} fill={gearColor} stroke={INK} strokeWidth={4} />
						<line x1={-4} y1={-262} x2={-4} y2={-276} stroke={gearColor} strokeWidth={6} strokeLinecap="round" />
					</g>
				)}
				{gear === 'helmet' && (
					<g>
						<path d="M -58 -200 A 58 58 0 0 1 58 -200 Z" fill={gearColor} stroke={INK} strokeWidth={4} />
						<rect x={-64} y={-208} width={128} height={12} rx={6} fill={gearColor} stroke={INK} strokeWidth={3} />
					</g>
				)}
				<g transform={`translate(0 -204) scale(1 ${b})`}>
					<circle cx={-19} cy={0} r={6.5} fill="#1c1c1c" />
					<circle cx={19} cy={0} r={6.5} fill="#1c1c1c" />
				</g>
				{expr === 'angry' && (
					<g stroke="#1c1c1c" strokeWidth={5} strokeLinecap="round">
						<line x1={-30} y1={-228} x2={-10} y2={-218} />
						<line x1={30} y1={-228} x2={10} y2={-218} />
					</g>
				)}
				{expr === 'happy' && (
					<g stroke="#1c1c1c" strokeWidth={4} strokeLinecap="round" fill="none">
						<path d="M -28 -224 Q -19 -230 -10 -224" />
						<path d="M 10 -224 Q 19 -230 28 -224" />
					</g>
				)}
				{expr === 'wow' && (
					<g stroke="#1c1c1c" strokeWidth={4} strokeLinecap="round" fill="none">
						<path d="M -28 -226 Q -19 -232 -10 -226" />
						<path d="M 10 -226 Q 19 -232 28 -226" />
					</g>
				)}
				{stache && (
					<g stroke="#3a2a18" strokeWidth={4} strokeLinecap="round" fill="none">
						<path d="M -18 -184 Q -9 -179 0 -184" />
						<path d="M 0 -184 Q 9 -179 18 -184" />
					</g>
				)}
				{expr === 'angry' ? (
					<path d="M -13 -166 Q 0 -178 13 -166" fill="none" stroke="#1c1c1c" strokeWidth={5} strokeLinecap="round" />
				) : expr === 'wow' ? (
					<ellipse cx={0} cy={-168} rx={9} ry={12} fill="#7a2e1d" stroke={INK} strokeWidth={3} />
				) : expr === 'neutral' ? (
					<line x1={-10} y1={-170} x2={10} y2={-170} stroke="#1c1c1c" strokeWidth={5} strokeLinecap="round" />
				) : (
					<path d="M -13 -172 Q 0 -162 13 -172" fill="none" stroke="#1c1c1c" strokeWidth={5} strokeLinecap="round" />
				)}
			</g>
		</g>
	);
}

function Artist({x, y, s, frame, angry = false, placard = false, armUp = false, wow = false}: {
	x: number; y: number; s: number; frame: number; angry?: boolean; placard?: boolean; armUp?: boolean; wow?: boolean;
}) {
	return (
		<g>
			{placard && (
				<g transform={`translate(${x} ${y - 330 * s}) scale(${s})`}>
					<rect x={-105} y={-70} width={210} height={140} rx={10} fill="#fdf6e3" stroke="#8a5a2b" strokeWidth={6} />
					<path d="M -40 60 L -30 -10 L 0 -55 L 30 -10 L 40 60" fill="none" stroke="#8a5a2b" strokeWidth={7} />
					<line x1={-70} y1={-55} x2={70} y2={55} stroke="#e03131" strokeWidth={14} strokeLinecap="round" />
					<line x1={70} y1={-55} x2={-70} y2={55} stroke="#e03131" strokeWidth={14} strokeLinecap="round" />
				</g>
			)}
			<Bean
				x={x} y={y} s={s} frame={frame} shirt="#3b6fd4" expr={angry ? 'angry' : wow ? 'wow' : 'happy'}
				gear="beret" gearColor="#2b3a67" stache
				armL={placard ? 'placard' : angry || armUp ? 'fist' : 'down'}
				armR={placard ? 'placard' : armUp ? 'up' : 'brush'}
			/>
		</g>
	);
}

function Soldier({x, y, s, frame}: {x: number; y: number; s: number; frame: number}) {
	return (
		<Bean x={x} y={y} s={s} frame={frame} shirt="#5b7a4e" expr="neutral" gear="helmet" gearColor="#4a6741" armL="down" armR="rifle" />
	);
}

function Worker({x, y, s, frame, hammerPhase = 0}: {x: number; y: number; s: number; frame: number; hammerPhase?: number}) {
	const spark = Math.max(0, Math.sin((frame + hammerPhase) / 9));
	return (
		<g>
			<Bean x={x} y={y} s={s} frame={frame} shirt="#e8862e" expr="happy" gear="helmet" gearColor="#f5c542" armL="down" armR="hammer" hammerPhase={hammerPhase} />
			<g opacity={spark * spark} transform={`translate(${x + 78 * s} ${y - 214 * s})`}>
				<polygon points="0,-22 5,-5 22,0 5,5 0,22 -5,5 -22,0 -5,-5" fill="#fff3a0" stroke={INK} strokeWidth={2} />
			</g>
		</g>
	);
}

function Crowd({x, y, s, frame, colors}: {x: number; y: number; s: number; frame: number; colors: string[]}) {
	return (
		<g>
			{colors.map((c, i) => {
				const px = x + (i - (colors.length - 1) / 2) * 130;
				const up = Math.sin(frame / 10 + i) > 0.2;
				return (
					<Bean
						key={i} x={px} y={y} s={s} frame={frame + i * 7} shirt={c} expr="happy"
						gear={i % 3 === 0 ? 'beret' : null} gearColor="#2b3a67"
						armL={up ? 'up' : 'down'} armR={up ? 'up' : 'down'}
					/>
				);
			})}
		</g>
	);
}

// ---- Close-up wajah: kepala ~setengah lebar frame (ref-485/500) ----
function FaceClose({frame, skin = '#ffcf9e', shirt, gear = null as null | 'beret' | 'helmet', gearColor = '#2b3a67', expr = 'happy' as Expr, stache = false}: {
	frame: number; skin?: string; shirt: string; gear?: null | 'beret' | 'helmet'; gearColor?: string; expr?: Expr; stache?: boolean;
}) {
	const tilt = Math.sin(frame / 40) * 1.2;
	const bob = Math.sin(frame / 22) * 6;
	const b = blink(frame, 0);
	return (
		<g transform={`translate(540 ${780 + bob}) rotate(${tilt})`}>
			{/* bahu berlekuk, bukan balok */}
			<path
				d="M -380 1140 L -380 470 Q -380 340 -260 320 L 260 320 Q 380 340 380 470 L 380 1140 Z"
				fill={shirt}
				stroke={INK}
				strokeWidth={8}
			/>
			<path d="M -60 330 L 0 400 L 60 330" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
			<rect x={-55} y={200} width={110} height={140} fill={skin} stroke={INK} strokeWidth={6} />
			<circle cx={-238} cy={0} r={27} fill={skin} stroke={INK} strokeWidth={7} />
			<circle cx={238} cy={0} r={27} fill={skin} stroke={INK} strokeWidth={7} />
			<circle cx={0} cy={0} r={240} fill={skin} stroke={INK} strokeWidth={9} />
			{gear === 'beret' && (
				<g>
					<ellipse cx={-15} cy={-205} rx={250} ry={80} fill={gearColor} stroke={INK} strokeWidth={7} />
					<line x1={-15} y1={-280} x2={-15} y2={-312} stroke={gearColor} strokeWidth={12} strokeLinecap="round" />
				</g>
			)}
			{gear === 'helmet' && (
				<g>
					<path d="M -240 -90 A 240 240 0 0 1 240 -90 Z" fill={gearColor} stroke={INK} strokeWidth={7} />
					<rect x={-262} y={-108} width={524} height={26} rx={13} fill={gearColor} stroke={INK} strokeWidth={5} />
				</g>
			)}
			<g transform="translate(0 -23)">
				<g transform={`scale(1 ${b})`}>
					<circle cx={-84} cy={0} r={19} fill="#1c1c1c" />
					<circle cx={84} cy={0} r={19} fill="#1c1c1c" />
				</g>
			</g>
			{expr === 'angry' && (
				<g stroke="#1c1c1c" strokeWidth={11} strokeLinecap="round">
					<line x1={-140} y1={-93} x2={-54} y2={-58} />
					<line x1={140} y1={-93} x2={54} y2={-58} />
				</g>
			)}
			{expr === 'happy' && (
				<g stroke="#1c1c1c" strokeWidth={8} strokeLinecap="round" fill="none">
					<path d="M -132 -72 Q -84 -92 -36 -72" />
					<path d="M 36 -72 Q 84 -92 132 -72" />
				</g>
			)}
			{expr === 'wow' && (
				<g stroke="#1c1c1c" strokeWidth={8} strokeLinecap="round" fill="none">
					<path d="M -132 -72 Q -84 -92 -36 -72" />
					<path d="M 36 -72 Q 84 -92 132 -72" />
				</g>
			)}
			{expr === 'neutral' && (
				<g stroke="#1c1c1c" strokeWidth={8} strokeLinecap="round">
					<line x1={-128} y1={-72} x2={-44} y2={-72} />
					<line x1={44} y1={-72} x2={128} y2={-72} />
				</g>
			)}
			{stache && (
				<g stroke="#3a2a18" strokeWidth={9} strokeLinecap="round" fill="none">
					<path d="M -62 38 Q -32 50 0 40" />
					<path d="M 0 40 Q 32 50 62 38" />
				</g>
			)}
			{expr === 'angry' ? (
				<path d="M -54 91 Q 0 37 54 91" fill="none" stroke="#1c1c1c" strokeWidth={10} strokeLinecap="round" />
			) : expr === 'wow' ? (
				<ellipse cx={0} cy={81} rx={35} ry={46} fill="#7a2e1d" stroke={INK} strokeWidth={5} />
			) : expr === 'neutral' ? (
				<line x1={-42} y1={73} x2={42} y2={73} stroke="#1c1c1c" strokeWidth={10} strokeLinecap="round" />
			) : (
				<path d="M -54 66 Q 0 120 54 66" fill="none" stroke="#1c1c1c" strokeWidth={10} strokeLinecap="round" />
			)}
		</g>
	);
}

function Crane({x, y, frame}: {x: number; y: number; frame: number}) {
	const ang = Math.sin(frame / 14) * 0.45;
	const px = x + 330;
	const py = y - 560;
	const bx = px + Math.sin(ang) * 260;
	const by = py + Math.cos(ang) * 260;
	const dust = Math.max(0, (Math.abs(Math.sin(frame / 14)) - 0.85) / 0.15);
	return (
		<g>
			<ellipse cx={x} cy={y + 6} rx={60} ry={12} fill="#00000030" />
			<rect x={x - 18} y={y - 620} width={36} height={620} fill="#d8a020" stroke={INK} strokeWidth={4} />
			<rect x={x - 18} y={y - 620} width={360} height={26} fill="#d8a020" stroke={INK} strokeWidth={4} />
			<rect x={x - 60} y={y - 120} width={120} height={90} rx={8} fill="#b8860b" stroke={INK} strokeWidth={4} />
			<line x1={px} y1={py} x2={bx} y2={by} stroke="#3a3a3a" strokeWidth={5} />
			<circle cx={bx} cy={by} r={46} fill="#3a3a3a" stroke={INK} strokeWidth={5} />
			<circle cx={bx - 12} cy={by - 12} r={10} fill="#6b7280" />
			<g opacity={dust * 0.8}>
				<circle cx={bx - 40} cy={by + 30} r={16} fill="#c9b18a" />
				<circle cx={bx + 30} cy={by + 44} r={20} fill="#c9b18a" />
				<circle cx={bx + 60} cy={by + 20} r={12} fill="#c9b18a" />
			</g>
		</g>
	);
}

function Hourglass({x, y, s, frame}: {x: number; y: number; s: number; frame: number}) {
	const sand = (frame % 90) / 90;
	return (
		<g transform={`translate(${x} ${y}) scale(${s})`}>
			<rect x={-110} y={-260} width={220} height={520} rx={18} fill="none" stroke="#8a5a2b" strokeWidth={12} />
			<rect x={-126} y={-278} width={252} height={26} rx={8} fill="#8a5a2b" stroke={INK} strokeWidth={4} />
			<rect x={-126} y={252} width={252} height={26} rx={8} fill="#8a5a2b" stroke={INK} strokeWidth={4} />
			<polygon points="-90,-230 90,-230 0,-20" fill="#f5e6c8" opacity={0.9} />
			<polygon points="-90,230 90,230 0,20" fill="#f5e6c8" opacity={0.9} />
			<polygon points={`-80,${-230 + sand * 190} 80,${-230 + sand * 190} 0,-20`} fill="#e8b64c" />
			<polygon points="-80,230 80,230 0,20" fill="#e8b64c" />
			<line x1={0} y1={-20} x2={0} y2={20} stroke="#e8b64c" strokeWidth={6} />
		</g>
	);
}

function Birds({frame, y = 500}: {frame: number; y?: number}) {
	return (
		<g stroke="#2b3a67" strokeWidth={6} strokeLinecap="round" fill="none">
			{[0, 1, 2].map((i) => {
				const x = ((frame * 3 + i * 260) % 1300) - 120;
				const yy = y + i * 90 + Math.sin(frame / 12 + i) * 14;
				return <path key={i} d={`M ${x} ${yy} q 14 -16 28 0 q 14 -16 28 0`} />;
			})}
		</g>
	);
}

function Sparkles({frame}: {frame: number}) {
	const pts: [number, number][] = [[300, 700], [780, 620], [540, 420], [220, 1000], [880, 980], [430, 900]];
	return (
		<g fill="#fff3a0">
			{pts.map(([x, y], i) => {
				const o = 0.25 + 0.75 * Math.abs(Math.sin(frame / 22 + i * 2.1));
				const r = 7 + 5 * Math.sin(frame / 22 + i * 2.1);
				return (
					<g key={i} opacity={o}>
						<polygon points={`${x},${y - r * 2} ${x + r * 0.5},${y - r * 0.5} ${x + r * 2},${y} ${x + r * 0.5},${y + r * 0.5} ${x},${y + r * 2} ${x - r * 0.5},${y + r * 0.5} ${x - r * 2},${y} ${x - r * 0.5},${y - r * 0.5}`} />
					</g>
				);
			})}
		</g>
	);
}

function Hearts({frame}: {frame: number}) {
	return (
		<g>
			{[0, 1, 2].map((i) => {
				const yy = 1000 - ((frame * 1.6 + i * 420) % 900);
				const xx = 260 + i * 280 + Math.sin(frame / 20 + i * 2) * 22;
				const op = yy < 300 ? 0.25 : 0.9;
				return (
					<path
						key={i}
						d="M 0 10 C -20 -10 -30 5 0 25 C 30 5 20 -10 0 10 Z"
						transform={`translate(${xx} ${yy}) scale(1.1)`}
						fill="#e03131"
						stroke={INK}
						strokeWidth={3}
						opacity={op}
					/>
				);
			})}
		</g>
	);
}

function SignBoard({x, y, text, frame}: {x: number; y: number; text: string; frame: number}) {
	const bob = Math.sin(frame / 24) * 3;
	return (
		<g transform={`translate(${x} ${y + bob}) rotate(-3)`}>
			<ellipse cx={0} cy={62} rx={120} ry={12} fill="#00000030" />
			<rect x={-110} y={-55} width={220} height={110} rx={12} fill="#b98a4e" stroke={INK} strokeWidth={5} />
			<rect x={-110} y={-55} width={220} height={110} rx={12} fill="none" stroke="#8a5a2b" strokeWidth={2} />
			<text x={0} y={22} fontSize={62} fontWeight="bold" fill="#2b2118" textAnchor="middle" fontFamily="DejaVu Sans">
				{text}
			</text>
		</g>
	);
}

function Bunting({frame}: {frame: number}) {
	const colors = ['#e03131', '#2b4fa2', '#f5c542', '#5b7a4e'];
	return (
		<g>
			<path d="M 60 170 Q 540 300 1020 170" fill="none" stroke={INK} strokeWidth={4} />
			{Array.from({length: 12}, (_, i) => {
				const t = i / 11;
				const x = 80 + t * 920;
				const y = 170 + 70 * 4 * t * (1 - t) * 0.9 + 6;
				const rot = Math.sin(frame / 15 + i) * 6;
				return (
					<polygon
						key={i}
						points={`${x - 17},${y} ${x + 17},${y} ${x},${y + 46}`}
						fill={colors[i % 4]}
						stroke={INK}
						strokeWidth={3}
						strokeLinejoin="round"
						transform={`rotate(${rot} ${x} ${y})`}
					/>
				);
			})}
		</g>
	);
}

// ---- Caption kata-per-kata (ciri khas referensi) ----
function Caption({frame}: {frame: number}) {
	const t = frame / 30;
	let cur: string | null = null;
	let started = 0;
	for (let i = 0; i < WORDS.length; i++) {
		const w = WORDS[i];
		const nx = WORDS[i + 1];
		const start = w.s - 0.1; // tampil 0-3 frame sebelum diucapkan
		let end = w.e + 0.05;
		if (nx && nx.s - w.e < 0.4) end = nx.s - 0.1; // tahan sampai kata berikut
		if (t >= start && t < end) {
			cur = w.d;
			started = w.s;
			break;
		}
	}
	if (!cur) return null;
	const pop = 1 + 0.08 * Math.exp(-Math.max(0, t - (started - 0.1)) * 9);
	const fs = cur.length <= 8 ? 100 : cur.length <= 11 ? 88 : cur.length <= 13 ? 78 : 70;
	return (
		<g transform={`translate(540 1752) scale(${pop})`}>
			<text
				x={0}
				y={0}
				fontSize={fs}
				fontWeight="bold"
				fill="#ffffff"
				stroke="#000000"
				strokeWidth={14}
				paintOrder="stroke"
				strokeLinejoin="round"
				textAnchor="middle"
				fontFamily="DejaVu Sans"
			>
				{cur}
			</text>
		</g>
	);
}

// Kamera: zoom + pan dengan smootherstep pada progres lokal shot
const Cam: React.FC<{
	z0: number; z1: number; dx0?: number; dx1?: number; dy0?: number; dy1?: number;
	local: number; len: number; children: React.ReactNode;
}> = ({z0, z1, dx0 = 0, dx1 = 0, dy0 = 0, dy1 = 0, local, len, children}) => {
	const p = ease(local / Math.max(1, len));
	const z = z0 + (z1 - z0) * p;
	const dx = dx0 + (dx1 - dx0) * p;
	const dy = dy0 + (dy1 - dy0) * p;
	return (
		<g transform={`translate(540 960) scale(${z}) translate(${-540 + dx} ${-960 + dy})`}>
			{children}
		</g>
	);
};

export const VideoInner: React.FC<{frame: number}> = ({frame}) => {
	let shotIdx = SHOTS.findIndex((s) => frame >= s.start && frame < s.end);
	if (shotIdx < 0) shotIdx = SHOTS.length - 1;
	const shot = SHOTS[shotIdx];
	const local = frame - shot.start;
	const len = shot.end - shot.start;

	const scene = (() => {
	switch (shotIdx) {
		case 0: {
			// Hook: close-up puncak menara + antena, push-in
			const glint = 0.4 + 0.6 * Math.abs(Math.sin(frame / 16));
			return (
				<Cam z0={1.55} z1={1.8} dy0={300} dy1={340} local={local} len={len}>
					<Sky mode="day" frame={frame} />
					<Ground mode="day" y={1780} farY={1720} />
					<Tower x={540} y={2050} scale={1.15} frame={frame} />
					<Birds frame={frame} y={420} />
					<g opacity={glint} transform="translate(540 560)">
						<polygon points="0,-30 7,-7 30,0 7,7 0,30 -7,7 -30,0 -7,-7" fill="#fff3a0" />
					</g>
				</Cam>
			);
		}
		case 1: {
			// 1889: wide bird-eye — menara KECIL di frame, dunia dominan
			return (
				<Cam z0={1.0} z1={1.07} dy0={0} dy1={-30} local={local} len={len}>
					<Sky mode="day" frame={frame} />
					<Mountains mode="day" />
					<HousesRow y={1200} />
					<Ground mode="day" y={1330} farY={1200} />
					<PathRoad y0={1330} />
					<Bunting frame={frame} />
					<RoundTree x={120} y={1560} s={1.0} />
					<Cypress x={930} y={1560} s={1.1} />
					<Cypress x={990} y={1560} s={0.9} />
					<RoundTree x={960} y={1420} s={0.7} />
					<Tower x={540} y={1560} scale={0.62} frame={frame} />
					<Crowd x={540} y={1560} s={0.85} frame={frame} colors={['#e8862e', '#3b6fd4', '#c94f6d', '#5b7a4e']} />
					<SignBoard x={180} y={1470} text="1889" frame={frame} />
				</Cam>
			);
		}
		case 2: {
			// Close-up kaki menara + pekerja memalu paku keling, tilt-up
			return (
				<Cam z0={1.15} z1={1.28} dy0={-100} dy1={-160} local={local} len={len}>
					<Sky mode="day" frame={frame} />
					<Ground mode="day" y={1700} farY={1640} />
					<PathRoad y0={1700} />
					<Cypress x={90} y={1700} s={1.0} />
					<Cypress x={1000} y={1700} s={1.0} />
					<Tower x={540} y={1780} scale={1.05} frame={frame} />
					<Worker x={300} y={1700} s={1.0} frame={frame} />
					<Worker x={800} y={1700} s={1.0} frame={frame} hammerPhase={40} />
				</Cam>
			);
		}
		case 3: {
			// Seniman marah — CLOSE-UP wajah (kepala ~setengah lebar frame)
			return (
				<Cam z0={1.0} z1={1.06} dy0={0} dy1={-10} local={local} len={len}>
					<Sky mode="day" frame={frame} />
					<HousesRow y={640} />
					<Ground mode="day" y={1500} farY={1450} />
					<FaceClose frame={frame} shirt="#3b6fd4" gear="beret" gearColor="#2b3a67" expr="angry" stache />
				</Cam>
			);
		}
		case 4: {
			// Protes: 3 seniman + plakat X merah, pan kiri
			return (
				<Cam z0={1.0} z1={1.05} dx0={40} dx1={-40} local={local} len={len}>
					<Sky mode="day" frame={frame} />
					<Mountains mode="day" />
					<HousesRow y={1380} />
					<Ground mode="day" y={1500} farY={1380} />
					<PathRoad y0={1500} />
					<RoundTree x={950} y={1500} s={0.9} />
					<Tower x={850} y={1500} scale={0.5} frame={frame} />
					<Artist x={300} y={1500} s={1.05} frame={frame} angry placard />
					<Artist x={520} y={1510} s={0.95} frame={frame} angry armUp />
					<Artist x={140} y={1510} s={0.9} frame={frame} angry />
				</Cam>
			);
		}
		case 5: {
			// Jam pasir + dokumen "20 TAHUN", push-in
			return (
				<Cam z0={1.05} z1={1.18} local={local} len={len}>
					<Sky mode="dawn" frame={frame} sun={false} />
					<Ground mode="dawn" y={1500} farY={1440} />
					<Tower x={860} y={1500} scale={0.42} frame={frame} />
					<rect x={120} y={1400} width={840} height={100} rx={14} fill="#8a5a2b" stroke={INK} strokeWidth={5} />
					<Hourglass x={360} y={1150} s={1.0} frame={frame} />
					<g transform="translate(700 1080) rotate(-4)">
						<rect x={-190} y={-130} width={380} height={260} rx={12} fill="#fdf6e3" stroke="#8a5a2b" strokeWidth={5} />
						<text x={0} y={20} fontSize={120} fontWeight="bold" fill="#2b3a67" textAnchor="middle" fontFamily="DejaVu Sans">20</text>
						<text x={0} y={95} fontSize={44} fontWeight="bold" fill="#8a5a2b" textAnchor="middle" fontFamily="DejaVu Sans">TAHUN</text>
						<line x1={-140} y1={-90} x2={140} y2={-90} stroke="#c9b98a" strokeWidth={4} />
					</g>
					<Artist x={250} y={1500} s={0.85} frame={frame} />
				</Cam>
			);
		}
		case 6: {
			// 1909 senja oranye, menara wide, zoom-out, daun gugur
			return (
				<Cam z0={1.12} z1={1.0} local={local} len={len}>
					<Sky mode="dusk" frame={frame} />
					<Mountains mode="dusk" />
					<HousesRow y={1200} />
					<Ground mode="dusk" y={1330} farY={1200} />
					<PathRoad y0={1330} />
					<Cypress x={110} y={1560} s={1.0} />
					<RoundTree x={950} y={1560} s={0.9} />
					<Tower x={540} y={1560} scale={0.62} frame={frame} />
					<SignBoard x={200} y={1470} text="1909" frame={frame} />
					{[0, 1, 2, 3, 4].map((i) => {
						const x = ((frame * 1.2 + i * 300) % 1200) - 60;
						const y = 300 + i * 130 + Math.sin(frame / 20 + i) * 20;
						return (
							<ellipse key={i} cx={x} cy={y} rx={16} ry={7} fill="#c96a2e" opacity={0.8} transform={`rotate(${20 + i * 12} ${x} ${y})`} />
						);
					})}
				</Cam>
			);
		}
		case 7: {
			// Wrecking ball mengayun ke kaki menara (senja)
			return (
				<Cam z0={1.3} z1={1.42} dy0={80} dy1={80} local={local} len={len}>
					<Sky mode="dusk" frame={frame} />
					<Ground mode="dusk" y={1680} farY={1620} />
					<Tower x={720} y={1700} scale={0.85} frame={frame} />
					<Crane x={250} y={1700} frame={frame} />
				</Cam>
			);
		}
		case 8: {
			// Derek + pekerja palu, pan kanan (senja)
			return (
				<Cam z0={1.0} z1={1.05} dx0={-50} dx1={50} local={local} len={len}>
					<Sky mode="dusk" frame={frame} />
					<Ground mode="dusk" y={1600} farY={1540} />
					<Tower x={780} y={1600} scale={0.7} frame={frame} />
					<Crane x={300} y={1600} frame={frame} />
					<Worker x={430} y={1600} s={1.0} frame={frame} />
					<Worker x={580} y={1610} s={0.95} frame={frame} hammerPhase={55} />
				</Cam>
			);
		}
		case 9: {
			// Rahasia malam: menara gelap, lampu puncak merah berdenyut
			return (
				<Cam z0={1.0} z1={1.12} dy0={0} dy1={-60} local={local} len={len}>
					<Sky mode="night" frame={frame} sun={false} />
					<Mountains mode="night" />
					<HousesRow y={1200} night />
					<Ground mode="night" y={1330} farY={1200} />
					<PathRoad y0={1330} />
					<Cypress x={110} y={1560} s={1.0} night />
					<RoundTree x={950} y={1560} s={0.9} night />
					<Tower x={540} y={1560} scale={0.62} frame={frame} />
				</Cam>
			);
		}
		case 10: {
			// Close-up antena + gelombang radio berdenyut (malam)
			return (
				<Cam z0={1.6} z1={1.9} dy0={300} dy1={340} local={local} len={len}>
					<Sky mode="night" frame={frame} sun={false} />
					<Tower x={540} y={1980} scale={1.1} frame={frame} waves />
				</Cam>
			);
		}
		case 11: {
			// Peta bergaya Paris -> London
			const arcP = ease(local / len);
			const ax = 300 + 480 * arcP;
			const ay = 1250 - Math.sin(arcP * Math.PI) * 420;
			return (
				<Cam z0={1.0} z1={1.05} local={local} len={len}>
					<Sky mode="night" frame={frame} sun={false} />
					<rect x={80} y={620} width={920} height={900} rx={40} fill="#1d3a5f" stroke="#7fd4ff" strokeWidth={4} />
					{[0, 1, 2].map((i) => (
						<path
							key={i}
							d={`M ${140 + i * 260} ${700 + i * 120} q 40 12 80 0 q 40 -12 80 0`}
							fill="none"
							stroke="#7fb2e8"
							strokeWidth={5}
							opacity={0.5}
							transform={`translate(${Math.sin(frame / 20 + i) * 14} 0)`}
						/>
					))}
					<ellipse cx={330} cy={1180} rx={190} ry={260} fill="#4a7a4e" stroke={INK} strokeWidth={3} />
					<ellipse cx={760} cy={830} rx={130} ry={170} fill="#4a7a4e" stroke={INK} strokeWidth={3} />
					<circle cx={300} cy={1120} r={8} fill="#2e5c22" />
					<circle cx={380} cy={1260} r={8} fill="#2e5c22" />
					<circle cx={740} cy={800} r={7} fill="#2e5c22" />
					<path d="M 300 1250 Q 540 760 780 880" fill="none" stroke="#ffd76a" strokeWidth={6} strokeDasharray="16 14" />
					<circle cx={300} cy={1250} r={18} fill="#ff3b30" stroke={INK} strokeWidth={3} />
					<circle cx={300} cy={1250} r={30} fill="none" stroke="#ff3b30" strokeWidth={4} opacity={0.5 + 0.5 * Math.sin(frame / 10)} />
					<circle cx={780} cy={880} r={18} fill="#ffd76a" stroke={INK} strokeWidth={3} />
					<circle cx={780} cy={880} r={30} fill="none" stroke="#ffd76a" strokeWidth={4} opacity={0.5 + 0.5 * Math.sin(frame / 10 + 2)} />
					<Tower x={300} y={1250} scale={0.09} frame={frame} antenna={false} />
					<g transform="translate(780 880)">
						<rect x={-14} y={-70} width={28} height={70} fill="#8a6f4d" stroke={INK} strokeWidth={3} />
						<polygon points="-22,-70 0,-110 22,-70" fill="#5d6b82" stroke={INK} strokeWidth={3} />
						<circle cx={0} cy={-88} r={8} fill="#fdf6e3" stroke={INK} strokeWidth={2} />
					</g>
					<text x={300} y={1330} fontSize={44} fontWeight="bold" fill="#ffffff" stroke="#000000" strokeWidth={7} paintOrder="stroke" textAnchor="middle" fontFamily="DejaVu Sans">PARIS</text>
					<text x={780} y={800} fontSize={44} fontWeight="bold" fill="#ffffff" stroke="#000000" strokeWidth={7} paintOrder="stroke" textAnchor="middle" fontFamily="DejaVu Sans">LONDON</text>
					<circle cx={ax} cy={ay} r={16} fill="#7fd4ff" stroke={INK} strokeWidth={3} />
					<circle cx={ax} cy={ay} r={28} fill="none" stroke="#7fd4ff" strokeWidth={4} opacity={0.6} />
					<g transform="translate(920 700)">
						<circle r={34} fill="#fdf6e3" stroke={INK} strokeWidth={3} />
						<text x={0} y={10} fontSize={30} fontWeight="bold" fill="#2b3a67" textAnchor="middle" fontFamily="DejaVu Sans">N</text>
						<polygon points="0,-26 6,-8 -6,-8" fill="#e03131" />
					</g>
				</Cam>
			);
		}
		case 12: {
			// Globe + busur 6000 km
			const rot = interpolate(local, [0, len], [-14, 14]);
			return (
				<Cam z0={1.0} z1={1.06} local={local} len={len}>
					<Sky mode="night" frame={frame} sun={false} />
					<g transform={`rotate(${rot} 540 1000)`}>
						<circle cx={540} cy={1000} r={380} fill="#2f6fb2" stroke={INK} strokeWidth={5} />
						<ellipse cx={540} cy={1000} rx={380} ry={150} fill="none" stroke="#7fb2e8" strokeWidth={4} />
						<ellipse cx={540} cy={1000} rx={150} ry={380} fill="none" stroke="#7fb2e8" strokeWidth={4} />
						<ellipse cx={430} cy={900} rx={120} ry={80} fill="#4a7a4e" stroke={INK} strokeWidth={3} />
						<ellipse cx={680} cy={1120} rx={130} ry={90} fill="#4a7a4e" stroke={INK} strokeWidth={3} />
						<ellipse cx={620} cy={820} rx={70} ry={50} fill="#4a7a4e" stroke={INK} strokeWidth={3} />
						<path d="M 260 900 Q 540 480 830 950" fill="none" stroke="#ffd76a" strokeWidth={7} strokeDasharray="18 14" />
						<circle cx={260} cy={900} r={16} fill="#ff3b30" stroke={INK} strokeWidth={3} />
						<circle cx={830} cy={950} r={16} fill="#ffd76a" stroke={INK} strokeWidth={3} />
					</g>
					<g transform="translate(540 1520)">
						<rect x={-210} y={-55} width={420} height={110} rx={16} fill="#fdf6e3" stroke="#8a5a2b" strokeWidth={5} />
						<text x={0} y={18} fontSize={56} fontWeight="bold" fill="#2b3a67" textAnchor="middle" fontFamily="DejaVu Sans">6.000 km</text>
					</g>
				</Cam>
			);
		}
		case 13: {
			// Prajurit berjaga — CLOSE-UP wajah (helm, fajar)
			return (
				<Cam z0={1.0} z1={1.06} dy0={0} dy1={-10} local={local} len={len}>
					<Sky mode="dawn" frame={frame} />
					<HousesRow y={640} />
					<Ground mode="dawn" y={1500} farY={1450} />
					<g transform="translate(60 150)">
						<rect x={0} y={0} width={6} height={180} fill="#8a5a2b" />
						<rect x={6} y={0} width={120} height={72} rx={4} fill="#ffffff" stroke={INK} strokeWidth={3} />
						<rect x={6} y={0} width={40} height={72} fill="#2b4fa2" />
						<rect x={86} y={0} width={40} height={72} fill="#e03131" />
					</g>
					<FaceClose frame={frame} shirt="#5b7a4e" gear="helmet" gearColor="#4a6741" expr="neutral" />
				</Cam>
			);
		}
		case 14: {
			// Diselamatkan: fajar emas, zoom-out, seniman takjub
			return (
				<Cam z0={1.15} z1={1.0} local={local} len={len}>
					<Sky mode="gold" frame={frame} />
					<Mountains mode="gold" />
					<HousesRow y={1200} />
					<Ground mode="gold" y={1330} farY={1200} />
					<PathRoad y0={1330} />
					<RoundTree x={110} y={1560} s={1.0} />
					<Cypress x={960} y={1560} s={1.0} />
					<Tower x={540} y={1560} scale={0.62} frame={frame} waves />
					<Artist x={250} y={1560} s={1.0} frame={frame} wow armUp />
					<Artist x={830} y={1570} s={0.95} frame={frame} wow armUp />
					<Birds frame={frame} y={420} />
					<Sparkles frame={frame} />
				</Cam>
			);
		}
		case 15: {
			// Paris TANPA menara: skyline kosong + hantu garis putus-putus + hujan
			const rain = Array.from({length: 24}, (_, i) => {
				const x = (i * 97 + frame * 14) % 1150 - 35;
				const y = (i * 173 + frame * 34) % 1500 - 60;
				return <line key={i} x1={x} y1={y} x2={x - 18} y2={y + 58} stroke="#dfe6ef" strokeWidth={6} opacity={0.6} />;
			});
			return (
				<Cam z0={1.0} z1={1.08} dx0={0} dx1={-30} local={local} len={len}>
					<Sky mode="grey" frame={frame} sun={false} />
					<Mountains mode="grey" />
					<HousesRow y={1200} />
					<Ground mode="grey" y={1330} farY={1200} />
					<PathRoad y0={1330} />
					<GhostTower x={540} y={1560} scale={0.62} frame={frame} />
					{rain}
				</Cam>
			);
		}
		default: {
			// Payoff: menara emas berkilau, burung, kerumunan bahagia
			return (
				<Cam z0={1.0} z1={1.1} dy0={0} dy1={-40} local={local} len={len}>
					<Sky mode="gold" frame={frame} />
					<Mountains mode="gold" />
					<HousesRow y={1200} />
					<Ground mode="gold" y={1330} farY={1200} />
					<PathRoad y0={1330} />
					<RoundTree x={110} y={1560} s={1.0} />
					<Cypress x={960} y={1560} s={1.0} />
					<Tower x={540} y={1560} scale={0.65} frame={frame} waves gold />
					<Birds frame={frame} y={420} />
					<Crowd x={540} y={1560} s={0.85} frame={frame} colors={['#e8862e', '#3b6fd4', '#c94f6d', '#5b7a4e', '#8a5a2b']} />
					<Sparkles frame={frame} />
					<Hearts frame={frame} />
				</Cam>
			);
		}
	}
	})();
	return (
		<Svg>
			{scene}
			<Caption frame={frame} />
		</Svg>
	);
};
