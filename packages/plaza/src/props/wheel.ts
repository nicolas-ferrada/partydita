// The Zapping's prize wheel, low on the table and tilted up toward the plaza's front, so that it
// stands before no face: its wedges in the plaza's bright colors turn slowly on the plaza's clock,
// or stand still with less motion, under its pointer.
import * as THREE from 'three';
import { canvasTexture } from '../kit/canvasTexture';
import { dynamic, noLine } from '../kit/marks';
import { BRIGHT, INK, P } from '../kit/palette';
import { add, cyl, group } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

/** The wheel's radius, how high its middle stands over its foot, and how far it tilts up. */
const WHEEL = { radius: 0.24, high: 0.15, tilt: 0.7 } as const;

/** How fast it turns, in radians a second. */
const TURN = 0.7;

/** Its face: a wedge of each bright color, inked, round a hub. */
function wheelFace(): THREE.CanvasTexture {
	return canvasTexture(256, 256, (g, w, h) => {
		const c = w / 2;
		const wedges = BRIGHT.length;
		g.strokeStyle = INK;
		g.lineWidth = 6;
		for (let i = 0; i < wedges; i++) {
			g.fillStyle = BRIGHT[i] ?? P.pink;
			g.beginPath();
			g.moveTo(c, h / 2);
			g.arc(c, h / 2, c, (i / wedges) * Math.PI * 2, ((i + 1) / wedges) * Math.PI * 2);
			g.closePath();
			g.fill();
			g.stroke();
		}
		g.fillStyle = '#FFFFFF';
		g.beginPath();
		g.arc(c, h / 2, 22, 0, Math.PI * 2);
		g.fill();
		g.stroke();
	});
}

/** The wheel on its stand, its foot at the origin, tilted up toward +z. */
export function buildWheel(kit: SceneKit): THREE.Group {
	const { materials, onFrame, reducedMotion } = kit;
	const g = new THREE.Group();
	const dark = materials.toon(P.dark);
	add(cyl(0.1, 0.12, 0.04, 16), dark, 0, 0.02, 0, g);
	add(cyl(0.025, 0.03, WHEEL.high, 8), dark, 0, WHEEL.high / 2, 0, g);
	const wheel = group(0, WHEEL.high, 0, g);
	wheel.rotation.x = WHEEL.tilt;
	// The rim, which stands still and carries its ink line, and the face on it, which turns.
	add(
		cyl(WHEEL.radius + 0.025, WHEEL.radius + 0.025, 0.04, 32),
		materials.toon(P.yellow),
		0,
		0,
		0,
		wheel,
	);
	const spin = dynamic(group(0, 0.021, 0, wheel));
	// White vertex colors, so that it draws with the program of the plaza's merged props, as the
	// merge has a drawn toon do, rather than compile one of its own as it first shows.
	const disc = new THREE.CircleGeometry(WHEEL.radius, 36);
	const white = new Float32Array(disc.getAttribute('position').count * 3).fill(1);
	disc.setAttribute('color', new THREE.BufferAttribute(white, 3));
	const face = new THREE.Mesh(
		disc,
		noLine(materials.toonWith('#ffffff', { map: wheelFace(), vertexColors: true })),
	);
	face.rotation.x = -Math.PI / 2;
	face.receiveShadow = true;
	spin.add(face);
	// The pointer at its far edge, pointing in at the wedge that would win.
	add(
		new THREE.ConeGeometry(0.035, 0.08, 3),
		materials.toon(P.red),
		0,
		0.03,
		-(WHEEL.radius + 0.035),
		wheel,
		{ rx: Math.PI / 2 },
	);
	if (!reducedMotion)
		onFrame((dt) => {
			spin.rotation.y -= TURN * dt;
		});
	return g;
}
