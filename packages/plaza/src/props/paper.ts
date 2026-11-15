// Tutti Frutti's place at the table: a ruled sheet with its answers scribbled on it, and a pencil.
import * as THREE from 'three';
import { canvasTexture } from '../kit/canvasTexture';
import { INK, P } from '../kit/palette';
import { perKit } from '../kit/perKit';
import { add, box, cyl } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

/** The sheet's top, drawn once for every seat's: ruled, a margin, and a word on most lines. */
const sheetTop = perKit(({ materials }) =>
	materials.toonWith('#ffffff', {
		map: canvasTexture(192, 240, (g, w, h) => {
			g.fillStyle = '#FFFBF0';
			g.fillRect(0, 0, w, h);
			g.strokeStyle = '#A9C8EE';
			g.lineWidth = 3;
			for (let y = 44; y < h - 10; y += 30) {
				g.beginPath();
				g.moveTo(0, y);
				g.lineTo(w, y);
				g.stroke();
			}
			g.strokeStyle = '#F28A9B';
			g.beginPath();
			g.moveTo(34, 0);
			g.lineTo(34, h);
			g.stroke();
			// A scribbled word on most lines, as written in a hurry.
			g.strokeStyle = INK;
			g.lineWidth = 5;
			g.lineCap = 'round';
			[0.82, 0.55, 0.7, 0, 0.62, 0.4].forEach((length, i) => {
				if (length === 0) return;
				const y = 38 + i * 30;
				g.beginPath();
				g.moveTo(46, y);
				for (let x = 46; x < 46 + length * 130; x += 12)
					g.quadraticCurveTo(x + 3, y - 9, x + 6, y - 2);
				g.stroke();
			});
		}),
	}),
);

/** A sheet of paper lying on what's under it, 0.22 by 0.28 m. */
export function buildSheet(kit: SceneKit): THREE.Group {
	const g = new THREE.Group();
	const paper = kit.materials.toon('#FFFBF0');
	add(box(0.22, 0.004, 0.28), [paper, paper, sheetTop(kit), paper, paper, paper], 0, 0.002, 0, g);
	return g;
}

/** A yellow pencil lying along x, its point toward +x. */
export function buildPencil({ materials }: SceneKit): THREE.Group {
	const g = new THREE.Group();
	const r = 0.012;
	const along = { rz: -Math.PI / 2 };
	add(cyl(r, r, 0.15, 6), materials.toon(P.yellow), 0, r, 0, g, along);
	add(cyl(r, r, 0.02, 8), materials.toon('#C9C3D9'), -0.085, r, 0, g, along);
	add(cyl(r, r, 0.022, 8), materials.toon(P.pink), -0.106, r, 0, g, along);
	add(new THREE.ConeGeometry(r, 0.03, 6), materials.toon('#F2C99A'), 0.09, r, 0, g, along);
	add(new THREE.ConeGeometry(0.0045, 0.011, 6), materials.toon(INK), 0.1, r, 0, g, along);
	return g;
}

/** A sheet, and a pencil beside it, as each player's place for Tutti Frutti. */
export function buildPlace(kit: SceneKit, seat: number): THREE.Group {
	const g = buildSheet(kit);
	const pencil = buildPencil(kit);
	pencil.position.set(0.15, 0, -0.02);
	// Each seat's pencil dropped its own way.
	pencil.rotation.y = 1.2 + ((seat * 0.37) % 0.6);
	g.add(pencil);
	return g;
}
