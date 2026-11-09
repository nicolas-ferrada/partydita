// Trivia's table: a quiz-show podium with a big red button, and a neon question-mark sign.
import * as THREE from 'three';
import { canvasTexture } from '../kit/canvasTexture';
import { shade, tint } from '../kit/color';
import { glowQuad } from '../kit/glow';
import { noLine, thinLine } from '../kit/marks';
import { INK, P } from '../kit/palette';
import { add, box, cyl, placed, sph, v3 } from '../kit/shapes';
import { TRIVIA, TRIVIA_BUTTON, TRIVIA_SIGN } from '../layout';
import type { SceneKit } from '../sceneKit';
import { BULB, bulbRow } from './bulbs';

/** The podium's front badge: a gold star in a cream circle. */
function starFace(): THREE.CanvasTexture {
	return canvasTexture(256, 256, (g) => {
		g.fillStyle = '#FFF1D6';
		g.beginPath();
		g.arc(128, 128, 110, 0, Math.PI * 2);
		g.fill();
		g.strokeStyle = INK;
		g.lineWidth = 14;
		g.stroke();
		g.fillStyle = '#FFD166';
		g.beginPath();
		g.moveTo(128, 50);
		g.quadraticCurveTo(128, 128, 206, 128);
		g.quadraticCurveTo(128, 128, 128, 206);
		g.quadraticCurveTo(128, 128, 50, 128);
		g.quadraticCurveTo(128, 128, 128, 50);
		g.fill();
		g.lineWidth = 8;
		g.stroke();
	});
}

function buildPodium(kit: SceneKit): THREE.Group {
	const { materials } = kit;
	const g = new THREE.Group();
	const c = P.sky;
	add(box(1.1, 0.1, 0.62), materials.toon(shade(c, 0.32)), 0, 0.05, 0, g);
	add(box(1.04, 0.34, 0.56), materials.toon(c), 0, 0.27, 0, g);
	add(box(1.22, 0.07, 0.72), materials.toon(tint(c, 0.28)), 0, 0.475, 0, g);
	add(
		new THREE.CircleGeometry(0.12, 32),
		noLine(materials.toonWith('#ffffff', { map: starFace() })),
		0,
		0.26,
		0.283,
		g,
		{ cast: false },
	);
	bulbRow(
		kit,
		g,
		Array.from({ length: 7 }, (_, i) => v3(-0.42 + i * 0.14, 0.41, 0.29)),
		0.024,
	);
	// The button, where it stands on the podium.
	const bx = TRIVIA_BUTTON.x - TRIVIA.x;
	const bz = TRIVIA_BUTTON.z - TRIVIA.z;
	add(cyl(0.2, 0.22, 0.06, 24), materials.toon('#3A3355'), bx, 0.54, bz, g);
	add(
		new THREE.SphereGeometry(0.18, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
		materials.toon(P.red),
		0.26,
		0.56,
		0.04,
		g,
	);
	add(sph(0.035, 8, 6), noLine(materials.basic('#ffffff')), 0.19, 0.69, 0.12, g, { cast: false });
	return g;
}

function buildQuestionSign(kit: SceneKit, h = 2.0): THREE.Group {
	const { materials, textures } = kit;
	const g = new THREE.Group();
	const dark = materials.toon(P.dark);
	add(cyl(0.05, 0.06, h, 10), dark, 0, h / 2, 0, g);
	add(cyl(0.14, 0.16, 0.14, 12), dark, 0, 0.07, 0, g);
	add(box(0.96, 1.14, 0.1), dark, 0, h + 0.5, 0, g);
	// The question mark as two curves, in a drawing's units with y down.
	const k = 0.0105;
	const points: THREE.Vector3[] = [];
	const curves = [
		new THREE.CubicBezierCurve(
			new THREE.Vector2(-19, -18),
			new THREE.Vector2(-19, -40),
			new THREE.Vector2(21, -40),
			new THREE.Vector2(21, -16),
		),
		new THREE.CubicBezierCurve(
			new THREE.Vector2(21, -16),
			new THREE.Vector2(21, -1),
			new THREE.Vector2(1, 0),
			new THREE.Vector2(1, 16),
		),
	];
	for (const curve of curves)
		for (const p of curve.getPoints(14)) points.push(v3(p.x * k, -p.y * k, 0));
	const neon = thinLine(materials.basic('#FF8CC0'), 0.0016);
	add(
		new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, 0.042, 8),
		neon,
		0,
		h + 0.55,
		0.08,
		g,
		{ cast: false },
	);
	add(sph(0.06, 12, 10), neon, 0.01, h + 0.55 - 34 * k, 0.08, g, { cast: false });
	const glow = glowQuad(
		textures.glow,
		{ color: '#FF5DA2', width: 2.2, height: 2.2, opacity: 0.55 },
		g,
	);
	glow.position.set(0, h + 0.5, 0.2);
	bulbRow(
		kit,
		g,
		[
			...Array.from({ length: 5 }, (_, i) => v3(-0.36 + i * 0.18, h + 1.0, 0.06)),
			...Array.from({ length: 5 }, (_, i) => v3(-0.36 + i * 0.18, h + 0.0, 0.06)),
		],
		0.03,
		BULB,
	);
	return g;
}

export function buildTrivia(kit: SceneKit, parent: THREE.Object3D): void {
	placed(parent, buildPodium(kit), TRIVIA.x, TRIVIA.z);
	placed(parent, buildQuestionSign(kit), TRIVIA_SIGN.x, TRIVIA_SIGN.z, -0.25);
}
