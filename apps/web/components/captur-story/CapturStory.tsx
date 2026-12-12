"use client";

import { useEffect, useId, useRef } from "react";

const PFX =
	"https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/";

const pxUrl = (file: string, w: number) =>
	`https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(PFX + file)}&w=${w}&q=85`;

const FILES = {
	gridA: "hf_20261118_061436_77e1a13d-60a0-4746-bf7b-53b2365609f5.png",
	gridB: "hf_20261118_061435_8a1828bc-a149-44ea-80fd-c4c33eef7407.png",
	gridC: "hf_20261118_061433_df51e37b-d8b8-40b1-9830-01ea6c20c83d.png",
	skyPlate: "hf_20261118_061434_a222c9d2-715b-44b7-873f-0548d1624211.png",
	skyVideo: `${PFX}hf_20261118_065029_a6ae2ebb-cd79-41fd-ae60-6b66fdda04ee.mp4`,
	camera: "hf_20261118_061547_10365665-40d3-4390-944f-7bcb10dc6d4a.png",
	stickers: "hf_20261118_061547_979f8673-f904-4102-90a0-6458bce33bc8.png",
} as const;

type CropBox = readonly [number, number, number, number];

const CROPS = {
	plane: [0.594, 0.613, 0.891, 0.816],
	conch: [0.109, 0.121, 0.43, 0.422],
	pearl: [0.625, 0.152, 0.863, 0.395],
	capsule: [0.094, 0.656, 0.418, 0.793],
	camera: [0.148, 0.141, 0.879, 0.809],
} as const satisfies Record<string, CropBox>;

function spriteCss(url: string, [x0, y0, x1, y1]: CropBox) {
	const dx = x1 - x0;
	const dy = y1 - y0;
	const sx = (100 / dx).toFixed(4);
	const sy = (100 / dy).toFixed(4);
	const px = dx === 1 ? "0%" : `${((x0 / (1 - dx)) * 100).toFixed(4)}%`;
	const py = dy === 1 ? "0%" : `${((y0 / (1 - dy)) * 100).toFixed(4)}%`;
	return {
		backgroundImage: `url("${url}")`,
		backgroundSize: `${sx}% ${sy}%`,
		backgroundPosition: `${px} ${py}`,
		backgroundRepeat: "no-repeat" as const,
	};
}

// 12 card art sources matching grid quadrants: 0..5 hero fan, 6..11 join later
const CARD_DEFS: Array<{
	id: string;
	file: string;
	col: number;
	row: number;
}> = [
	{ id: "c0", file: FILES.gridB, col: 1, row: 1 }, // 0 B-BR
	{ id: "c1", file: FILES.gridA, col: 1, row: 0 }, // 1 A-TR
	{ id: "c2", file: FILES.gridA, col: 0, row: 1 }, // 2 A-BL
	{ id: "c3", file: FILES.gridA, col: 1, row: 1 }, // 3 A-BR
	{ id: "c4", file: FILES.gridB, col: 0, row: 0 }, // 4 B-TL
	{ id: "c5", file: FILES.gridB, col: 1, row: 0 }, // 5 B-TR
	{ id: "c6", file: FILES.gridC, col: 1, row: 0 }, // 6 C-TR
	{ id: "c7", file: FILES.gridC, col: 0, row: 0 }, // 7 C-TL
	{ id: "c8", file: FILES.gridB, col: 0, row: 1 }, // 8 B-BL
	{ id: "c9", file: FILES.gridA, col: 0, row: 0 }, // 9 A-TL
	{ id: "c10", file: FILES.gridC, col: 0, row: 1 }, // 10 C-BL
	{ id: "c11", file: FILES.gridC, col: 1, row: 1 }, // 11 C-BR
];

const HERO_TEXT = "Captur in Motion";
const HERO_CHAR_ENTRIES = HERO_TEXT.split("").map((ch, pos) => ({
	key: `h-${pos}-${ch === " " ? "sp" : ch}`,
	ch,
	sp: ch === " " ? "1" : "0",
}));
const NON_SPACE_TOTAL = HERO_CHAR_ENTRIES.filter((c) => c.sp === "0").length; // 14

const PIXEL_PALETTE: Record<string, string> = {
	k: "#1F2430",
	b: "#7DA3BB",
	w: "#FFFFFF",
	p: "#DDAD95",
};

interface PixelRect {
	key: string;
	x: number;
	y: number;
	fill: string;
}

const RAW_PIXEL_ICONS: Array<{ id: string; grid: string[] }> = [
	{
		id: "plane",
		grid: [
			"........k",
			"......kkb",
			"....kkwkb",
			"..kkwwkb.",
			"kkwwwkbb.",
			"..kkkbb..",
			"....kb...",
			"....k....",
			".........",
		],
	},
	{
		id: "shell",
		grid: [
			"...kkk...",
			"..kbwbk..",
			".kbwbwbk.",
			"kbwbwbwbk",
			"kwbwbwbwk",
			".kbwbwbk.",
			"..kbbbk..",
			"...kkk...",
			".........",
		],
	},
	{
		id: "boat",
		grid: [
			"....k....",
			"....kb...",
			"....kbb..",
			"...wkbbb.",
			"..wwkbbb.",
			"....k....",
			"kkkkkkkkk",
			".kpppppk.",
			"..kkkkk..",
		],
	},
	{
		id: "lighthouse",
		grid: [
			"...kkk...",
			"..kbbbk..",
			"...kwk...",
			"...kbk...",
			"...kwk...",
			"...kbk...",
			"..kwwwk..",
			"..kbbbk..",
			".kkkkkkk.",
		],
	},
	{
		id: "fish",
		grid: [
			".........",
			"...kkk..k",
			"..kbbbkkk",
			".kbwbbbbk",
			"kbbbbbkkk",
			".kbbbbk.k",
			"..kkkk...",
			".........",
			".........",
		],
	},
	{
		id: "wave",
		grid: [
			".........",
			"...kkk...",
			"..kbbbk..",
			".kbwwbbk.",
			"kbw..kbbk",
			"kb....kbk",
			"bbbbbbbbb",
			"kkkkkkkkk",
			".........",
		],
	},
	{
		id: "sun",
		grid: [
			"....p....",
			".p..k..p.",
			"...kpk...",
			"..kpppk..",
			"pkpppppkp",
			"..kpppk..",
			"...kpk...",
			".p..k..p.",
			"....p....",
		],
	},
];

const PIXEL_ICONS: Array<{ id: string; rects: PixelRect[] }> =
	RAW_PIXEL_ICONS.map((item) => {
		const rects: PixelRect[] = [];
		item.grid.forEach((row, ry) => {
			row.split("").forEach((cell, rx) => {
				const fill = PIXEL_PALETTE[cell];
				if (fill) {
					rects.push({ key: `${item.id}-${rx}-${ry}`, x: rx, y: ry, fill });
				}
			});
		});
		return { id: item.id, rects };
	});

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const eInOut = (t: number) =>
	t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const eOutCubic = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;
const eBackOut = (t: number, overshoot = 1.15) => {
	const u = clamp(t, 0, 1) - 1;
	return 1 + (overshoot + 1) * u * u * u + overshoot * u * u;
};

// Approximates cubic-bezier(0.25, 0.75, 0.2, 1)
function eGlide(t: number): number {
	const u = clamp(t, 0, 1);
	return 1 - (1 - u) ** 2.35 * (1 - 0.15 * u);
}

function catmullRomPoint(
	pts: Array<[number, number, number]>,
	t: number,
): { x: number; y: number; dx: number; dy: number } {
	const first = pts[0];
	const second = pts[1];
	const lastPt = pts[pts.length - 1];
	const prevLastPt = pts[pts.length - 2];
	if (!first || !second || !lastPt || !prevLastPt) {
		return { x: 0, y: 0, dx: 1, dy: 0 };
	}
	if (t <= first[0]) {
		const dt = Math.max(1e-4, second[0] - first[0]);
		return {
			x: first[1],
			y: first[2],
			dx: (second[1] - first[1]) / dt,
			dy: (second[2] - first[2]) / dt,
		};
	}
	const last = pts.length - 1;
	if (t >= lastPt[0]) {
		const dt = Math.max(1e-4, lastPt[0] - prevLastPt[0]);
		return {
			x: lastPt[1],
			y: lastPt[2],
			dx: (lastPt[1] - prevLastPt[1]) / dt,
			dy: (lastPt[2] - prevLastPt[2]) / dt,
		};
	}
	let seg = 0;
	for (let i = 0; i < last; i++) {
		const cur = pts[i];
		const nxt = pts[i + 1];
		if (cur && nxt && t >= cur[0] && t <= nxt[0]) {
			seg = i;
			break;
		}
	}
	const p0 = pts[Math.max(0, seg - 1)] ?? first;
	const p1 = pts[seg] ?? first;
	const p2 = pts[seg + 1] ?? lastPt;
	const p3 = pts[Math.min(last, seg + 2)] ?? lastPt;
	const span = Math.max(1e-4, p2[0] - p1[0]);
	const s = (t - p1[0]) / span;
	const s2 = s * s;
	const s3 = s2 * s;

	const interp = (a: number, b: number, c: number, d: number) =>
		0.5 *
		(2 * b +
			(-a + c) * s +
			(2 * a - 5 * b + 4 * c - d) * s2 +
			(-a + 3 * b - 3 * c + d) * s3);

	const deriv = (a: number, b: number, c: number, d: number) =>
		(0.5 *
			(-a +
				c +
				2 * (2 * a - 5 * b + 4 * c - d) * s +
				3 * (-a + 3 * b - 3 * c + d) * s2)) /
		span;

	return {
		x: interp(p0[1], p1[1], p2[1], p3[1]),
		y: interp(p0[2], p1[2], p2[2], p3[2]),
		dx: deriv(p0[1], p1[1], p2[1], p3[1]),
		dy: deriv(p0[2], p1[2], p2[2], p3[2]),
	};
}

type Pose = [number, number, number, number, number]; // x, y, rot, scale, op

function ManifestCharText({ text, grey }: { text: string; grey?: boolean }) {
	const chars = text.split("").map((ch, pos) => ({
		key: `${text}-${pos}-${ch}`,
		ch,
		delay: `${pos * 35}ms`,
	}));
	return (
		<span className={`m-item m-word ${grey ? "m-g" : ""}`} data-rev="word">
			{chars.map((item) => (
				<span
					className="m-ch"
					key={item.key}
					style={{ transitionDelay: item.delay }}
				>
					{item.ch}
				</span>
			))}
		</span>
	);
}

function SparkleIcon() {
	return (
		<span className="m-item m-sparkle" data-rev="pop" data-rot="0">
			<svg viewBox="0 0 20 20" aria-hidden="true">
				<path
					d="M10 0c.8 5.6 3.6 8.6 10 10-6.4 1.4-9.2 4.4-10 10-.8-5.6-3.6-8.6-10-10 6.4-1.4 9.2-4.4 10-10z"
					fill="#F4E3D3"
				/>
			</svg>
		</span>
	);
}

export function CapturStory() {
	const storyId = useId();
	const manifestoId = useId();
	const rootRef = useRef<HTMLDivElement>(null);
	const storyRef = useRef<HTMLElement>(null);
	const heroRef = useRef<HTMLElement>(null);
	const headHoldRef = useRef<HTMLDivElement>(null);
	const planeRef = useRef<HTMLDivElement>(null);
	const processRef = useRef<HTMLDivElement>(null);
	const cardsLayerRef = useRef<HTMLDivElement>(null);
	const skyPanelRef = useRef<HTMLDivElement>(null);
	const skyPlateRef = useRef<HTMLDivElement>(null);
	const skyVideoRef = useRef<HTMLVideoElement>(null);
	const cameraRef = useRef<HTMLDivElement>(null);
	const blackoutRef = useRef<HTMLDivElement>(null);
	const manifestoRef = useRef<HTMLElement>(null);
	const trackRef = useRef<HTMLDivElement>(null);
	const navLogoRef = useRef<HTMLAnchorElement>(null);
	const navCtaRef = useRef<HTMLAnchorElement>(null);
	const heroWordRef = useRef<HTMLSpanElement>(null);

	useEffect(() => {
		const rootNode = rootRef.current;
		const storyNode = storyRef.current;
		const heroNode = heroRef.current;
		const headHoldNode = headHoldRef.current;
		const planeNode = planeRef.current;
		const processNode = processRef.current;
		const cardsLayerNode = cardsLayerRef.current;
		const skyPanelNode = skyPanelRef.current;
		const skyPlateNode = skyPlateRef.current;
		const skyVideoEl = skyVideoRef.current;
		const cameraNode = cameraRef.current;
		const blackoutNode = blackoutRef.current;
		const manifestoNode = manifestoRef.current;
		const trackNode = trackRef.current;
		if (
			!rootNode ||
			!storyNode ||
			!heroNode ||
			!headHoldNode ||
			!planeNode ||
			!processNode ||
			!cardsLayerNode ||
			!skyPanelNode ||
			!skyPlateNode ||
			!cameraNode ||
			!blackoutNode ||
			!manifestoNode ||
			!trackNode
		) {
			return;
		}
		const rootEl: HTMLDivElement = rootNode;
		const storyEl: HTMLElement = storyNode;
		const heroEl: HTMLElement = heroNode;
		const headHoldEl: HTMLDivElement = headHoldNode;
		const planeEl: HTMLDivElement = planeNode;
		const processEl: HTMLDivElement = processNode;
		const cardsLayerEl: HTMLDivElement = cardsLayerNode;
		const skyPanelEl: HTMLDivElement = skyPanelNode;
		const skyPlateEl: HTMLDivElement = skyPlateNode;
		const cameraEl: HTMLDivElement = cameraNode;
		const blackoutEl: HTMLDivElement = blackoutNode;
		const manifestoEl: HTMLElement = manifestoNode;
		const trackEl: HTMLDivElement = trackNode;

		const rmQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
		let reducedMotion = rmQuery.matches;
		const finePointer = window.matchMedia("(pointer: fine)").matches;
		const heroWordEl = heroWordRef.current;

		const navLinks = Array.from(
			rootEl.querySelectorAll<HTMLAnchorElement>(".nav-link"),
		);
		const charEls = Array.from(
			headHoldEl.querySelectorAll<HTMLSpanElement>(".h-ch"),
		);
		const iconEls = Array.from(
			headHoldEl.querySelectorAll<HTMLSpanElement>(".px-ic"),
		);
		const cardEls = Array.from(
			cardsLayerEl.querySelectorAll<HTMLDivElement>(".story-card"),
		);
		const procWords = Array.from(
			processEl.querySelectorAll<HTMLSpanElement>(".p-word"),
		);
		const procSub = processEl.querySelector<HTMLParagraphElement>(".p-sub");
		const procBtn = processEl.querySelector<HTMLAnchorElement>(".p-cta");
		const skyWords = Array.from(
			skyPanelEl.querySelectorAll<HTMLSpanElement>(".s-word"),
		);
		const manifestItems = Array.from(
			trackEl.querySelectorAll<HTMLElement>(".m-item"),
		);

		let W = window.innerWidth;
		let H = window.innerHeight;
		let mob = false;
		let u = 1;
		let n = 1;
		let hfs = 100;
		let ic = 62;
		let cw = 200;

		let prefixWidths: number[] = [];
		let fullWordW = 0;

		function measureChars() {
			if (!heroWordEl || charEls.length === 0) return;
			const first = charEls[0];
			if (!first) return;
			const prevW = heroWordEl.style.width;
			heroWordEl.style.width = "auto";
			const range = document.createRange();
			prefixWidths = charEls.map((el) => {
				range.setStartBefore(first);
				range.setEndAfter(el);
				const w = range.getBoundingClientRect().width;
				return w > 0 ? w : hfs * 0.55;
			});
			heroWordEl.style.width = prevW;
			fullWordW = prefixWidths[prefixWidths.length - 1] ?? hfs * 8;
		}

		function updateLayout() {
			W = window.innerWidth;
			H = window.innerHeight;
			mob = W < 820 && W < H * 1.1;
			u = Math.min(W / 1440, H / 800);
			n = mob ? Math.min(1, W / 560) : Math.min(1.25, Math.max(0.62, W / 1440));
			hfs = mob ? Math.min(W * 0.12, H * 0.09) : Math.min(W * 0.074, H * 0.135);
			ic = hfs * 0.62;
			const pfs = mob
				? Math.min(W * 0.085, 40)
				: Math.min(W * 0.0335, H * 0.062);
			const sfs = mob ? Math.min(W * 0.09, 44) : Math.min(W * 0.042, H * 0.078);
			const mfs = mob
				? Math.min(W * 0.11, H * 0.075)
				: Math.min(W * 0.05, H * 0.1);
			const camw = mob
				? Math.min(W * 0.62, H * 0.34)
				: Math.min(W * 0.19, H * 0.36);
			cw = mob ? Math.min(W * 0.3, H * 0.2) : Math.min(W / 1440, H / 780) * 218;

			const docStyle = document.documentElement.style;
			docStyle.setProperty("--u", `${u}px`);
			docStyle.setProperty("--n", `${n}px`);
			docStyle.setProperty("--hfs", `${hfs}px`);
			docStyle.setProperty("--ic", `${ic}px`);
			docStyle.setProperty("--pfs", `${pfs}px`);
			docStyle.setProperty("--sfs", `${sfs}px`);
			docStyle.setProperty("--mfs", `${mfs}px`);
			docStyle.setProperty("--camw", `${camw}px`);
			docStyle.setProperty("--cw", `${cw}`);
			docStyle.setProperty("--cwu", `${cw}px`);
			cardsLayerEl?.style.setProperty("--cw", `${cw}`);
			cardsLayerEl?.style.setProperty("--cwu", `${cw}px`);

			measureChars();
		}

		updateLayout();
		let disposed = false;
		document.fonts?.ready.then(() => {
			if (!disposed) measureChars();
		});

		// Scroll state (wheel glide for desktop fine pointer)
		let sy = window.scrollY;
		let ty = sy;
		let lastWheelTime = 0;

		const onWheel = (e: WheelEvent) => {
			if (reducedMotion || !finePointer || e.ctrlKey) return;
			e.preventDefault();
			const raw = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
			const maxScroll = Math.max(
				0,
				document.documentElement.scrollHeight - window.innerHeight,
			);
			ty = clamp(ty + raw * 0.75, 0, maxScroll);
			lastWheelTime = performance.now();
			window.scrollTo(0, ty);
		};

		if (finePointer && !reducedMotion) {
			window.addEventListener("wheel", onWheel, { passive: false });
		}

		// Hero headline icon + char state
		function firstIconSlotPercent(): [number, number] {
			const iconGap = 0.2 * ic;
			const icons7W = 7 * ic + 6 * iconGap;
			const xPx = W * 0.5 - icons7W / 2 + ic / 2;
			const yPx = H * 0.41;
			return [(xPx / W) * 100, (yPx / H) * 100];
		}

		const cardOrder = [5, 2, 0, 1, 3, 4];
		const cardTimes = [0.53, 0.6, 0.63, 0.7, 0.8, 0.86];

		const stepAng = (R: number) =>
			2 * Math.asin(Math.min(0.99, (1.05 * cw) / (2 * R)));

		function computeTargetPoses(p: number): Pose[] {
			const poses: Pose[] = new Array(12);

			// Scatter positions
			const scatDesk: Array<[number, number, number]> = [
				[0.08, 0.46, -20],
				[0.2, 0.86, -12],
				[0.8, 0.84, 14],
				[0.38, 1.04, -8],
				[0.92, 0.42, 16],
				[0.62, 1.04, 9],
			];
			const scatMob: Array<[number, number, number]> = [
				[0.06, 0.6, -20],
				[0.45, 0.66, 12],
				[0.94, 0.6, 16],
				[0.22, 0.93, -14],
				[0.72, 0.96, 9],
				[0.5, 1.3, 0],
			];
			const scatArr = mob ? scatMob : scatDesk;

			const fanT = eInOut(clamp((p - 0.004) / 0.081, 0, 1));
			const toPileT = eInOut(clamp((p - 0.21) / 0.1, 0, 1));
			const toWheelT = eGlide(clamp((p - 0.31) / 0.1, 0, 1));
			const wheelRotT = eInOut(clamp((p - 0.41) / 0.16, 0, 1));
			const rotOffset = -3 * wheelRotT;

			for (let i = 0; i < 12; i++) {
				// 1. Hero Fan
				let fan: Pose = [W * 0.5, H * 1.4, 0, 1, 0];
				if (i < 6) {
					const R = mob ? W * 1.35 : (1250 * W) / 1440;
					const th = (i - 2.5) * stepAng(R);
					const cx = mob ? W * 0.5 : W * 0.55;
					const cy = H * 0.86 + R;
					const x = cx + R * Math.sin(th) - (mob ? 0 : W * 0.02);
					const y = cy - R * Math.cos(th) + (mob ? cw * 0.2 : 0);
					fan = [x, y, (th * 180) / Math.PI, 1, 1];
				}

				// 2. Scatter
				let scat: Pose = [W * 0.5, H * 1.4, 0, 1, 0];
				const scatEntry = scatArr[i];
				if (i < 6 && scatEntry) {
					const [fx, fyRaw, frot] = scatEntry;
					const fy = H < 500 && fyRaw < 0.1 ? fyRaw + 0.08 : fyRaw;
					scat = [W * fx, H * fy, frot, 1, 1];
				}

				// Blend fan -> scatter
				const fs: Pose = [
					lerp(fan[0], scat[0], fanT),
					lerp(fan[1], scat[1], fanT),
					lerp(fan[2], scat[2], fanT),
					lerp(fan[3], scat[3], fanT),
					lerp(fan[4], scat[4], fanT),
				];

				// 3. Pile
				const pileX = W * 0.5 + ((i % 3) - 1) * cw * 0.08;
				const pileY = H * 0.62 + (((i * 7) % 5) - 2) * cw * 0.04;
				const pileRot = (i % 2 === 0 ? 1 : -1) * (4 + i * 1.3);
				const pile: Pose = [pileX, pileY, pileRot, 1, 1];

				const fp: Pose = [
					lerp(fs[0], pile[0], toPileT),
					lerp(fs[1], pile[1], toPileT),
					lerp(fs[2], pile[2], toPileT),
					lerp(fs[3], pile[3], toPileT),
					i >= 6 ? lerp(0, 1, toPileT) : lerp(fs[4], 1, toPileT),
				];

				// 4. Wheel
				const slot = ((((i + rotOffset) % 12) + 12) % 12) - 5.5;
				const Rw = mob ? W * 1.2 : (900 * W) / 1440;
				const angW = slot * stepAng(Rw);
				const degW = (angW * 180) / Math.PI;
				const cxW = W * 0.5;
				const cyW = (mob ? H * 0.76 : H * 0.82) + Rw;
				const wx = cxW + Rw * Math.sin(angW);
				const wy = cyW - Rw * Math.cos(angW);
				const wOp = Math.abs(degW) < 62 ? 1 : 0;

				poses[i] = [
					lerp(fp[0], wx, toWheelT),
					lerp(fp[1], wy, toWheelT),
					lerp(fp[2], degW, toWheelT),
					lerp(fp[3], 1, toWheelT),
					lerp(fp[4], wOp, toWheelT),
				];
			}
			return poses;
		}

		// Current displayed poses for inertia
		const dispPoses: Pose[] = computeTargetPoses(0).map((p) => [...p]);
		let skyDisp = 0;
		let procRevealedAt: number | null = null;
		let skyRevealedAt: number | null = null;
		let videoPlaying = false;
		let videoFadedIn = false;

		const startTime = performance.now();
		let lastFrame = startTime;
		let rafId = 0;

		let prevStepCompleted = -1;
		let slideFromOffsetX = 0;
		let slideToOffsetX = 0;
		let lastTargetOffsetX = 0;
		let slideStepFrac = 1;

		function renderHeroIntro(t: number, scrollP: number) {
			if (reducedMotion) {
				if (navLogoRef.current) navLogoRef.current.style.opacity = "1";
				navLinks.forEach((el) => {
					el.style.opacity = "1";
					el.style.transform = "translate3d(0,0,0)";
				});
				if (navCtaRef.current)
					navCtaRef.current.style.clipPath = "inset(0 0 0 0)";
				planeEl.style.opacity = "0";
				if (heroWordEl) {
					heroWordEl.style.opacity = "1";
					heroWordEl.style.width = "auto";
					heroWordEl.style.overflow = "visible";
					heroWordEl.style.left = `${-fullWordW / 2}px`;
					heroWordEl.style.top = `${-hfs * 0.54}px`;
				}
				iconEls.forEach((el) => {
					el.style.opacity = "0";
				});
				return;
			}

			// Logo 0.15 -> 0.35
			const logoOp = eOutCubic((t - 0.15) / 0.2);
			if (navLogoRef.current) {
				navLogoRef.current.style.opacity = `${logoOp}`;
			}

			// Nav links 0.20+0.03i -> 0.42+0.03i
			navLinks.forEach((el, idx) => {
				const st = 0.2 + idx * 0.03;
				const lt = eOutCubic((t - st) / 0.22);
				el.style.opacity = `${lt}`;
				el.style.transform = `translate3d(0, ${(1 - lt) * 6}px, 0)`;
			});

			// Nav CTA wipe from right 0.23 -> 0.42
			if (navCtaRef.current) {
				const ct = eOutCubic((t - 0.23) / 0.19);
				const insetL = ((1 - ct) * 100).toFixed(2);
				navCtaRef.current.style.clipPath = `inset(0 0 0 ${insetL}% round calc(12 * var(--n)))`;
			}

			// Paper plane 0.33 -> 1.27, then shrink/fade 1.27 -> 1.33
			const [endX, endY] = firstIconSlotPercent();
			const pts: Array<[number, number, number]> = [
				[0.33, -3, 73],
				[0.45, 4, 71],
				[0.6, 13, 65],
				[0.7, 22, 55],
				[0.8, 31, 44],
				[0.87, 32.5, 47.5],
				[0.93, 26, 48],
				[1.0, 21.5, 45],
				[1.07, 22.5, 51.5],
				[1.15, 27, 52],
				[1.27, endX, endY],
			];
			if (t < 0.33 || t > 1.33 || scrollP > 0.03) {
				planeEl.style.opacity = "0";
			} else if (t <= 1.27) {
				const pt = catmullRomPoint(pts, t);
				const px = (pt.x / 100) * W;
				const py = (pt.y / 100) * H;
				const ang = (Math.atan2(pt.dy * H, pt.dx * W) * 180) / Math.PI + 18;
				planeEl.style.opacity = "1";
				planeEl.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%) rotate(${ang}deg) scale(1)`;
			} else {
				const ft = clamp((t - 1.27) / 0.06, 0, 1);
				const px = (endX / 100) * W;
				const py = (endY / 100) * H;
				planeEl.style.opacity = `${1 - ft}`;
				planeEl.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%) scale(${lerp(1, 0.6, ft)})`;
			}

			// Morph timeline: t >= 1.9, step every 0.21s (~5.26s complete)
			const MORPH_START = 1.9;
			const STEP_DUR = 0.21;
			const totalChars = HERO_CHAR_ENTRIES.length; // 16
			const elapsedMorph = Math.max(0, t - MORPH_START);
			const completedSteps = clamp(
				Math.floor(elapsedMorph / STEP_DUR),
				0,
				totalChars,
			);
			const activeIdx = completedSteps < totalChars ? completedSteps : -1;
			const stepFrac =
				activeIdx >= 0
					? (elapsedMorph - completedSteps * STEP_DUR) / STEP_DUR
					: 1;

			const prevWordW =
				completedSteps > 0 ? (prefixWidths[completedSteps - 1] ?? 0) : 0;
			const nextWordW =
				activeIdx >= 0 ? (prefixWidths[activeIdx] ?? fullWordW) : fullWordW;
			const wordGlide = eGlide(clamp((stepFrac - 0.12) / 0.72, 0, 1));
			const currentWordW =
				elapsedMorph <= 0
					? 0
					: activeIdx >= 0
						? lerp(prevWordW, nextWordW, wordGlide)
						: fullWordW;

			const visibleCharCount =
				elapsedMorph > 0 ? Math.min(totalChars, completedSteps + 1) : 0;
			const nonSpaceCountVisible = HERO_CHAR_ENTRIES.slice(
				0,
				visibleCharCount,
			).filter((c) => c.sp === "0").length;
			const lettersLeft = NON_SPACE_TOTAL - nonSpaceCountVisible;
			const iconsLeft = clamp(
				Math.ceil((7 * lettersLeft) / NON_SPACE_TOTAL),
				0,
				7,
			);
			const firstActiveIcon = 7 - iconsLeft;

			const prevNonSpace = HERO_CHAR_ENTRIES.slice(0, completedSteps).filter(
				(c) => c.sp === "0",
			).length;
			const prevIconsLeft = clamp(
				Math.ceil((7 * (NON_SPACE_TOTAL - prevNonSpace)) / NON_SPACE_TOTAL),
				0,
				7,
			);
			const prevFirstActive = 7 - prevIconsLeft;
			const consumingIcon =
				activeIdx >= 0 && firstActiveIcon > prevFirstActive
					? prevFirstActive
					: -1;

			const iconGap = 0.2 * ic;
			const wordIconGap = 1.6 * iconGap;
			const iconsW =
				iconsLeft > 0 ? iconsLeft * ic + (iconsLeft - 1) * iconGap : 0;
			const activeGap = currentWordW > 1 && iconsLeft > 0 ? wordIconGap : 0;
			const totalGroupW = currentWordW + activeGap + iconsW;

			const targetStartX = -totalGroupW / 2;
			if (completedSteps !== prevStepCompleted) {
				slideFromOffsetX =
					prevStepCompleted === -1 ? targetStartX : lastTargetOffsetX;
				slideToOffsetX = targetStartX;
				prevStepCompleted = completedSteps;
			}
			slideStepFrac = stepFrac;
			const groupStartX =
				completedSteps >= totalChars
					? -fullWordW / 2
					: lerp(
							slideFromOffsetX,
							slideToOffsetX,
							eGlide(clamp(slideStepFrac / 0.85, 0, 1)),
						);
			lastTargetOffsetX = groupStartX;

			if (heroWordEl) {
				heroWordEl.style.top = `${-hfs * 0.54}px`;
				heroWordEl.style.left = `${groupStartX}px`;
				if (elapsedMorph <= 0) {
					heroWordEl.style.opacity = "0";
					heroWordEl.style.width = "0px";
					heroWordEl.style.overflow = "hidden";
				} else if (completedSteps >= totalChars) {
					heroWordEl.style.opacity = "1";
					heroWordEl.style.width = "auto";
					heroWordEl.style.overflow = "visible";
				} else {
					heroWordEl.style.opacity = "1";
					heroWordEl.style.width = `${currentWordW}px`;
					heroWordEl.style.overflow = "hidden";
				}
			}

			// Position pixel icons centered vertically around 41%
			const iconOriginX = groupStartX + currentWordW + activeGap;
			const iconTop = -ic * 0.5;

			iconEls.forEach((el, j) => {
				if (j < prevFirstActive) {
					el.style.opacity = "0";
					return;
				}
				if (j === consumingIcon) {
					const sx = lerp(1, 1.25, clamp(stepFrac / 0.45, 0, 1));
					const sy = lerp(1, 0.16, clamp(stepFrac / 0.45, 0, 1));
					const rot =
						stepFrac < 0.45
							? lerp(0, -28, stepFrac / 0.45)
							: lerp(-28, -90, (stepFrac - 0.45) / 0.55);
					const op = stepFrac < 0.45 ? 1 : 1 - (stepFrac - 0.45) / 0.55;
					const br = 1 - clamp(stepFrac / 0.45, 0, 1);
					const slotX = iconOriginX - wordIconGap;
					el.style.opacity = `${clamp(op, 0, 1)}`;
					el.style.filter = `brightness(${br})`;
					el.style.transform = `translate3d(${slotX}px, ${iconTop}px, 0) scale(${sx}, ${sy}) rotate(${rot}deg)`;
					return;
				}

				const relSlot = j - firstActiveIcon;
				const slotX = iconOriginX + Math.max(0, relSlot) * (ic + iconGap);
				el.style.filter = "none";

				if (j === 0) {
					const op = t >= 1.27 ? 1 : 0;
					el.style.opacity = `${op}`;
					el.style.transform = `translate3d(${slotX}px, ${iconTop}px, 0) scale(1)`;
				} else {
					const appearStart = 1.27 + 0.03 + (j - 1) * 0.07;
					const sT = (t - appearStart) / 0.32;
					const fT = (t - appearStart) / 0.12;
					if (t < appearStart) {
						el.style.opacity = "0";
						el.style.transform = `translate3d(${slotX}px, ${iconTop}px, 0) scale(0)`;
					} else {
						const sc = eBackOut(sT, 1.15);
						el.style.opacity = `${clamp(fT, 0, 1)}`;
						el.style.transform = `translate3d(${slotX}px, ${iconTop}px, 0) scale(${sc})`;
					}
				}
			});
		}

		function tick(now: number) {
			const dt = Math.min(50, Math.max(0, now - lastFrame));
			lastFrame = now;
			const t = (now - startTime) / 1000;

			// Sync scroll position
			const realY = window.scrollY;
			if (reducedMotion || !finePointer) {
				sy = realY;
				ty = realY;
			} else {
				if (now - lastWheelTime > 250) {
					ty = realY;
				}
				const glideK = 1 - (1 - 0.06) ** (dt / 16.67);
				sy += (ty - sy) * glideK;
				if (Math.abs(ty - sy) < 0.25) sy = ty;
			}

			const storyTop = storyEl.offsetTop;
			const storySpan = Math.max(1, storyEl.offsetHeight - H);
			const p = reducedMotion ? 0 : clamp((sy - storyTop) / storySpan, 0, 1);

			// Keep hero tracking smooth sy when smooth wheeling
			if (!reducedMotion && finePointer) {
				heroEl.style.transform = `translate3d(0, ${realY - sy}px, 0)`;
			} else {
				heroEl.style.transform = "";
			}

			// Hero intro & morph
			renderHeroIntro(t, p);

			// Hero headline fades out before touching nav
			if (!reducedMotion) {
				const headTop = 0.41 * H - 0.54 * hfs - sy;
				const navH = 86 * n;
				const fadeStart = navH + 1.4 * hfs;
				const fadeEnd = navH + 0.15 * hfs;
				const headOp = clamp((headTop - fadeEnd) / (fadeStart - fadeEnd), 0, 1);
				headHoldEl.style.opacity = `${headOp}`;
			} else {
				headHoldEl.style.opacity = "1";
			}

			// Process block
			if (reducedMotion) {
				processEl.style.opacity = "1";
				procWords.forEach((w) => {
					w.style.opacity = "1";
					w.style.transform = "none";
					w.style.filter = "none";
				});
				if (procSub) {
					procSub.style.opacity = "1";
					procSub.style.transform = "none";
				}
				if (procBtn) {
					procBtn.style.opacity = "1";
					procBtn.style.transform = "none";
				}
			} else {
				const procFadeIn = clamp((p - 0.05) / 0.025, 0, 1);
				const procFadeOut = clamp((0.64 - p) / 0.04, 0, 1);
				processEl.style.opacity = `${procFadeIn * procFadeOut}`;
				processEl.style.pointerEvents = p > 0.07 && p < 0.65 ? "auto" : "none";

				if (p <= 0.05) {
					procRevealedAt = null;
					procWords.forEach((w) => {
						w.style.opacity = "0";
						w.style.transform = "translate3d(0, 0.35em, 0)";
						w.style.filter = "blur(6px)";
					});
					if (procSub) {
						procSub.style.opacity = "0";
						procSub.style.transform = "translate3d(0, 8px, 0)";
					}
					if (procBtn) {
						procBtn.style.opacity = "0";
						procBtn.style.transform = "translate3d(0, 8px, 0)";
					}
				} else if (p > 0.078) {
					if (procRevealedAt === null) procRevealedAt = now;
					const pe = (now - procRevealedAt) / 1000;
					procWords.forEach((w, idx) => {
						const wt = eOutCubic((pe - idx * 0.11) / 0.55);
						w.style.opacity = `${wt}`;
						w.style.transform = `translate3d(0, ${(1 - wt) * 0.35}em, 0)`;
						w.style.filter = `blur(${(1 - wt) * 6}px)`;
					});
					const subT = eOutCubic((pe - 0.7) / 0.5);
					if (procSub) {
						procSub.style.opacity = `${subT}`;
						procSub.style.transform = `translate3d(0, ${(1 - subT) * 8}px, 0)`;
					}
					const btnT = eOutCubic((pe - 0.85) / 0.5);
					if (procBtn) {
						procBtn.style.opacity = `${btnT}`;
						procBtn.style.transform = `translate3d(0, ${(1 - btnT) * 8}px, 0)`;
					}
				}
			}

			// Cards targets & inertia
			const targetPoses = computeTargetPoses(p);
			let allSettled = true;
			const directPose = reducedMotion || p <= 0.002;

			for (let i = 0; i < 12; i++) {
				const target = targetPoses[i];
				const disp = dispPoses[i];
				if (!target || !disp) continue;
				if (directPose) {
					disp[0] = target[0];
					disp[1] = target[1];
					disp[2] = target[2];
					disp[3] = target[3];
					disp[4] = target[4];
				} else {
					const w = 0.055 + (i % 4) * 0.008;
					const k = 1 - (1 - w) ** (dt / 16.67);
					disp[0] += (target[0] - disp[0]) * k;
					disp[1] += (target[1] - disp[1]) * k;
					disp[2] += (target[2] - disp[2]) * k;
					disp[3] += (target[3] - disp[3]) * k;
					disp[4] += (target[4] - disp[4]) * k;
					const dist = Math.hypot(target[0] - disp[0], target[1] - disp[1]);
					const rotDiff = Math.abs(target[2] - disp[2]);
					if (dist > 3 || rotDiff > 1) {
						allSettled = false;
					}
				}

				let [x, y, rot, sc, op] = disp;

				// Apply load rise on hero cards 0..5 during intro
				const orderIdx = cardOrder.indexOf(i);
				if (!reducedMotion && orderIdx !== -1 && p < 0.02) {
					const startT = cardTimes[orderIdx] ?? 0;
					if (t < startT) {
						y = H + cw * 1.2;
						rot += 8;
						op = 0;
					} else if (t < startT + 0.7) {
						const rt = eBackOut((t - startT) / 0.7, 1.15);
						y = lerp(H + cw * 1.2, y, rt);
						rot = lerp(rot + 8, rot, rt);
						op = clamp((t - startT) / 0.25, 0, op);
					}
				}

				const el = cardEls[i];
				if (el) {
					el.style.opacity = `${clamp(op, 0, 1)}`;
					el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg) scale(${sc})`;
				}
			}

			// Gated sky panel (p in 0.62..0.74)
			const skyTarget = reducedMotion
				? 1
				: p >= 0.62 && allSettled
					? eInOut(clamp((p - 0.62) / 0.12, 0, 1))
					: 0;
			if (reducedMotion) {
				skyDisp = 1;
			} else if (p < 0.62) {
				skyDisp += (0 - skyDisp) * (1 - (1 - 0.14) ** (dt / 16.67));
			} else {
				const k = 1 - (1 - 0.09) ** (dt / 16.67);
				skyDisp += (skyTarget - skyDisp) * k;
			}

			if (skyDisp < 0.005) {
				skyPanelEl.style.visibility = "hidden";
				skyPanelEl.style.opacity = "0";
				skyRevealedAt = null;
				skyWords.forEach((w) => {
					w.style.opacity = "0";
					w.style.transform = "translate3d(0, 0.3em, 0)";
					w.style.filter = "blur(6px)";
				});
				if (skyVideoEl && videoPlaying) {
					skyVideoEl.pause();
					videoPlaying = false;
				}
			} else {
				skyPanelEl.style.visibility = "visible";
				skyPanelEl.style.opacity = `${clamp(skyDisp * 4, 0, 1)}`;

				// Window clip inset -> full bleed
				const wFrac = mob ? 0.42 : 0.17;
				const hFrac = mob ? 0.16 : 0.2;
				const centerOffsetY = mob ? -0.06 : -0.12;
				const top0 = (0.5 + centerOffsetY - hFrac / 2) * 100;
				const bot0 = 100 - (0.5 + centerOffsetY + hFrac / 2) * 100;
				const side0 = ((1 - wFrac) / 2) * 100;

				const tInset = lerp(top0, 0, skyDisp);
				const bInset = lerp(bot0, 0, skyDisp);
				const sInset = lerp(side0, 0, skyDisp);
				const rad = lerp(14, 0, skyDisp);

				skyPanelEl.style.clipPath = `inset(${tInset.toFixed(2)}% ${sInset.toFixed(2)}% ${bInset.toFixed(2)}% ${sInset.toFixed(2)}% round ${rad.toFixed(2)}px)`;

				const plateScale = lerp(1.18, 1, skyDisp);
				skyPlateEl.style.transform = `scale(${plateScale})`;
				if (skyVideoEl) {
					skyVideoEl.style.transform = `scale(${plateScale})`;
					if (!reducedMotion && !videoPlaying) {
						skyVideoEl.playbackRate = 0.6;
						skyVideoEl.play().catch(() => {});
						videoPlaying = true;
					}
					if (videoPlaying && !videoFadedIn && !skyVideoEl.paused) {
						videoFadedIn = true;
						skyVideoEl.style.opacity = "0.78";
					}
				}

				// Sky words reveal when panel is full
				if (reducedMotion) {
					skyWords.forEach((w) => {
						w.style.opacity = "1";
						w.style.transform = "none";
						w.style.filter = "none";
					});
				} else if (skyDisp > 0.96) {
					if (skyRevealedAt === null) skyRevealedAt = now;
					const se = (now - skyRevealedAt) / 1000;
					const delays = [0, 0.12, 0.24, 0.45, 0.57, 0.69, 0.81];
					skyWords.forEach((w, idx) => {
						const wt = eOutCubic((se - (delays[idx] ?? 0)) / 0.6);
						w.style.opacity = `${wt}`;
						w.style.transform = `translate3d(0, ${(1 - wt) * 0.3}em, 0)`;
						w.style.filter = `blur(${(1 - wt) * 6}px)`;
					});
				} else {
					skyRevealedAt = null;
					skyWords.forEach((w) => {
						w.style.opacity = "0";
					});
				}

				// Camera yaw, bob & lens zoom
				const baseCamSc = lerp(0.5, 1, skyDisp);
				const yawT = clamp((p - 0.74) / 0.14, 0, 1);
				const yaw = reducedMotion ? 0 : lerp(-10, 10, yawT);
				const bob = reducedMotion ? 0 : Math.sin(t * 1.6) * 6 * n * yawT;

				const gate = clamp((skyDisp - 0.9) / 0.1, 0, 1);
				const zoomRaw = clamp((p - 0.88) / 0.09, 0, 1);
				const q = reducedMotion ? 0 : zoomRaw ** 1.6 * gate;
				const zoomSc = 1 + q * q * 28;
				const totalCamSc = baseCamSc * zoomSc;

				cameraEl.style.transform = `translate(-50%, -50%) translate3d(0, ${bob}px, 0) perspective(900px) rotateY(${yaw}deg) scale(${totalCamSc})`;

				const blackOp = reducedMotion ? 0 : clamp((q - 0.45) / 0.4, 0, 1);
				blackoutEl.style.opacity = `${blackOp}`;
			}

			// Manifesto horizontal track & item reveals
			const manRect = manifestoEl.getBoundingClientRect();
			const manTop = manifestoEl.offsetTop;
			const manSpan = Math.max(1, manifestoEl.offsetHeight - H);
			const mp = reducedMotion ? 0 : clamp((sy - manTop) / manSpan, 0, 1);

			if (!reducedMotion) {
				const startX = W * (mob ? 0.08 : 0.06);
				const trackW = trackEl.scrollWidth;
				const endX = -(trackW - W * 0.9);
				const tx = lerp(startX, endX, mp);
				trackEl.style.transform = `translate3d(${tx}px, -50%, 0)`;

				const inZone = manRect.top < H * 1.2 && manRect.bottom > -H * 0.2;
				const triggerX = W * (mob ? 0.92 : 0.86);
				if (inZone) {
					manifestItems.forEach((item) => {
						if (item.dataset.shown === "1") return;
						const r = item.getBoundingClientRect();
						if (r.left <= triggerX) {
							item.dataset.shown = "1";
							item.classList.add("is-in");
						}
					});
				}
			} else {
				manifestItems.forEach((item) => {
					item.classList.add("is-in");
				});
			}

			// Nav dark-mode & active link state
			const darkNav = !reducedMotion
				? p > 0.985 || sy >= manTop - 40 * n
				: sy >= manTop - 40 * n;
			document.body.classList.toggle("dark-nav", darkNav);

			navLinks.forEach((link) => {
				const key = link.dataset.section;
				const active =
					(key === "home" && p < 0.1 && !darkNav) ||
					(key === "process" && p >= 0.1 && p < 0.68 && !darkNav) ||
					(key === "product" && p >= 0.68 && p <= 0.985 && !darkNav) ||
					(key === "manifesto" && darkNav);
				link.classList.toggle("is-current", active);
			});

			rafId = requestAnimationFrame(tick);
		}

		rafId = requestAnimationFrame(tick);

		const jumpAnchors = Array.from(
			rootEl.querySelectorAll<HTMLAnchorElement>("[data-jump]"),
		);
		const onJumpClick = (e: Event) => {
			e.preventDefault();
			const targetEl = e.currentTarget as HTMLAnchorElement;
			const target = targetEl.dataset.jump;
			let y = 0;
			if (target === "process") {
				y = storyEl.offsetTop + 0.2 * (storyEl.offsetHeight - H);
			} else if (target === "product") {
				y = storyEl.offsetTop + 0.74 * (storyEl.offsetHeight - H);
			} else if (target === "manifesto") {
				y = manifestoEl.offsetTop;
			}
			ty = y;
			lastWheelTime = performance.now();
			window.scrollTo({ top: y, behavior: "auto" });
		};
		for (const el of jumpAnchors) {
			el.addEventListener("click", onJumpClick);
		}

		const onResize = () => updateLayout();
		const onRmChange = (e: MediaQueryListEvent) => {
			reducedMotion = e.matches;
			updateLayout();
			document.fonts?.ready.then(() => {
				if (!disposed) measureChars();
			});
		};
		window.addEventListener("resize", onResize);
		rmQuery.addEventListener("change", onRmChange);

		return () => {
			disposed = true;
			cancelAnimationFrame(rafId);
			for (const el of jumpAnchors) {
				el.removeEventListener("click", onJumpClick);
			}
			window.removeEventListener("resize", onResize);
			window.removeEventListener("wheel", onWheel);
			rmQuery.removeEventListener("change", onRmChange);
			document.body.classList.remove("dark-nav");
		};
	}, []);

	return (
		<div ref={rootRef} className="captur-story-root">
			<style>{`
				@font-face {
					font-family: "Inter";
					font-style: normal;
					font-weight: 100 900;
					font-display: swap;
					src: url("https://fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2") format("woff2");
				}

				:root {
					--u: 1px;
					--n: 1px;
					--hfs: 106px;
					--ic: 65.7px;
					--pfs: 48px;
					--sfs: 60px;
					--mfs: 72px;
					--camw: 274px;
					--cw: 218;
					--cwu: 218px;
					--bg: #F1ECEA;
					--ink: #1F2430;
					--muted: #938B90;
					--dark: #12141B;
					--sky1: #C0C9D9;
					--sky2: #EFCEBE;
					--peach: #DDAD95;
					--lavender: #B0AEC6;
					--harbour: #7DA3BB;
					--sand: #EBC9AE;
					--ice: #BAD9E6;
					--sub-grey: #5B5A62;
					--sky-grey: #8D8893;
					--man-grey: #6E7180;
					--cta-hover: #2E3546;
				}

				.captur-story-root {
					font-family: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
					font-weight: 500;
					background: var(--bg);
					color: var(--ink);
					min-height: 100vh;
				}

				:where(.captur-story-root) h1,
				:where(.captur-story-root) h2,
				:where(.captur-story-root) p,
				:where(.captur-story-root) a,
				:where(.captur-story-root) span,
				:where(.captur-story-root) button {
					font-size: inherit;
					line-height: inherit;
					letter-spacing: inherit;
					font-weight: inherit;
					transition: none;
				}

				.captur-nav {
					position: fixed;
					top: 0;
					left: 0;
					right: 0;
					z-index: 50;
					height: calc(86 * var(--n));
					padding: 0 calc(40 * var(--n));
					display: flex;
					align-items: center;
					justify-content: space-between;
					pointer-events: none;
				}

				.captur-nav > * {
					pointer-events: auto;
				}

				.nav-logo {
					width: calc(46 * var(--n));
					height: calc(46 * var(--n));
					display: inline-flex;
					align-items: center;
					justify-content: center;
					background: transparent;
					border: 0;
					padding: 0;
					cursor: pointer;
					color: var(--ink);
					opacity: 0;
					transition: color 0.3s ease;
				}

				.nav-links {
					display: flex;
					align-items: center;
					gap: calc(28 * var(--n));
				}

				.nav-link {
					font-size: calc(15 * var(--n));
					font-weight: 400;
					letter-spacing: -0.005em;
					color: var(--muted);
					background: transparent;
					border: 0;
					padding: 0;
					text-decoration: none;
					cursor: pointer;
					transition: color 0.25s ease;
					opacity: 0;
				}

				.nav-link:hover,
				.nav-link.is-current {
					color: var(--ink);
				}

				.nav-cta {
					height: calc(42 * var(--n));
					padding: 0 calc(16 * var(--n)) 0 calc(20 * var(--n));
					border-radius: calc(12 * var(--n));
					background: var(--ink);
					color: var(--bg);
					font-size: calc(15 * var(--n));
					font-weight: 500;
					display: inline-flex;
					align-items: center;
					gap: calc(8 * var(--n));
					text-decoration: none;
					clip-path: inset(0 0 0 100% round calc(12 * var(--n)));
					transition: background-color 0.25s ease, color 0.25s ease;
				}

				.nav-cta:hover {
					background: var(--cta-hover);
				}

				.nav-cta svg {
					width: calc(16 * var(--n));
					height: calc(16 * var(--n));
					flex-shrink: 0;
				}

				body.dark-nav .nav-logo {
					color: #FFFFFF;
				}

				body.dark-nav .nav-link {
					color: #8C8F9A;
				}

				body.dark-nav .nav-link:hover,
				body.dark-nav .nav-link.is-current {
					color: #FFFFFF;
				}

				body.dark-nav .nav-cta {
					background: #FFFFFF;
					color: var(--ink);
				}

				body.dark-nav .nav-cta:hover {
					background: #E5E0DD;
				}

				@media (max-width: 819px) {
					.nav-links {
						display: none;
					}
					.captur-nav {
						padding: 0 16px;
					}
				}

				.story-section {
					position: relative;
					height: 1600vh;
					background: var(--bg);
				}

				.story-hero {
					position: absolute;
					top: 0;
					left: 0;
					width: 100%;
					height: 100vh;
					height: 100svh;
					z-index: 9;
					pointer-events: none;
				}

				.h-hold {
					position: relative;
					top: 41%;
					left: 50%;
					height: 0;
					width: 0;
					font-size: var(--hfs);
					font-weight: 560;
					letter-spacing: -0.035em;
					line-height: 1.08;
					color: var(--ink);
					will-change: opacity;
				}

				.h-word {
					position: absolute;
					top: 0;
					left: 0;
					display: inline-block;
					white-space: nowrap;
					padding: 0.18em 0.02em;
					margin: -0.18em 0;
					overflow: hidden;
					opacity: 0;
					will-change: width, left, opacity;
				}

				.h-ch {
					display: inline;
					white-space: pre;
					line-height: 1.08;
					letter-spacing: inherit;
				}

				.px-ic {
					position: absolute;
					top: 0;
					left: 0;
					width: var(--ic);
					height: var(--ic);
					opacity: 0;
					transform-origin: center center;
					will-change: transform, opacity, filter;
				}

				.px-ic svg {
					display: block;
					width: 100%;
					height: 100%;
				}

				.fly-plane {
					position: fixed;
					top: 0;
					left: 0;
					width: calc(62 * var(--u));
					height: calc(62 * var(--u));
					z-index: 12;
					pointer-events: none;
					opacity: 0;
					will-change: transform, opacity;
				}

				.story-stage {
					position: sticky;
					top: 0;
					height: 100vh;
					height: 100svh;
					width: 100%;
					overflow: hidden;
					background: var(--bg);
				}

				.proc-block {
					position: absolute;
					top: 20%;
					left: 0;
					right: 0;
					z-index: 4;
					padding: 0 16px;
					text-align: center;
					opacity: 0;
					pointer-events: none;
				}

				@media (max-width: 819px) and (max-aspect-ratio: 11/10) {
					.proc-block {
						top: 17%;
					}
				}

				.proc-title {
					font-size: var(--pfs);
					font-weight: 500;
					line-height: 1.12;
					letter-spacing: -0.03em;
					color: var(--ink);
					margin: 0;
				}

				.proc-title .m {
					color: var(--muted);
				}

				.p-word {
					display: inline-block;
					margin-right: 0.23em;
					opacity: 0;
					transform: translate3d(0, 0.35em, 0);
					filter: blur(6px);
					will-change: transform, opacity, filter;
				}

				.p-word:last-child {
					margin-right: 0;
				}

				.p-chip {
					display: inline-block;
					width: 1.05em;
					height: 0.92em;
					border-radius: 0.16em;
					vertical-align: -0.12em;
					margin: 0 0.14em;
					box-shadow: 0 0.06em 0.18em rgba(31, 36, 48, 0.18);
				}

				.p-sub {
					margin: calc(var(--pfs) * 0.42) auto 0;
					font-size: calc(var(--pfs) * 0.27);
					font-weight: 400;
					color: var(--sub-grey);
					opacity: 0;
					transform: translate3d(0, 8px, 0);
				}

				.p-cta {
					margin-top: calc(var(--pfs) * 0.38);
					height: calc(var(--pfs) * 0.64);
					padding: 0 calc(var(--pfs) * 0.28) 0 calc(var(--pfs) * 0.32);
					border-radius: calc(var(--pfs) * 0.2);
					background: var(--ink);
					color: var(--bg);
					font-size: calc(var(--pfs) * 0.25);
					font-weight: 500;
					display: inline-flex;
					align-items: center;
					gap: 0.35em;
					text-decoration: none;
					opacity: 0;
					transform: translate3d(0, 8px, 0);
					transition: background-color 0.25s ease;
				}

				.p-cta:hover {
					background: var(--cta-hover);
				}

				.p-cta svg {
					width: 1em;
					height: 1em;
				}

				.cards-layer {
					position: absolute;
					inset: 0;
					z-index: 2;
					pointer-events: none;
				}

				.story-card {
					position: absolute;
					top: 0;
					left: 0;
					width: var(--cwu);
					height: calc(var(--cwu) * 1.32);
					margin-left: calc(var(--cwu) * -0.5);
					margin-top: calc(var(--cwu) * -0.66);
					border-radius: calc(var(--cwu) * 0.075);
					background-color: #E5DFDC;
					box-shadow:
						0 calc(var(--cwu) * 0.03) calc(var(--cwu) * 0.09) rgba(31, 36, 48, 0.16),
						inset 0 0 0 1px rgba(255, 255, 255, 0.35);
					will-change: transform, opacity;
					opacity: 0;
				}

				.sky-panel {
					position: absolute;
					inset: 0;
					z-index: 6;
					overflow: hidden;
					visibility: hidden;
					opacity: 0;
					pointer-events: none;
					background: linear-gradient(180deg, var(--sky1) 0%, var(--sky2) 100%);
					will-change: clip-path, opacity;
				}

				.sky-plate {
					position: absolute;
					inset: -4%;
					background-size: cover;
					background-position: center;
					will-change: transform;
				}

				.sky-video {
					position: absolute;
					top: -4%;
					left: -4%;
					width: 108%;
					height: 108%;
					object-fit: cover;
					opacity: 0;
					transition: opacity 1.2s ease;
					will-change: transform, opacity;
				}

				.sky-cam {
					position: absolute;
					left: 50%;
					top: 51%;
					width: var(--camw);
					aspect-ratio: 1.094;
					transform-origin: 54% 31%;
					filter: drop-shadow(0 calc(var(--camw) * 0.12) calc(var(--camw) * 0.08) rgba(60, 52, 70, 0.22));
					will-change: transform;
				}

				.sky-tl {
					position: absolute;
					left: calc(40 * var(--n));
					top: calc(104 * var(--n));
					font-size: var(--sfs);
					font-weight: 500;
					line-height: 1.08;
					letter-spacing: -0.03em;
					color: var(--ink);
				}

				.sky-br {
					position: absolute;
					right: calc(40 * var(--n));
					bottom: calc(46 * var(--n));
					font-size: var(--sfs);
					font-weight: 500;
					line-height: 1.08;
					letter-spacing: -0.03em;
					color: var(--ink);
					text-align: right;
				}

				@media (max-width: 819px) and (max-aspect-ratio: 11/10) {
					.sky-tl {
						left: 16px;
						top: 84px;
					}
					.sky-br {
						right: 16px;
						bottom: 28px;
					}
				}

				.sky-tl .s,
				.sky-br .s {
					color: var(--sky-grey);
				}

				.s-word {
					display: inline-block;
					margin-right: 0.23em;
					opacity: 0;
					transform: translate3d(0, 0.3em, 0);
					filter: blur(6px);
					will-change: transform, opacity, filter;
				}

				.s-word:last-child {
					margin-right: 0;
				}

				.blackout {
					position: absolute;
					inset: 0;
					z-index: 8;
					background: var(--dark);
					opacity: 0;
					pointer-events: none;
					will-change: opacity;
				}

				.manifesto-section {
					position: relative;
					height: 950vh;
					background: var(--dark);
					color: #FFFFFF;
				}

				.man-stage {
					position: sticky;
					top: 0;
					height: 100vh;
					height: 100svh;
					width: 100%;
					overflow: hidden;
				}

				.man-track {
					position: absolute;
					left: 0;
					top: 50%;
					display: flex;
					flex-direction: row;
					align-items: center;
					gap: calc(var(--mfs) * 0.32);
					white-space: nowrap;
					font-size: var(--mfs);
					font-weight: 500;
					letter-spacing: -0.03em;
					color: #FFFFFF;
					will-change: transform;
				}

				.m-intro {
					position: relative;
					font-size: 0.72em;
					line-height: 1.1;
					display: inline-flex;
					flex-direction: column;
					gap: 0.26em;
					margin-right: 0.15em;
				}

				.m-row {
					display: flex;
					align-items: center;
					gap: 0.28em;
				}

				.m-g {
					color: var(--man-grey);
				}

				.m-ch {
					display: inline-block;
					white-space: pre;
					opacity: 0;
					transform: translate3d(0, 0.55em, 0) rotate(14deg);
					transform-origin: bottom left;
					transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease;
					will-change: transform, opacity;
				}

				.m-word.is-in .m-ch {
					opacity: 1;
					transform: translate3d(0, 0, 0) rotate(0deg);
				}

				.m-sm-tag {
					position: absolute;
					font-size: calc(var(--mfs) * 0.24);
					line-height: 1;
					padding: 0.3em 0.6em;
					border-radius: 0.16em;
					color: var(--ink);
					box-shadow: 0 0.12em 0.3em rgba(0, 0, 0, 0.35);
					font-weight: 500;
					opacity: 0;
					transform: scale(0) rotate(-14deg);
					transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 120ms, opacity 0.25s ease 120ms;
				}

				.m-big-tag {
					position: relative;
					display: inline-block;
					font-size: calc(var(--mfs) * 0.42);
					line-height: 1;
					padding: 0.28em 0.62em 0.3em;
					border-radius: 0.16em;
					color: var(--ink);
					box-shadow: 0 0.12em 0.3em rgba(0, 0, 0, 0.35);
					font-weight: 500;
					opacity: 0;
					transform: scale(0) rotate(-14deg);
					transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 120ms, opacity 0.25s ease 120ms;
				}

				.m-tag-dot {
					position: absolute;
					top: 0.2em;
					right: 0.22em;
					width: 0.22em;
					height: 0.22em;
					border-radius: 999px;
					background: var(--ink);
				}

				.m-stack {
					display: inline-flex;
					flex-direction: column;
					align-items: center;
					gap: 0.1em;
					position: relative;
				}

				.m-stack .m-sm-tag {
					position: relative;
				}

				.m-obj {
					display: inline-block;
					flex-shrink: 0;
					opacity: 0;
					transform: scale(0) rotate(-14deg);
					transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 120ms, opacity 0.25s ease 120ms;
				}

				.m-sparkle {
					display: inline-flex;
					width: 0.34em;
					height: 0.34em;
					flex-shrink: 0;
					opacity: 0;
					transform: scale(0) rotate(-14deg);
					transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 120ms, opacity 0.25s ease 120ms;
				}

				.m-sparkle svg {
					width: 100%;
					height: 100%;
					display: block;
				}

				.m-item.is-in[data-rev="pop"] {
					opacity: 1;
				}

				.m-sm-tag.is-in {
					opacity: 1;
				}

				.m-sm-tag.is-in.r-n6 { transform: scale(1) rotate(-6deg); }
				.m-sm-tag.is-in.r-n4 { transform: scale(1) rotate(-4deg); }
				.m-sm-tag.is-in.r-p4 { transform: scale(1) rotate(4deg); }
				.m-sm-tag.is-in.r-p6 { transform: scale(1) rotate(6deg); }

				.m-big-tag.is-in.r-n8 { transform: scale(1) rotate(-8deg); }
				.m-big-tag.is-in.r-p3 { transform: scale(1) rotate(3deg); }
				.m-big-tag.is-in.r-n10 { transform: scale(1) rotate(-10deg); }

				.m-obj.is-in.r-n12 { transform: scale(1) rotate(-12deg); }
				.m-obj.is-in.r-0 { transform: scale(1) rotate(0deg); }
				.m-obj.is-in.r-p10 { transform: scale(1) rotate(10deg); }
				.m-obj.is-in.r-n8 { transform: scale(1) rotate(-8deg); }
				.m-sparkle.is-in { transform: scale(1) rotate(0deg); }

				.man-spacer {
					width: 30vw;
					height: 1px;
					flex-shrink: 0;
				}

				@media (prefers-reduced-motion: reduce) {
					.story-section,
					.manifesto-section {
						height: auto;
					}
					.story-stage,
					.man-stage {
						position: relative;
						height: auto;
						min-height: 100vh;
						padding: 120px 0 80px;
					}
					.man-track {
						position: relative;
						top: auto;
						transform: none !important;
						flex-wrap: wrap;
						white-space: normal;
						padding: 40px 24px;
					}
					.sky-panel {
						position: relative;
						min-height: 75vh;
					}
				}
			`}</style>

			{/* 1. Fixed Nav */}
			<nav
				className="captur-nav"
				aria-label="Primary navigation"
				suppressHydrationWarning
			>
				<a
					ref={navLogoRef}
					href={`#${storyId}`}
					aria-label="Captur home"
					className="nav-logo"
					data-jump="top"
					suppressHydrationWarning
				>
					<span className="sr-only">Captur</span>
					<svg
						viewBox="0 0 48 48"
						width="100%"
						height="100%"
						aria-hidden="true"
					>
						<path
							fillRule="evenodd"
							clipRule="evenodd"
							fill="currentColor"
							d="M11 11h17a7 7 0 0 1 7 7v12a7 7 0 0 1-7 7H11a7 7 0 0 1-7-7V18a7 7 0 0 1 7-7zm3.5 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm22.5 5.2l7-4.5c1.1-.7 2.5.1 2.5 1.4v11.8c0 1.3-1.4 2.1-2.5 1.4l-7-4.5v-5.6z"
						/>
					</svg>
				</a>

				<div className="nav-links" suppressHydrationWarning>
					<a
						href={`#${storyId}`}
						className="nav-link is-current"
						data-section="home"
						data-jump="top"
						suppressHydrationWarning
					>
						Home
					</a>
					<a
						href={`#${storyId}`}
						className="nav-link"
						data-section="process"
						data-jump="process"
						suppressHydrationWarning
					>
						Workflow
					</a>
					<a
						href={`#${storyId}`}
						className="nav-link"
						data-section="process"
						data-jump="process"
						suppressHydrationWarning
					>
						Showcase
					</a>
					<a
						href={`#${storyId}`}
						className="nav-link"
						data-section="product"
						data-jump="product"
						suppressHydrationWarning
					>
						Features
					</a>
					<a
						href={`#${storyId}`}
						className="nav-link"
						data-section="product"
						data-jump="product"
						suppressHydrationWarning
					>
						Editor
					</a>
					<a
						href={`#${manifestoId}`}
						className="nav-link"
						data-section="manifesto"
						data-jump="manifesto"
						suppressHydrationWarning
					>
						Contact
					</a>
				</div>

				<a
					ref={navCtaRef}
					href="/api/download-dmg"
					download="Captur_0.7.0_aarch64.dmg"
					className="nav-cta"
					suppressHydrationWarning
				>
					<span>Download for Mac</span>
					<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
						<path
							d="M3 8h10M9 4l4 4-4 4"
							stroke="currentColor"
							strokeWidth="1.6"
							strokeLinecap="round"
							strokeLinejoin="round"
						/>
					</svg>
				</a>
			</nav>

			{/* 2. Scroll Story (1600vh) */}
			<section id={storyId} className="story-section" ref={storyRef}>
				{/* Scroll-away Hero */}
				<header className="story-hero" ref={heroRef}>
					<h1 ref={headHoldRef} className="h-hold" aria-label={HERO_TEXT}>
						<span ref={heroWordRef} className="h-word">
							{HERO_CHAR_ENTRIES.map((item) => (
								<span key={item.key} className="h-ch" data-sp={item.sp}>
									{item.ch}
								</span>
							))}
						</span>
						{PIXEL_ICONS.map((icon) => (
							<span className="px-ic" key={icon.id} aria-hidden="true">
								<svg
									viewBox="0 0 9 9"
									shapeRendering="crispEdges"
									aria-hidden="true"
								>
									{icon.rects.map((rect) => (
										<rect
											key={rect.key}
											x={rect.x}
											y={rect.y}
											width="1.02"
											height="1.02"
											fill={rect.fill}
										/>
									))}
								</svg>
							</span>
						))}
					</h1>
				</header>

				{/* Paper plane flight element */}
				<div
					ref={planeRef}
					className="fly-plane"
					aria-hidden="true"
					style={spriteCss(pxUrl(FILES.stickers, 1200), CROPS.plane)}
				/>

				{/* Sticky Stage */}
				<div className="story-stage">
					{/* Process Headline Block (z 4) */}
					<div className="proc-block" ref={processRef}>
						<h2 className="proc-title">
							<span className="p-word m">From</span>
							<span className="p-word">screen</span>
							<span
								className="p-word p-chip"
								style={{
									backgroundImage: `url("${pxUrl(FILES.gridC, 300)}")`,
									backgroundSize: "200% 200%",
									backgroundPosition: "100% 0%",
								}}
								aria-hidden="true"
							/>
							<span className="p-word m">to</span>
							<span className="p-word">trimmed</span>
							<br />
							<span className="p-word">built</span>
							<span className="p-word m">for</span>
							<span className="p-word">clean</span>
							<span className="p-word">playback</span>
						</h2>
						<p className="p-sub">
							Turning raw recordings into trimmed local videos.
						</p>
						<a
							href="/api/download-dmg"
							download="Captur_0.7.0_aarch64.dmg"
							className="p-cta"
						>
							<span>Download for Mac</span>
							<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
								<path
									d="M3 8h10M9 4l4 4-4 4"
									stroke="currentColor"
									strokeWidth="1.6"
									strokeLinecap="round"
									strokeLinejoin="round"
								/>
							</svg>
						</a>
					</div>

					{/* 12 Cards Layer (z 2) */}
					<div className="cards-layer" ref={cardsLayerRef} aria-hidden="true">
						{CARD_DEFS.map((c) => (
							<div
								key={c.id}
								className="story-card"
								style={{
									backgroundImage: `url("${pxUrl(c.file, 900)}")`,
									backgroundSize: "200% 200%",
									backgroundPosition: `${c.col * 100}% ${c.row * 100}%`,
								}}
							/>
						))}
					</div>

					{/* Sky Panel (z 6) */}
					<div className="sky-panel" ref={skyPanelRef}>
						<div
							className="sky-plate"
							ref={skyPlateRef}
							style={{
								backgroundImage: `url("${pxUrl(FILES.skyPlate, 2400)}")`,
							}}
						/>
						<video
							ref={skyVideoRef}
							className="sky-video"
							src={FILES.skyVideo}
							muted
							loop
							playsInline
							preload="metadata"
						/>
						<div
							className="sky-cam"
							ref={cameraRef}
							style={spriteCss(pxUrl(FILES.camera, 1400), CROPS.camera)}
							aria-hidden="true"
						/>
						<div className="sky-tl">
							<span className="s-word s">Not</span>
							<span className="s-word s">just</span>
							<span className="s-word">capture</span>
						</div>
						<div className="sky-br">
							<span className="s-word">Clean</span>
							<span className="s-word s">clips</span>
							<span className="s-word s">that</span>
							<span className="s-word">ship</span>
						</div>
					</div>

					{/* Blackout Layer (z 8) */}
					<div className="blackout" ref={blackoutRef} />
				</div>
			</section>

			{/* 3. Dark Manifesto Section (950vh) */}
			<section
				id={manifestoId}
				className="manifesto-section"
				ref={manifestoRef}
			>
				<div className="man-stage">
					<div className="man-track" ref={trackRef}>
						{/* 1. Intro block */}
						<div className="m-intro">
							<span
								className="m-item m-sm-tag r-n6"
								data-rev="pop"
								style={{
									background: "#EFCEBE",
									top: "-0.95em",
									left: 0,
								}}
							>
								capture studio
							</span>
							<span
								className="m-item m-sm-tag r-n4"
								data-rev="pop"
								style={{
									background: "#EBC9AE",
									top: "-1.1em",
									left: "3.4em",
								}}
							>
								record &amp; trim local
							</span>
							<span
								className="m-item m-sm-tag r-p4"
								data-rev="pop"
								style={{
									background: "#BAD9E6",
									bottom: "-1em",
									left: "0.6em",
								}}
							>
								mac &amp; web ready
							</span>

							<div className="m-row">
								<ManifestCharText text="Capturing" grey />
								<ManifestCharText text="screen" />
							</div>
							<div className="m-row">
								<ManifestCharText text="that" />
								<ManifestCharText text="trims" />
								<ManifestCharText text="cleanly." grey />
							</div>
						</div>

						{/* 2. Conch shell */}
						<span
							className="m-item m-obj r-n12"
							data-rev="pop"
							style={{
								width: "1.25em",
								height: "1.25em",
								...spriteCss(pxUrl(FILES.stickers, 700), CROPS.conch),
							}}
							aria-hidden="true"
						/>

						{/* 3. Crafting */}
						<ManifestCharText text="Crafting" grey />

						{/* 4. Vertical stack */}
						<div className="m-stack">
							<span
								className="m-item m-big-tag r-n8"
								data-rev="pop"
								style={{ background: "#DDAD95" }}
							>
								instant
								<span className="m-tag-dot" />
							</span>
							<span
								className="m-item m-sm-tag r-p6"
								data-rev="pop"
								style={{ background: "#B0AEC6" }}
							>
								and effortless
							</span>
						</div>

						{/* 5. recording workflows. */}
						<ManifestCharText text="recording" grey />
						<ManifestCharText text="workflows." />

						{/* 6. Sparkle + Pearl */}
						<SparkleIcon />
						<span
							className="m-item m-obj r-0"
							data-rev="pop"
							style={{
								width: "0.8em",
								height: "0.8em",
								...spriteCss(pxUrl(FILES.stickers, 700), CROPS.pearl),
							}}
							aria-hidden="true"
						/>

						{/* 7. Every frame – in a */}
						<ManifestCharText text="Every" />
						<ManifestCharText text="frame" />
						<ManifestCharText text="–" grey />
						<ManifestCharText text="in" grey />
						<ManifestCharText text="a" grey />

						{/* 8. minimal + conch + pearl + sparkle + local */}
						<span
							className="m-item m-big-tag r-n8"
							data-rev="pop"
							style={{ background: "#EFCEBE" }}
						>
							minimal
						</span>
						<span
							className="m-item m-obj r-p10"
							data-rev="pop"
							style={{
								width: "1.05em",
								height: "1.05em",
								...spriteCss(pxUrl(FILES.stickers, 700), CROPS.conch),
							}}
							aria-hidden="true"
						/>
						<span
							className="m-item m-obj r-0"
							data-rev="pop"
							style={{
								width: "0.5em",
								height: "0.5em",
								...spriteCss(pxUrl(FILES.stickers, 700), CROPS.pearl),
							}}
							aria-hidden="true"
						/>
						<SparkleIcon />
						<span
							className="m-item m-big-tag r-p3"
							data-rev="pop"
							style={{ background: "#B0AEC6" }}
						>
							local
						</span>

						{/* 9. and a trim + capsule */}
						<ManifestCharText text="and" grey />
						<ManifestCharText text="a" grey />
						<span
							className="m-item m-big-tag r-n10"
							data-rev="pop"
							style={{ background: "#BAD9E6" }}
						>
							trim
						</span>
						<span
							className="m-item m-obj r-n8"
							data-rev="pop"
							style={{
								width: "1.05em",
								height: "0.48em",
								...spriteCss(pxUrl(FILES.stickers, 700), CROPS.capsule),
							}}
							aria-hidden="true"
						/>

						{/* 10. Closing line + spacer */}
						<ManifestCharText text="studio" />
						<ManifestCharText text="built" />
						<ManifestCharText text="to" />
						<ManifestCharText text="record," />
						<ManifestCharText text="trim," />
						<ManifestCharText text="and" grey />
						<ManifestCharText text="export" />
						<ManifestCharText text="your" grey />
						<ManifestCharText text="videos" grey />
						<ManifestCharText text="with" grey />
						<ManifestCharText text="speed," />
						<ManifestCharText text="clarity," />
						<ManifestCharText text="and" grey />
						<ManifestCharText text="control." />
						<div className="man-spacer" />
					</div>
				</div>
			</section>
		</div>
	);
}
