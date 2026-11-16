// The night's awards' dressing: the stage's five lights on, their beams turned on the table and
// sweeping over its seats, and the plaza darker for them.
import * as THREE from 'three';
import type { Dressing, DressingProp } from '../dressing/dressing';
import { glowQuad } from '../kit/glow';
import { onTable } from '../layout';
import { buildSweepingBeam } from '../props/beam';
import { LENS, STAGE_LIGHTS } from '../props/stageLights';

/** Each light's beam, from its lens to a seat of the row, sweeping along it; every other one few. */
const beams: DressingProp[] = STAGE_LIGHTS.map(([x, color], i) => {
	const from = { x, y: LENS.y, z: LENS.z };
	const to = { ...onTable({ round: -60 + i * 30, out: 0.7 }), y: 0.9 };
	return {
		build: (kit) => {
			const g = new THREE.Group();
			g.add(
				buildSweepingBeam(
					kit,
					{ color, radius: 0.7, opacity: 0.2, bright: 'source' },
					{ from, to, across: { x: 1.1, z: 0.3 }, period: 6 + i, phase: i * 0.21 },
				),
			);
			glowQuad(kit.textures.glow, { color, width: 0.7, height: 0.7, opacity: 0.8 }, g);
			return g;
		},
		place: { kind: 'at', ...from },
		few: i % 2 === 0,
	};
});

const stage: Dressing = { mood: { light: 0.68, night: 0.6 }, props: beams };

export default stage;
