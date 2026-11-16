// The word games' bit on the table, Tutti Frutti's and Hidden Word's: letter tiles, laid flat.
import * as THREE from 'three';
import { canvasTexture } from '../kit/canvasTexture';
import type { Materials } from '../kit/materials';
import { INK } from '../kit/palette';
import { add, box } from '../kit/shapes';

/** The letters on the plain table's tiles, each as a path centred on its tile. */
export const GLYPHS = {
	A: 'M -11 13 L 0 -13 L 11 13 M -6 4 L 6 4',
	N: 'M -10 13 L -10 -7 L 10 13 L 10 -7 M -10 -16 C -6 -20 -3 -20 0 -17 C 3 -14 6 -14 10 -18',
} as const;

/** How thick a tile is, in metres, and how wide and deep. */
export const TILE = { thick: 0.08, wide: 0.35, deep: 0.38 } as const;

/**
 * A letter tile lying face up on its back, its letter, a path as GLYPHS draws them, reading from the
 * plaza's front.
 */
export function buildTile(materials: Materials, glyph: string): THREE.Group {
	const drawing = canvasTexture(256, 256, (g, w, h) => {
		g.fillStyle = '#FFF1D6';
		g.fillRect(0, 0, w, h);
		g.translate(w / 2, h / 2 + 6);
		g.scale(5.6, 5.6);
		g.strokeStyle = INK;
		g.lineWidth = 7;
		g.lineCap = 'round';
		g.lineJoin = 'round';
		g.stroke(new Path2D(glyph));
	});
	const g = new THREE.Group();
	const side = materials.toon('#E2C9A0');
	const face = materials.toonWith('#ffffff', { map: drawing });
	add(
		box(TILE.wide, TILE.thick, TILE.deep),
		[side, side, face, side, side, side],
		0,
		TILE.thick / 2,
		0,
		g,
	);
	return g;
}
