// Rate Them's dressing: a judges' table, its top in Rate Them's yellow, a paddle with a number at
// each seat, propped up toward the plaza, and a big 10 in the middle.
import type { Dressing } from '../dressing/dressing';
import { P } from '../kit/palette';
import { onCloth, wholeCloth } from '../props/cloth';
import { buildNumberPaddle, buildSeatNumber } from '../props/paddles';

const numbers: Dressing = {
	props: [
		{
			build: (kit) => wholeCloth(kit, P.yellow),
			place: { kind: 'at', x: 0, y: 0, z: 0 },
			few: true,
		},
		{
			build: onCloth((kit) => buildNumberPaddle(kit, 10, P.pink, 0.12)),
			place: { kind: 'top', on: { round: 0, out: -0.3 } },
			few: true,
		},
		// Toward the open side, so that each stands before no face.
		{ build: onCloth(buildSeatNumber), place: { kind: 'seats', out: -0.2 } },
	],
};

export default numbers;
