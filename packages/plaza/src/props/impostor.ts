// The Impostor's bits on the table: its mask and its sealed envelopes.
import * as THREE from 'three';
import { canvasTexture } from '../kit/canvasTexture';
import { INK, P } from '../kit/palette';
import { add, box, shapeFromPath } from '../kit/shapes';
import type { SceneKit } from '../sceneKit';

/** The mask, lying face up and tilted a little toward the camera, about 0.65 m wide. */
export function buildMask({ materials }: SceneKit): THREE.Group {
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
		materials.toon('#FFF7EA'),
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
		materials.toon(P.pink),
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

/** A sealed envelope lying on its back, 0.36 by 0.25 m, its flap and seal on top. */
export function buildEnvelope({ materials }: SceneKit): THREE.Group {
	const paper = materials.toon('#FFF1D6');
	const top = materials.toonWith('#ffffff', { map: envelopeTop() });
	const envelope = new THREE.Group();
	add(box(0.36, 0.02, 0.25), [paper, paper, top, paper, paper, paper], 0, 0.01, 0, envelope);
	return envelope;
}
