// The vote games' paddles: Tough Call's two, an A and a B, each in its color, and its signpost;
// and Rate Them's, each with a number.
import { FONT } from '@partydita/ui/theme';
import * as THREE from 'three';
import { canvasTexture } from '../kit/canvasTexture';
import { INK, P } from '../kit/palette';
import { perKit } from '../kit/perKit';
import { add, box, cyl } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

/** Tough Call's two options, as its card draws them: an A in pink and a B in yellow. */
const OPTIONS = [
	{ letter: 'A', color: P.pink },
	{ letter: 'B', color: P.yellow },
] as const;

/** A drawn face: `text` in ink, bold, on `fill`, ringed in `ring`'s color and width where given. */
function face(
	text: string,
	fill: string,
	ring?: { readonly color: string; readonly width: number },
): THREE.CanvasTexture {
	return canvasTexture(128, 128, (g, w, h) => {
		g.fillStyle = fill;
		g.fillRect(0, 0, w, h);
		if (ring) {
			g.strokeStyle = ring.color;
			g.lineWidth = ring.width;
			g.beginPath();
			g.arc(w / 2, h / 2, w / 2 - ring.width / 2 - 2, 0, Math.PI * 2);
			g.stroke();
		}
		g.fillStyle = INK;
		g.font = `700 ${text.length > 1 ? 62 : 76}px ${FONT}`;
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillText(text, w / 2, h / 2 + 5);
	});
}

/** Each option's face, drawn once for every seat's. */
const optionFaces = perKit(({ materials }) =>
	OPTIONS.map(({ letter, color }) =>
		materials.toonWith('#ffffff', { map: face(letter, '#FFFFFF', { color, width: 22 }) }),
	),
);

/**
 * A round paddle of `radius`, its face up, drawn with `top`, its rim `rim`, its handle toward -z,
 * all lying on what's under it.
 */
function paddle(kit: SceneKit, radius: number, top: THREE.Material, rim: string): THREE.Group {
	const { materials } = kit;
	const g = new THREE.Group();
	const side = materials.toon(rim);
	add(cyl(radius, radius, 0.014, 24), [side, top, side], 0, 0.007, 0, g);
	add(box(0.026, 0.014, radius * 1.3), materials.toon(P.wood), 0, 0.007, -radius * 1.55, g);
	return g;
}

/** Tough Call's two paddles, lying side by side before a seat, the A at the left. */
export function buildOptionPaddles(kit: SceneKit): THREE.Group {
	const g = new THREE.Group();
	const faces = optionFaces(kit);
	OPTIONS.forEach(({ color }, i) => {
		const one = paddle(kit, 0.09, faces[i] ?? faces[0] ?? kit.materials.toon(color), color);
		one.position.set(i === 0 ? -0.1 : 0.1, 0, 0.03);
		one.rotation.y = i === 0 ? 0.25 : -0.2;
		g.add(one);
	});
	return g;
}

/** Tough Call's signpost, about 0.5 m high: an A pointing left, and a B pointing right. */
export function buildSignpost(kit: SceneKit): THREE.Group {
	const { materials } = kit;
	const g = new THREE.Group();
	const wood = materials.toon(P.wood);
	add(cyl(0.09, 0.1, 0.03, 14), wood, 0, 0.015, 0, g);
	add(cyl(0.018, 0.022, 0.5, 8), wood, 0, 0.25, 0, g);
	OPTIONS.forEach(({ letter, color }, i) => {
		const side = i === 0 ? -1 : 1;
		const board = new THREE.Group();
		board.position.set(side * 0.13, i === 0 ? 0.42 : 0.29, 0.03);
		board.rotation.z = side * 0.05;
		const paint = materials.toon(color);
		const front = materials.toonWith('#ffffff', { map: face(letter, color) });
		add(
			box(0.2, 0.1, 0.022),
			[paint, paint, paint, paint, front, paint],
			-side * 0.01,
			0,
			0,
			board,
		);
		// The arrow's point, a square turned on its corner, half out of the board's end.
		add(box(0.071, 0.071, 0.022), paint, side * 0.09, 0, 0, board, { rz: Math.PI / 4 });
		g.add(board);
	});
	return g;
}

/** The numbers Rate Them's paddles show at each seat, in turn. */
const NUMBERS = [7, 10, 4, 8, 6, 9, 3, 10, 5, 8, 2, 7] as const;

/** Each number's face, drawn once for every seat's. */
const numberFaces = perKit(({ materials }) => {
	const made = new Map<number, THREE.Material>();
	return (n: number): THREE.Material => {
		let material = made.get(n);
		if (!material) {
			material = materials.toonWith('#ffffff', {
				map: face(String(n), '#FFFFFF', { color: INK, width: 8 }),
			});
			made.set(n, material);
		}
		return material;
	};
});

/** The rims of Rate Them's paddles, in turn. */
const RIMS = [P.mint, P.yellow, P.sky, P.pink, P.orange, P.lilac] as const;

/**
 * Rate Them's paddle with a number, `radius` round, propped up to lean back toward the plaza's
 * front, so that its number reads from there.
 */
export function buildNumberPaddle(
	kit: SceneKit,
	n: number,
	rim: string,
	radius = 0.085,
): THREE.Group {
	const g = new THREE.Group();
	const tilt = new THREE.Group();
	const one = paddle(kit, radius, numberFaces(kit)(n), rim);
	// Its handle toward +z, then up on the handle's end, its face toward +z, leaning back.
	one.rotation.y = Math.PI;
	tilt.add(one);
	tilt.rotation.x = 1.02;
	tilt.position.y = radius * 1.9;
	g.add(tilt);
	return g;
}

/** Each seat's number paddle, a number and a rim of its own. */
export function buildSeatNumber(kit: SceneKit, seat: number): THREE.Group {
	return buildNumberPaddle(
		kit,
		NUMBERS[seat % NUMBERS.length] ?? 7,
		RIMS[seat % RIMS.length] ?? P.mint,
		0.1,
	);
}
