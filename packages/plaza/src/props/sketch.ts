// Garabato en cadena's bit on the table, as its card draws it: a sheet with a doodled sun on it, a
// crayon to draw with, and a cup of crayons.
import * as THREE from 'three';
import { canvasTexture } from '../kit/canvasTexture';
import { BRIGHT, INK, P } from '../kit/palette';
import { perKit } from '../kit/perKit';
import { add, box, cyl } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

/** The paper's white, a little warm. */
const PAPER = '#FFFBF0';

/** The sheet's top, drawn once for every seat's: a sun doodled in the middle, as on the card. */
const sheetTop = perKit(({ materials }) =>
	materials.toonWith('#ffffff', {
		map: canvasTexture(192, 240, (g, w, h) => {
			g.fillStyle = PAPER;
			g.fillRect(0, 0, w, h);
			const x = w / 2;
			const y = h / 2;
			g.strokeStyle = INK;
			g.lineCap = 'round';
			g.lineWidth = 7;
			for (let ray = 0; ray < 8; ray++) {
				const angle = (ray * Math.PI) / 4;
				g.beginPath();
				g.moveTo(x + Math.cos(angle) * 46, y + Math.sin(angle) * 46);
				g.lineTo(x + Math.cos(angle) * 64, y + Math.sin(angle) * 64);
				g.stroke();
			}
			g.fillStyle = P.yellow;
			g.beginPath();
			g.arc(x, y, 34, 0, Math.PI * 2);
			g.fill();
			g.stroke();
		}),
	}),
);

/** A crayon of `color` lying along x, its point toward +x, 0.12 m long. */
export function buildCrayon({ materials }: SceneKit, color: string): THREE.Group {
	const g = new THREE.Group();
	const r = 0.011;
	const along = { rz: -Math.PI / 2 };
	const wax = materials.toon(color);
	add(cyl(r, r, 0.1, 8), wax, 0, r, 0, g, along);
	// Its paper round the middle.
	add(cyl(r * 1.08, r * 1.08, 0.05, 8), materials.toon(PAPER), -0.01, r, 0, g, along);
	add(new THREE.ConeGeometry(r, 0.02, 8), wax, 0.06, r, 0, g, along);
	return g;
}

/** A sheet with the sun on it, and a crayon of its own color beside it, as each player's place. */
export function buildSketch(kit: SceneKit, seat: number): THREE.Group {
	const g = new THREE.Group();
	const paper = kit.materials.toon(PAPER);
	add(box(0.22, 0.004, 0.28), [paper, paper, sheetTop(kit), paper, paper, paper], 0, 0.002, 0, g);
	const crayon = buildCrayon(kit, BRIGHT[seat % BRIGHT.length] ?? P.orange);
	crayon.position.set(0.15, 0, -0.02);
	// Each seat's crayon dropped its own way.
	crayon.rotation.y = 1.2 + ((seat * 0.37) % 0.6);
	g.add(crayon);
	return g;
}

/** A pink cup, 0.12 m high, with four crayons standing in it, their points up. */
export function buildCrayonCup({ materials }: SceneKit): THREE.Group {
	const g = new THREE.Group();
	add(cyl(0.055, 0.048, 0.12, 16), materials.toon(P.pink), 0, 0.06, 0, g);
	const r = 0.011;
	[P.sky, P.yellow, P.mint, P.orange].forEach((color, i) => {
		const angle = (i * Math.PI) / 2 + 0.4;
		const x = Math.cos(angle) * 0.022;
		const z = Math.sin(angle) * 0.022;
		const high = 0.15 + (i % 2) * 0.02;
		const wax = materials.toon(color);
		add(cyl(r, r, high, 8), wax, x, high / 2 + 0.02, z, g);
		add(new THREE.ConeGeometry(r, 0.02, 8), wax, x, high + 0.03, z, g);
	});
	return g;
}
