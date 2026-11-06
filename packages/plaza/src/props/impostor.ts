// The Impostor's table: a round purple table with a mask and three sealed envelopes on it, under
// its lamp.
import * as THREE from 'three';
import { canvasTexture } from '../kit/canvasTexture';
import type { Materials } from '../kit/materials';
import { INK, P } from '../kit/palette';
import { add, box, cyl, placed, shapeFromPath } from '../kit/shapes';
import { IMPOSTOR } from '../layout';
import type { SceneKit } from '../sceneKit';
import { buildImpostorLamp, type ImpostorLight } from './impostorLamp';

/**
 * What the lamp's light adds to the props on the table, as a gain on their colors: its light is
 * baked rather than lit, and this was measured against a lit render (the envelope's paper went
 * from 213,165,148 to 238,210,184).
 */
const LAMP_GAIN = [1.26, 1.65, 1.62] as const;

/** A toon of its own under the lamp's light: plain, unless it has a drawing. */
function underLamp(
	materials: Materials,
	color: string,
	parameters?: THREE.MeshToonMaterialParameters,
): THREE.MeshToonMaterial {
	const material = parameters ? materials.toonWith(color, parameters) : materials.plainToon(color);
	material.color.setRGB(
		material.color.r * LAMP_GAIN[0],
		material.color.g * LAMP_GAIN[1],
		material.color.b * LAMP_GAIN[2],
	);
	return material;
}

function buildRoundTable({ materials }: SceneKit): THREE.Group {
	const g = new THREE.Group();
	add(cyl(0.9, 0.98, 0.36, 32), materials.toon('#3D2577'), 0, 0.2, 0, g);
	add(cyl(0.93, 0.93, 0.07, 32), materials.toon('#4E3192'), 0, 0.41, 0, g);
	return g;
}

function buildMask({ materials }: SceneKit): THREE.Group {
	const k = 0.0085;
	const face = shapeFromPath(
		[
			['M', 0, -6],
			['C', -8, -14, -22, -16, -32, -10],
			['C', -38, -6, -36, 4, -30, 8],
			['C', -22, 13, -10, 10, -4, 4],
			['C', -2, 2, 2, 2, 4, 4],
			['C', 10, 10, 22, 13, 30, 8],
			['C', 36, 4, 38, -6, 32, -10],
			['C', 22, -16, 8, -14, 0, -6],
		],
		k,
		[
			[-17, -1, 8, 5],
			[17, -1, 8, 5],
		],
	);
	const g = new THREE.Group();
	add(
		new THREE.ExtrudeGeometry(face, { depth: 0.03, bevelEnabled: false, curveSegments: 10 }),
		underLamp(materials, '#FFF7EA'),
		0,
		0,
		0,
		g,
	);
	const feather = shapeFromPath(
		[
			['M', -30, -9],
			['C', -40, -30, -30, -42, -20, -44],
			['C', -24, -34, -22, -22, -26, -10],
		],
		k,
	);
	add(
		new THREE.ExtrudeGeometry(feather, { depth: 0.02, bevelEnabled: false }),
		underLamp(materials, P.pink),
		0,
		0,
		0.01,
		g,
	);
	return g;
}

/** The envelopes' top: the flap and its red seal. */
function envelopeTop(): THREE.CanvasTexture {
	return canvasTexture(256, 180, (g, w, h) => {
		g.fillStyle = '#FFF1D6';
		g.fillRect(0, 0, w, h);
		g.fillStyle = '#F3DDB8';
		g.beginPath();
		g.moveTo(0, 0);
		g.lineTo(w / 2, h * 0.58);
		g.lineTo(w, 0);
		g.fill();
		g.strokeStyle = INK;
		g.lineWidth = 7;
		g.stroke();
		g.fillStyle = '#E63950';
		g.beginPath();
		g.arc(w / 2, h * 0.58, 22, 0, Math.PI * 2);
		g.fill();
		g.lineWidth = 5;
		g.stroke();
	});
}

export function buildImpostor(kit: SceneKit, parent: THREE.Object3D): ImpostorLight {
	const { materials } = kit;
	placed(parent, buildRoundTable(kit), IMPOSTOR.x, IMPOSTOR.z);
	const mask = buildMask(kit);
	mask.position.set(IMPOSTOR.x - 0.22, 0.47, IMPOSTOR.z + 0.12);
	mask.rotation.set(-Math.PI / 2 + 0.45, 0, 0.12);
	parent.add(mask);
	const paper = underLamp(materials, '#FFF1D6');
	const top = underLamp(materials, '#ffffff', { map: envelopeTop() });
	for (const [dx, dz, ry] of [
		[0.36, -0.12, 0.3],
		[0.5, 0.25, -0.2],
		[-0.45, 0.4, -0.5],
	] as const) {
		const envelope = new THREE.Group();
		add(box(0.36, 0.02, 0.25), [paper, paper, top, paper, paper, paper], 0, 0, 0, envelope);
		envelope.position.set(IMPOSTOR.x + dx, 0.46, IMPOSTOR.z + dz);
		envelope.rotation.y = ry;
		parent.add(envelope);
	}
	return buildImpostorLamp(kit, parent);
}
