// 21's bit on the table: a hand of cards, the deck, and stacks of chips.
import * as THREE from 'three';
import { canvasTexture, type Draw } from '../kit/canvasTexture';
import type { Materials } from '../kit/materials';
import { INK, P } from '../kit/palette';
import { add, box, cyl } from '../kit/shapes';
import { CHIP } from '../layout';

export type Face = 'hearts' | 'diamonds' | 'spades' | 'back';

/** Each card face's drawing, around the card's middle at 4.2 times its units. */
const FACES: Readonly<Record<Face, Draw>> = {
	hearts: (g) => {
		g.fillStyle = '#F23A4E';
		g.fill(
			new Path2D(
				'M 0 7 C -12 -1 -10 -12 -5 -12 C -2 -12 0 -9 0 -7 C 0 -9 2 -12 5 -12 C 10 -12 12 -1 0 7 Z',
			),
		);
	},
	diamonds: (g) => {
		g.fillStyle = '#F23A4E';
		g.fill(new Path2D('M 0 -10 L 7.5 0 L 0 10 L -7.5 0 Z'));
	},
	spades: (g) => {
		g.fillStyle = INK;
		g.fill(new Path2D('M 0 -11 C -12 -1 -10 8 -3 6 L -5 11 H 5 L 3 6 C 10 8 12 -1 0 -11 Z'));
	},
	back: (g, w, h) => {
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.fillStyle = '#FF5DA2';
		g.fillRect(18, 18, w - 36, h - 36);
		g.strokeStyle = 'rgba(255,255,255,.45)';
		g.lineWidth = 6;
		for (let i = -h; i < w + h; i += 30) {
			g.beginPath();
			g.moveTo(i, 18);
			g.lineTo(i + h, h);
			g.stroke();
		}
	},
};

/**
 * Lays cards face up, or face down, in `parent`, or in `into` where given, each face's material
 * made once: a card 0.2 by 0.28 m at (x, y, z), turned `ry`.
 */
export function cardDealer(materials: Materials, parent: THREE.Object3D) {
	const faces = new Map<Face, THREE.MeshToonMaterial>();
	const white = materials.toon('#ffffff');
	const face = (kind: Face): THREE.MeshToonMaterial => {
		let material = faces.get(kind);
		if (!material) {
			const drawing = canvasTexture(180, 252, (g, w, h) => {
				g.fillStyle = '#FFFFFF';
				g.fillRect(0, 0, w, h);
				g.translate(w / 2, h / 2);
				g.scale(4.2, 4.2);
				FACES[kind](g, w, h);
			});
			material = materials.toonWith('#ffffff', { map: drawing });
			faces.set(kind, material);
		}
		return material;
	};
	return (kind: Face, x: number, y: number, z: number, ry: number, into = parent): void => {
		add(box(0.2, 0.008, 0.28), [white, white, face(kind), white, white, white], x, y, z, into, {
			ry,
		});
	};
}

/** The chips' colors, a stack each, in turn. */
const CHIP_COLORS = [P.red, P.sky, P.yellow, P.lilac, P.mint];

/** A stack of `count` chips standing on what's under it, in the `k`-th stack's color. */
export function buildChips(materials: Materials, count: number, k: number): THREE.Group {
	const g = new THREE.Group();
	const chip = cyl(CHIP.radius, CHIP.radius, CHIP.step - 0.002, 18);
	const color = materials.toon(CHIP_COLORS[k % CHIP_COLORS.length] ?? P.red);
	for (let i = 0; i < count; i++) add(chip, color, 0, CHIP.step * (i + 0.5), 0, g);
	return g;
}
