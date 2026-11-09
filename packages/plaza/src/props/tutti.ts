// Tutti Frutti's table: a picnic table with letter tiles, a fruit bowl, a watermelon slice and an
// hourglass beside it.
import * as THREE from 'three';
import { backFaces } from '../kit/backFaces';
import { canvasTexture } from '../kit/canvasTexture';
import { shade, tint } from '../kit/color';
import { noLine } from '../kit/marks';
import type { Materials } from '../kit/materials';
import { INK, P } from '../kit/palette';
import { add, box, cyl, placed, sph } from '../kit/shapes';
import {
	TUTTI,
	TUTTI_A,
	TUTTI_BOWL,
	TUTTI_HOURGLASS,
	TUTTI_MELON,
	TUTTI_N,
	TUTTI_TILE,
} from '../layout';
import type { SceneKit } from '../sceneKit';

/** Each tile's letter, as a path centred on the tile. */
const GLYPHS = {
	A: 'M -11 13 L 0 -13 L 11 13 M -6 4 L 6 4',
	M: 'M -12 13 L -12 -12 L 0 3 L 12 -12 L 12 13',
	N: 'M -10 13 L -10 -7 L 10 13 L 10 -7 M -10 -16 C -6 -20 -3 -20 0 -17 C 3 -14 6 -14 10 -18',
} as const;

function buildTile(materials: Materials, letter: keyof typeof GLYPHS): THREE.Group {
	const drawing = canvasTexture(256, 256, (g, w, h) => {
		g.fillStyle = '#FFF1D6';
		g.fillRect(0, 0, w, h);
		g.translate(w / 2, h / 2 + 6);
		g.scale(5.6, 5.6);
		g.strokeStyle = INK;
		g.lineWidth = 7;
		g.lineCap = 'round';
		g.lineJoin = 'round';
		g.stroke(new Path2D(GLYPHS[letter]));
	});
	const g = new THREE.Group();
	const side = materials.toon('#E2C9A0');
	const front = materials.toonWith('#ffffff', { map: drawing });
	add(
		box(0.5, 0.54, 0.12),
		[side, side, materials.toon('#FFF1D6'), side, front, side],
		0,
		0.27,
		0,
		g,
	);
	return g;
}

function buildPicnic(materials: Materials): THREE.Group {
	const g = new THREE.Group();
	const wood = materials.toon(P.wood);
	const dark = materials.toon(shade(P.wood, 0.2));
	const light = materials.toon(tint(P.wood, 0.1));
	for (const z of [-0.31, 0, 0.31]) add(box(3.4, 0.07, 0.29), wood, 0, 0.46, z, g);
	for (const z of [-0.78, 0.78]) add(box(3.2, 0.06, 0.28), light, 0, 0.27, z, g);
	for (const sx of [-1, 1]) {
		for (const sz of [-1, 1]) {
			add(box(0.07, 0.62, 0.07), dark, sx * 1.3, 0.25, sz * 0.38, g, { rx: sz * 0.62 });
		}
		add(box(0.07, 0.07, 1.8), dark, sx * 1.3, 0.22, 0, g);
	}
	return g;
}

function buildFruitBowl({ materials, retess }: SceneKit): THREE.Group {
	const { toon } = materials;
	const g = new THREE.Group();
	// The bowl's outside on the shared material, and its inside as a one-sided copy of its own.
	const bowl = retess.geometry(
		new THREE.SphereGeometry(0.28, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
	);
	add(bowl, toon(P.sky), 0, 0.28, 0, g);
	add(backFaces(bowl), noLine(materials.plainToon(P.sky)), 0, 0.28, 0, g);
	add(sph(0.11), toon('#FF9F3B'), -0.1, 0.3, 0.02, g);
	add(sph(0.1), toon(P.red), 0.1, 0.31, 0.05, g);
	add(cyl(0.012, 0.012, 0.08, 5), toon('#5C3A21'), 0.1, 0.43, 0.05, g);
	for (const [x, y, z] of [
		[0.02, 0.36, -0.1],
		[0.08, 0.33, -0.13],
		[-0.04, 0.33, -0.14],
		[0.03, 0.3, -0.17],
	] as const) {
		add(sph(0.045, 10, 8), toon('#9B5DE5'), x, y, z, g);
	}
	add(new THREE.TorusGeometry(0.17, 0.045, 8, 18, 1.7), toon('#FFD84A'), -0.02, 0.36, 0.05, g, {
		rx: -1.2,
		rz: 0.6,
	});
	return g;
}

function buildWatermelon(materials: Materials): THREE.Group {
	const g = new THREE.Group();
	const half = (r: number, depth: number): THREE.CylinderGeometry =>
		new THREE.CylinderGeometry(r, r, depth, 24, 1, false, -Math.PI / 2, Math.PI);
	add(half(0.22, 0.08), materials.toon('#2DBE6C'), 0, 0.22, 0, g, { rx: Math.PI / 2 });
	add(half(0.185, 0.085), materials.toon('#FF5D73'), 0, 0.222, 0, g, { rx: Math.PI / 2 });
	for (const [x, y] of [
		[-0.08, 0.15],
		[0, 0.11],
		[0.08, 0.15],
	] as const) {
		add(sph(0.014, 6, 6), noLine(materials.basic(INK)), x, y, 0.046, g, { cast: false });
	}
	return g;
}

function buildHourglass({ materials, textures }: SceneKit): THREE.Group {
	const g = new THREE.Group();
	const wood = materials.toon('#A8643A');
	add(cyl(0.4, 0.4, 0.12, 24), wood, 0, 0.06, 0, g);
	add(cyl(0.4, 0.4, 0.12, 24), wood, 0, 1.12, 0, g);
	for (let i = 0; i < 3; i++) {
		const a = (i / 3) * Math.PI * 2 + 0.5;
		add(cyl(0.035, 0.035, 0.96, 8), wood, Math.cos(a) * 0.33, 0.59, Math.sin(a) * 0.33, g);
	}
	const profile = [
		[0.01, 0.12],
		[0.27, 0.14],
		[0.28, 0.32],
		[0.05, 0.59],
		[0.28, 0.86],
		[0.27, 1.04],
		[0.01, 1.06],
	].map(([x = 0, y = 0]) => new THREE.Vector2(x, y));
	// A plain white map, so the glass shares its program with the other see-through toons.
	const glass = materials.toonWith('#E4F7FF', {
		transparent: true,
		opacity: 0.45,
		depthWrite: false,
		map: textures.white,
	});
	add(new THREE.LatheGeometry(profile, 28), glass, 0, 0, 0, g, { cast: false });
	const sand = materials.toon('#FFB45C');
	add(new THREE.ConeGeometry(0.2, 0.2, 20), sand, 0, 0.75, 0, g, { rx: Math.PI });
	add(new THREE.ConeGeometry(0.24, 0.22, 20), sand, 0, 0.24, 0, g);
	add(cyl(0.012, 0.012, 0.32, 5), noLine(materials.basic('#FFB45C')), 0, 0.46, 0, g);
	return g;
}

export function buildTutti(kit: SceneKit, parent: THREE.Object3D): void {
	const { materials } = kit;
	placed(parent, buildPicnic(materials), TUTTI.x, TUTTI.z);
	const a = buildTile(materials, 'A');
	a.position.set(TUTTI_A.x, 0.495, TUTTI_A.z);
	parent.add(a);
	const n = buildTile(materials, 'N');
	n.position.set(TUTTI_N.x, 0.495, TUTTI_N.z);
	n.rotation.y = 0.12;
	parent.add(n);
	const m = buildTile(materials, 'M');
	m.position.set(TUTTI_TILE.x, 0, TUTTI_TILE.z);
	m.rotation.set(-0.24, 0.18, 0);
	m.scale.setScalar(1.25);
	parent.add(m);
	const bowl = buildFruitBowl(kit);
	bowl.position.set(TUTTI_BOWL.x, 0.495, TUTTI_BOWL.z);
	parent.add(bowl);
	const melon = buildWatermelon(materials);
	melon.position.set(TUTTI_MELON.x, 0.495, TUTTI_MELON.z);
	parent.add(melon);
	placed(parent, buildHourglass(kit), TUTTI_HOURGLASS.x, TUTTI_HOURGLASS.z, 0.3);
}
