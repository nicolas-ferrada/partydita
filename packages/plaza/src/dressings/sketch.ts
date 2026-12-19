// Garabato en cadena's dressing: a sky cloth over the table's top, a cup of crayons in its middle,
// and at each seat a sheet with a doodled sun and a crayon, as its card draws them.
import type { Dressing } from '../dressing/dressing';
import { P } from '../kit/palette';
import { onCloth, wholeCloth } from '../props/cloth';
import { buildCrayonCup, buildSketch } from '../props/sketch';

const sketch: Dressing = {
	props: [
		{
			build: (kit) => wholeCloth(kit, P.sky),
			place: { kind: 'at', x: 0, y: 0, z: 0 },
			few: true,
		},
		// Toward the open side, so that it stands before no face.
		{
			build: onCloth(buildCrayonCup),
			place: { kind: 'top', on: { round: 0, out: -0.3 } },
			few: true,
		},
		{ build: onCloth(buildSketch), place: { kind: 'seats', out: 0.12, turn: 0.08 } },
	],
};

export default sketch;
