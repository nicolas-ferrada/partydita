// 21's table: an oval card table in green felt, with stacks of chips, a hand and the deck.
import * as THREE from 'three';
import { canvasTexture, type Draw } from '../kit/canvasTexture';
import { noLine } from '../kit/marks';
import type { Materials } from '../kit/materials';
import { INK, P } from '../kit/palette';
import { add, box, cyl, placed } from '../kit/shapes';
import { CHIP, TWENTY_ONE, TWENTY_ONE_CHIPS } from '../layout';
import type { SceneKit } from '../sceneKit';

type Face = 'hearts' | 'diamonds' | 'spades' | 'back';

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

/** Lays cards on the table, each face's material made once. */
function cardDealer(materials: Materials, parent: THREE.Object3D) {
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
	return (kind: Face, x: number, y: number, z: number, ry: number): void => {
		add(box(0.2, 0.008, 0.28), [white, white, face(kind), white, white, white], x, y, z, parent, {
			ry,
		});
	};
}

/** How high the first chip of a stack stands, its middle, in metres: on the felt. */
const CHIPS_FROM = 0.513;

function buildCardTable(materials: Materials): THREE.Group {
	const { toon } = materials;
	const g = new THREE.Group();
	for (const sx of [-1, 1]) add(cyl(0.08, 0.1, 0.38, 12), toon('#6E3820'), sx * 0.55, 0.19, 0, g);
	add(cyl(1.32, 1.32, 0.12, 48), toon('#8B4A2B'), 0, 0.42, 0, g, { s: [1, 1, 0.62] });
	add(cyl(1.12, 1.12, 0.02, 48), toon('#1E9E6A'), 0, 0.485, 0, g, { s: [1, 1, 0.6] });
	add(
		new THREE.TorusGeometry(0.75, 0.014, 4, 40, Math.PI),
		noLine(materials.basic('#7BD9B0')),
		0,
		0.497,
		0,
		g,
		{ rx: -Math.PI / 2, s: [1, 0.6, 1], cast: false },
	);
	const chip = cyl(CHIP.radius, CHIP.radius, CHIP.step - 0.002, 18);
	const colors = [P.red, P.sky, P.yellow, P.lilac, P.mint];
	TWENTY_ONE_CHIPS.forEach(({ at, count }, k) => {
		const color = colors[k % colors.length] ?? P.red;
		for (let i = 0; i < count; i++)
			add(
				chip,
				toon(color),
				at.x - TWENTY_ONE.x,
				CHIPS_FROM + i * CHIP.step,
				at.z - TWENTY_ONE.z,
				g,
			);
	});
	const deal = cardDealer(materials, g);
	deal('hearts', -0.62, 0.5, 0.15, 0.35);
	deal('spades', -0.46, 0.502, 0.2, 0.08);
	deal('diamonds', -0.3, 0.504, 0.18, -0.25);
	for (let i = 0; i < 3; i++) deal('back', 0.62, 0.5 + i * 0.01, -0.28, 0.1);
	return g;
}

export function buildTwentyOne({ materials }: SceneKit, parent: THREE.Object3D): void {
	placed(parent, buildCardTable(materials), TWENTY_ONE.x, TWENTY_ONE.z);
}
