// Tough Call's dressing: the table's top in its two colors, the A's pink on the left and the B's
// yellow on the right, its signpost in the middle, and at each seat its two paddles.
import type { Dressing } from '../dressing/dressing';
import { P } from '../kit/palette';
import { TABLE } from '../layout';
import { buildCloth, onCloth } from '../props/cloth';
import { buildOptionPaddles, buildSignpost } from '../props/paddles';

const paddles: Dressing = {
	props: [
		{
			build: (kit) =>
				buildCloth(kit, [
					{ color: P.pink, from: -TABLE.sweep, to: 0 },
					{ color: P.yellow, from: 0, to: TABLE.sweep },
				]),
			place: { kind: 'at', x: 0, y: 0, z: 0 },
			few: true,
		},
		{
			build: onCloth((kit) => {
				const post = buildSignpost(kit);
				post.scale.setScalar(0.65);
				return post;
			}),
			place: { kind: 'top', on: { round: 0, out: -0.3 } },
		},
		{
			build: onCloth(buildOptionPaddles),
			place: { kind: 'seats', out: 0.1 },
		},
	],
};

export default paddles;
