// The Zapping's dressing: the table's top in the wheel's six colors round its curve, its prize wheel
// in the middle, and a little of each game round it.
import * as THREE from 'three';
import type { Dressing } from '../dressing/dressing';
import { BRIGHT, P } from '../kit/palette';
import { TABLE } from '../layout';
import { buildCloth, onCloth } from '../props/cloth';
import { buildEnvelope } from '../props/impostor';
import { buildNumberPaddle, buildOptionPaddles } from '../props/paddles';
import { buildPlace } from '../props/paper';
import { buildBuzzer } from '../props/trivia';
import { buildTile, GLYPHS } from '../props/tutti';
import { buildChips, cardDealer } from '../props/twentyOne';
import { buildWheel } from '../props/wheel';

/** The cloth's parts round the curve, one of each bright color, as the wheel's wedges. */
const parts = BRIGHT.map((color, i) => ({
	color,
	from: -TABLE.sweep + (2 * TABLE.sweep * i) / BRIGHT.length,
	to: -TABLE.sweep + (2 * TABLE.sweep * (i + 1)) / BRIGHT.length,
}));

const mix: Dressing = {
	props: [
		{ build: (kit) => buildCloth(kit, parts), place: { kind: 'at', x: 0, y: 0, z: 0 }, few: true },
		{ build: onCloth(buildWheel), place: { kind: 'top', on: { round: 0, out: -0.26 } }, few: true },
		{
			build: onCloth(buildEnvelope),
			place: { kind: 'top', on: { round: -62, out: -0.1 }, turn: 0.2 },
		},
		{
			build: onCloth(buildPlace),
			place: { kind: 'top', on: { round: -46, out: -0.08 }, turn: -0.1 },
		},
		{
			build: onCloth(({ materials }) => {
				const tile = buildTile(materials, GLYPHS.A);
				tile.scale.setScalar(0.7);
				return tile;
			}),
			place: { kind: 'top', on: { round: -30, out: -0.12 }, turn: 0.1 },
		},
		{
			build: onCloth((kit) => {
				const buzzer = buildBuzzer(kit);
				buzzer.scale.setScalar(0.6);
				return buzzer;
			}),
			place: { kind: 'top', on: { round: -16, out: -0.14 } },
		},
		{
			build: onCloth((kit) => buildNumberPaddle(kit, 10, P.mint)),
			place: { kind: 'top', on: { round: 17, out: -0.14 } },
		},
		{ build: onCloth(buildOptionPaddles), place: { kind: 'top', on: { round: 32, out: -0.1 } } },
		{
			build: onCloth(({ materials }) => {
				const g = new THREE.Group();
				const deal = cardDealer(materials, g);
				deal('back', -0.05, 0.006, 0, 0.15);
				deal('hearts', 0.07, 0.012, 0.02, -0.1);
				return g;
			}),
			place: { kind: 'top', on: { round: 48, out: -0.1 } },
		},
		{
			build: onCloth(({ materials }) => buildChips(materials, 4, 0)),
			place: { kind: 'top', on: { round: 62, out: -0.12 } },
		},
	],
};

export default mix;
