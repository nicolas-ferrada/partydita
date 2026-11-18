// The plaza's fountain: its stone basins, rippling water, jets and droplets.
import * as THREE from 'three';
import { canvasTexture } from '../kit/canvasTexture';
import { shade } from '../kit/color';
import { glowPoints } from '../kit/glow';
import { noLine } from '../kit/marks';
import { P } from '../kit/palette';
import { add, cyl, sph, v3 } from '../kit/shapes';
import { BASIN, FOUNTAIN } from '../layout';
import type { SceneKit } from '../sceneKit';

const lathe = (
	profile: readonly (readonly [number, number])[],
	segments: number,
): THREE.LatheGeometry =>
	new THREE.LatheGeometry(
		profile.map(([x, y]) => new THREE.Vector2(x, y)),
		segments,
	);

const DROPS_PER_JET = 5;

export function buildFountain(kit: SceneKit, parent: THREE.Object3D): void {
	const { materials, textures, onFrame, reducedMotion } = kit;
	const g = new THREE.Group();
	g.position.set(FOUNTAIN.x, 0, FOUNTAIN.z);
	parent.add(g);
	const stone = materials.toon(P.stone);
	const stoneDark = materials.toon(shade(P.stone, 0.12));
	add(
		lathe(
			[
				[BASIN.inner, 0.24],
				[BASIN.inner, BASIN.top],
				[BASIN.outer, BASIN.top],
				[BASIN.outer, 0.31],
				[1.63, 0.29],
				[1.63, 0.0],
			],
			56,
		),
		stone,
		0,
		0,
		0,
		g,
	);
	// White vertex colors, so the water shares the unlit vertex-colored program.
	const water = noLine(
		new THREE.MeshBasicMaterial({ color: '#5FCFF2', toneMapped: false, vertexColors: true }),
	);
	const ripple = canvasTexture(
		256,
		256,
		(c) => {
			c.strokeStyle = 'rgba(255,255,255,.55)';
			c.lineWidth = 5;
			for (const [x, y, r] of [
				[70, 90, 34],
				[180, 160, 26],
				[120, 200, 18],
				[200, 60, 20],
			] as const) {
				c.beginPath();
				c.arc(x, y, r, 0, Math.PI * 2);
				c.stroke();
			}
		},
		[2, 2],
	);
	const rippleMaterial = noLine(
		new THREE.MeshBasicMaterial({
			map: ripple,
			transparent: true,
			depthWrite: false,
			opacity: 0.6,
		}),
	);
	const flat = { rx: -Math.PI / 2, cast: false } as const;
	add(new THREE.CircleGeometry(1.48, 48), water, 0, BASIN.water, 0, g, flat);
	add(new THREE.CircleGeometry(1.48, 48), rippleMaterial, 0, BASIN.water + 0.005, 0, g, flat);
	if (!reducedMotion) {
		onFrame((dt) => {
			ripple.offset.x += dt * 0.02;
			ripple.offset.y += dt * 0.013;
		});
	}
	add(cyl(0.13, 0.15, 0.95, 16), stone, 0, 0.75, 0, g);
	add(
		lathe(
			[
				[0.1, 1.0],
				[0.42, 1.16],
				[0.64, 1.26],
				[0.64, 1.31],
				[0.54, 1.31],
				[0.5, 1.24],
			],
			40,
		),
		stoneDark,
		0,
		0,
		0,
		g,
	);
	add(new THREE.CircleGeometry(0.53, 32), water, 0, 1.27, 0, g, flat);
	add(cyl(0.07, 0.08, 0.36, 12), stone, 0, 1.46, 0, g);
	add(sph(0.1, 14, 10), stone, 0, 1.68, 0, g);

	const jet = noLine(
		new THREE.MeshBasicMaterial({
			color: '#E2F7FF',
			transparent: true,
			opacity: 0.85,
			toneMapped: false,
			map: textures.white,
		}),
	);
	const curves: THREE.QuadraticBezierCurve3[] = [];
	for (let i = 0; i < 6; i++) {
		const a = (i / 6) * Math.PI * 2 + 0.3;
		const d = v3(Math.cos(a), 0, Math.sin(a));
		curves.push(
			new THREE.QuadraticBezierCurve3(
				v3(0, 1.76, 0),
				d.clone().multiplyScalar(0.3).setY(2.25),
				d.clone().multiplyScalar(0.47).setY(1.28),
			),
		);
	}
	for (let i = 0; i < 8; i++) {
		const a = (i / 8) * Math.PI * 2;
		const d = v3(Math.cos(a), 0, Math.sin(a));
		curves.push(
			new THREE.QuadraticBezierCurve3(
				d.clone().multiplyScalar(0.64).setY(1.3),
				d.clone().multiplyScalar(0.98).setY(1.2),
				d.clone().multiplyScalar(1.08).setY(0.31),
			),
		);
	}
	for (const curve of curves) {
		add(new THREE.TubeGeometry(curve, 16, 0.022, 6), jet, 0, 0, 0, g, { cast: false });
	}

	// Droplets riding the jets.
	const n = curves.length * DROPS_PER_JET;
	const drops = glowPoints(
		textures.glow,
		new Float32Array(n * 3),
		new Float32Array(n * 3).fill(1),
		0.16,
		0.9,
		parent,
	);
	drops.position.set(FOUNTAIN.x, 0, FOUNTAIN.z);
	const position = drops.geometry.getAttribute('position');
	const at = new THREE.Vector3();
	const place = (time: number): void => {
		let k = 0;
		curves.forEach((curve, ci) => {
			for (let j = 0; j < DROPS_PER_JET; j++) {
				curve.getPoint((time + j / DROPS_PER_JET + ci * 0.13) % 1, at);
				position.setXYZ(k++, at.x, at.y, at.z);
			}
		});
		position.needsUpdate = true;
	};
	// With less motion, the droplets stay still halfway along the jets.
	place(0.5);
	if (!reducedMotion) onFrame((_dt, time) => place(time * 0.7));
}
