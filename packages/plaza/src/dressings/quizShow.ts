// Trivia's dressing: a quiz show's lights round the table, bulbs chasing along the face of its
// counter and colored beams sweeping over its seats, the plaza a little darker for them, and a
// buzzer at each seat.
import * as THREE from 'three';
import type { Dressing, DressingProp } from '../dressing/dressing';
import { P } from '../kit/palette';
import { v3 } from '../kit/shapes';
import { onArm, onTable, TABLE } from '../layout';
import { buildSweepingBeam } from '../props/beam';
import { chasingBulbs } from '../props/bulbs';
import { buildBuzzer } from '../props/trivia';
import type { SceneKit } from '../sceneKit';

/** How far apart the bulbs stand along the counter's face, and how high, in metres. */
const BULBS = { spacing: 0.26, high: 0.33 } as const;

/** Bulbs along the inner face of the counter, round its curve and down its arms. */
function buildBulbs(kit: SceneKit): THREE.Group {
	const g = new THREE.Group();
	// Just proud of the counter's face, toward its hollow.
	const out = -TABLE.half - 0.012;
	const r = TABLE.radius + out;
	const sweep = (TABLE.sweep * Math.PI) / 180;
	const steps = Math.round((2 * sweep * r) / BULBS.spacing);
	const points = Array.from({ length: steps + 1 }, (_, i) => {
		const { x, z } = onTable({ round: -TABLE.sweep + (2 * TABLE.sweep * i) / steps, out });
		return v3(x, BULBS.high, z);
	});
	for (const side of [-1, 1] as const)
		for (const along of [0.17, 0.4]) {
			const { x, z } = onArm(side, along);
			points.push(v3(x - side * (TABLE.half + 0.012), BULBS.high, z));
		}
	chasingBulbs(kit, g, points, 0.032);
	return g;
}

/** The beams' colors, and where in their sweep each starts. */
const BEAMS = [
	[P.pink, 0],
	[P.sky, 0.33],
	[P.yellow, 0.66],
] as const;

/** A beam from high over the table, out of sight, sweeping along its seats. */
const beam = ([color, phase]: (typeof BEAMS)[number], i: number): DressingProp => {
	const from = { x: TABLE.centre.x + (i - 1) * 3.2, y: 9, z: TABLE.centre.z - 0.5 };
	const to = { ...onTable({ round: (i - 1) * 40, out: 0.5 }), y: 0.6 };
	return {
		build: (kit) =>
			buildSweepingBeam(
				kit,
				{ color, radius: 0.75, opacity: 0.22, bright: 'end' },
				{ from, to, across: { x: 1.4, z: 0 }, period: 7, phase },
			),
		place: { kind: 'at', ...from },
	};
};

const quizShow: Dressing = {
	mood: { light: 0.72, night: 0.55 },
	props: [
		{ build: buildBulbs, place: { kind: 'at', x: 0, y: 0, z: 0 }, few: true },
		{
			build: (kit) => {
				const buzzer = buildBuzzer(kit);
				buzzer.scale.setScalar(0.42);
				return buzzer;
			},
			place: { kind: 'seats', out: 0.1 },
			few: true,
		},
		...BEAMS.map(beam),
	],
};

export default quizShow;
