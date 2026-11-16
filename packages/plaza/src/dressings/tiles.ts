// Hidden Word's dressing: a word's tiles at the seats on a teal board, most still hidden and a few
// letters found, and its balloon tied to the table's right arm.
import type { Dressing } from '../dressing/dressing';
import { P } from '../kit/palette';
import { onArm, TABLE } from '../layout';
import { buildBalloon } from '../props/balloon';
import { onCloth, wholeCloth } from '../props/cloth';
import { buildTile, GLYPHS } from '../props/tutti';

/** The letters, as paths centred on a tile, and the line of one still hidden. */
const LETTERS = {
	...GLYPHS,
	E: 'M 9 -13 L -9 -13 L -9 13 L 9 13 M -9 0 L 6 0',
	R: 'M -9 13 L -9 -13 L 3 -13 C 12 -13 12 1 3 1 L -9 1 M 2 1 L 10 13',
	O: 'M 0 -13 C 14 -13 14 13 0 13 C -14 13 -14 -13 0 -13 Z',
	hidden: 'M -9 10 L 9 10',
} as const;

/** Each seat's tile, in turn: most hidden. */
const WORD = [
	'hidden',
	'A',
	'hidden',
	'E',
	'hidden',
	'hidden',
	'R',
	'hidden',
	'O',
	'hidden',
] as const;

/** Where the balloon's string is tied: on the right arm, near where it starts. */
const TIED = onArm(1, 0.22);

const tiles: Dressing = {
	props: [
		{ build: (kit) => wholeCloth(kit, P.teal), place: { kind: 'at', x: 0, y: 0, z: 0 }, few: true },
		{
			build: onCloth((kit) => buildBalloon(kit, P.yellow, 1.15)),
			place: { kind: 'at', x: TIED.x, y: TABLE.top, z: TIED.z },
			few: true,
		},
		{
			build: onCloth(({ materials }, seat) => {
				const tile = buildTile(materials, LETTERS[WORD[seat % WORD.length] ?? 'hidden']);
				tile.scale.setScalar(0.72);
				return tile;
			}),
			place: { kind: 'seats', out: 0.08 },
		},
	],
};

export default tiles;
