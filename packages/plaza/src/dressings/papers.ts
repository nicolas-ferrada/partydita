// Tutti Frutti's dressing: its picnic back, a gingham over the table's top, the fruit bowl in the
// middle and the hourglass beside it, and a paper and a pencil at each seat.
import type { Dressing } from '../dressing/dressing';
import { P } from '../kit/palette';
import { buildGingham, onCloth } from '../props/cloth';
import { buildPlace } from '../props/paper';
import { buildFruitBowl, buildHourglass } from '../props/picnic';

const papers: Dressing = {
	props: [
		{
			build: (kit) => buildGingham(kit, P.red),
			place: { kind: 'at', x: 0, y: 0, z: 0 },
			few: true,
		},
		{
			build: onCloth((kit) => {
				const bowl = buildFruitBowl(kit);
				bowl.scale.setScalar(0.7);
				return bowl;
			}),
			place: { kind: 'top', on: { round: 0, out: -0.28 } },
			few: true,
		},
		{
			build: onCloth((kit) => buildHourglass(kit, 0.28)),
			place: { kind: 'top', on: { round: 14, out: -0.25 } },
		},
		{
			build: onCloth(buildPlace),
			place: { kind: 'seats', out: 0.12, turn: 0.08 },
		},
	],
};

export default papers;
