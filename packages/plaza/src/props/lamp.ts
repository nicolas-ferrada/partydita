// The Impostor's lamp, back over the one table: a dark post standing behind the row of seats, between
// the two middle ones, whose curved arm reaches over their heads to hold a shade over the middle of
// the table's top, a soft beam down from it, and the warm pool it lights on the top.
import * as THREE from 'three';
import { backFaces } from '../kit/backFaces';
import { glowQuad } from '../kit/glow';
import { noLine } from '../kit/marks';
import { INK, P } from '../kit/palette';
import { add, cyl, v3 } from '../kit/shapes';
import { TABLE } from '../layout';
import type { SceneKit } from '../sceneKit';
import { buildBeam } from './beam';

/**
 * How high the post stands, and how high its shade hangs, how far before the post, in metres, and
 * how high the pool it lights lies, just over a cloth on the table's top.
 */
export const LAMP = { post: 2.62, shade: 2.26, ahead: 1.72, pool: TABLE.top + 0.014 } as const;

/** The light's warm color. */
const WARM = '#FFE2A8';

/** The lamp, its post's foot on the ground at the origin, its shade toward +z. */
export function buildLamp(kit: SceneKit): THREE.Group {
	const { materials, retess, textures } = kit;
	const g = new THREE.Group();
	const dark = materials.toon(P.dark);
	add(cyl(0.13, 0.16, 0.07, 14), dark, 0, 0.035, 0, g);
	add(cyl(0.035, 0.042, LAMP.post, 10), dark, 0, LAMP.post / 2, 0, g);
	const arm = new THREE.QuadraticBezierCurve3(
		v3(0, LAMP.post - 0.05, 0),
		v3(0, LAMP.post + 0.3, LAMP.ahead * 0.55),
		v3(0, LAMP.shade + 0.26, LAMP.ahead),
	);
	add(new THREE.TubeGeometry(arm, 20, 0.026, 8), dark, 0, 0, 0, g);
	add(cyl(0.008, 0.008, 0.12, 5), materials.toon(INK), 0, LAMP.shade + 0.18, LAMP.ahead, g);
	// The shade's outside on the shared material, and its inside as a one-sided copy of its own.
	const shade = retess.geometry(new THREE.ConeGeometry(0.27, 0.26, 18, 1, true));
	add(shade, dark, 0, LAMP.shade, LAMP.ahead, g);
	add(backFaces(shade), noLine(materials.plainToon(P.dark)), 0, LAMP.shade, LAMP.ahead, g);
	const bulb = LAMP.shade - 0.12;
	add(
		new THREE.CircleGeometry(0.245, 18),
		noLine(materials.basic('#FFF6D8')),
		0,
		bulb,
		LAMP.ahead,
		g,
		{ rx: Math.PI / 2, cast: false },
	);
	const glow = glowQuad(textures.glow, { color: WARM, width: 1.3, height: 1.3, opacity: 0.75 }, g);
	glow.position.set(0, bulb - 0.02, LAMP.ahead);
	const beam = buildBeam(kit, {
		color: WARM,
		length: bulb - LAMP.pool,
		radius: 0.68,
		opacity: 0.2,
		bright: 'source',
	});
	beam.position.set(0, bulb, LAMP.ahead);
	g.add(beam);
	// The pool it lights on the top, soft at its edge.
	const pool = new THREE.Mesh(
		new THREE.PlaneGeometry(1.5, 1.5),
		noLine(
			new THREE.MeshBasicMaterial({
				color: WARM,
				map: textures.glow,
				transparent: true,
				opacity: 0.85,
				depthWrite: false,
				blending: THREE.AdditiveBlending,
				toneMapped: false,
				polygonOffset: true,
				polygonOffsetFactor: -2,
			}),
		),
	);
	pool.rotation.x = -Math.PI / 2;
	pool.position.set(0, LAMP.pool, LAMP.ahead);
	pool.castShadow = pool.receiveShadow = false;
	g.add(pool);
	return g;
}
