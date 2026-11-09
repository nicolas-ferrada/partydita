// The ground: the plaza's brick paving with a ring around the fountain and a mat before the stage,
// the earth around it, and the lawns with their little flowers.
import * as THREE from 'three';
import { canvasTexture, type Draw } from '../kit/canvasTexture';
import { noLine } from '../kit/marks';
import type { Materials } from '../kit/materials';
import { BRIGHT, P } from '../kit/palette';
import { add, sph } from '../kit/shapes';
import { FOUNTAIN, LAWN_CORNER, LAWN_HEIGHT, LAWNS } from '../layout';
import type { SceneKit } from '../sceneKit';

const FLAT = { rx: -Math.PI / 2, cast: false } as const;

/** A flat drawing laid on the paving, w×d metres, centered at (x, z). */
function decal(
	materials: Materials,
	parent: THREE.Object3D,
	w: number,
	d: number,
	texture: THREE.Texture,
	x: number,
	z: number,
): void {
	const material = materials.toonWith('#ffffff', {
		map: texture,
		transparent: true,
		depthWrite: false,
		polygonOffset: true,
		polygonOffsetFactor: -2,
	});
	add(new THREE.PlaneGeometry(w, d), noLine(material), x, 0.012, z, parent, FLAT);
}

const ring: Draw = (g) => {
	g.fillStyle = 'rgba(247,214,192,.95)';
	g.beginPath();
	g.arc(256, 256, 250, 0, Math.PI * 2);
	g.fill();
	g.strokeStyle = '#C98F7A';
	g.lineWidth = 7;
	g.stroke();
	g.setLineDash([23, 15]);
	g.lineWidth = 4;
	g.strokeStyle = '#D3A086';
	g.beginPath();
	g.arc(256, 256, 220, 0, Math.PI * 2);
	g.stroke();
};

const mat: Draw = (g, w, h) => {
	g.fillStyle = 'rgba(244,203,180,.9)';
	g.fillRect(5, 5, w - 10, h - 10);
	g.strokeStyle = '#C98F7A';
	g.lineWidth = 7;
	g.strokeRect(5, 5, w - 10, h - 10);
};

const bricks: Draw = (g, w, h) => {
	g.fillStyle = '#E8B79C';
	g.fillRect(0, 0, w, h);
	g.strokeStyle = '#D3A086';
	g.lineWidth = 4;
	g.beginPath();
	g.moveTo(0, 2);
	g.lineTo(w, 2);
	g.moveTo(0, h / 2 + 2);
	g.lineTo(w, h / 2 + 2);
	g.moveTo(2, 0);
	g.lineTo(2, h / 2);
	g.moveTo(w / 2 + 2, h / 2);
	g.lineTo(w / 2 + 2, h);
	g.stroke();
};

/** A lawn from (x0, z0) to (x1, z1), with rounded corners of radius r, raised above the paving. */
function lawn(
	x0: number,
	z0: number,
	x1: number,
	z1: number,
	r = LAWN_CORNER,
): THREE.ExtrudeGeometry {
	// The shape is drawn in (x, -z), then turned flat.
	const [a, b, c, d] = [x0, -z1, x1, -z0];
	const s = new THREE.Shape();
	s.moveTo(a + r, b);
	s.lineTo(c - r, b);
	s.quadraticCurveTo(c, b, c, b + r);
	s.lineTo(c, d - r);
	s.quadraticCurveTo(c, d, c - r, d);
	s.lineTo(a + r, d);
	s.quadraticCurveTo(a, d, a, d - r);
	s.lineTo(a, b + r);
	s.quadraticCurveTo(a, b, a + r, b);
	const g = new THREE.ExtrudeGeometry(s, {
		depth: LAWN_HEIGHT,
		bevelEnabled: false,
		curveSegments: 10,
	});
	g.rotateX(-Math.PI / 2);
	return g;
}

/** The pairs of flowers on the lawns: where, and the first one's color. */
const FLOWERS = [
	[-9.2, 9.6, P.pink],
	[-8.0, 10.1, P.yellow],
	[-6.8, 9.8, P.lilac],
	[9.9, 9.5, P.orange],
	[8.6, 10.0, P.pink],
	[6.4, 9.7, P.sky],
	[12.0, -2.0, P.yellow],
	[11.8, 2.6, P.pink],
	[11.9, 6.6, P.lilac],
	[-5.4, 11.2, P.sky],
] as const;

export function buildGround({ materials }: SceneKit, root: THREE.Object3D): void {
	// The earth: a plain color of its own, without an ink line.
	add(
		new THREE.PlaneGeometry(57, 55),
		noLine(materials.plainToon('#D7A58E')),
		11.5,
		-0.01,
		12.5,
		root,
		FLAT,
	);
	const paving = canvasTexture(192, 96, bricks, [21.5 / 0.96, 15.2 / 0.48]);
	add(
		new THREE.PlaneGeometry(21.5, 15.2),
		noLine(materials.toonWith('#ffffff', { map: paving })),
		0,
		0,
		1.3,
		root,
		FLAT,
	);
	decal(materials, root, 7.2, 7.2, canvasTexture(512, 512, ring), FOUNTAIN.x, FOUNTAIN.z);
	decal(materials, root, 6.0, 3.0, canvasTexture(512, 256, mat), 6.05, -2.4);

	const grass = materials.toon('#4DBB7F');
	for (const [x0, z0, x1, z1] of LAWNS) {
		add(lawn(x0, z0, x1, z1), grass, 0, 0, 0, root, { cast: false });
	}
	for (const [x, z, color] of FLOWERS) {
		add(sph(0.07, 10, 8), materials.toon(color), x, 0.12, z, root);
		const next = BRIGHT[(BRIGHT.indexOf(color) + 2) % BRIGHT.length] ?? P.pink;
		add(sph(0.06, 10, 8), materials.toon(next), x + 0.16, 0.12, z + 0.1, root);
	}
}
