// ¡Cambio!'s dressing: an orange cloth over the table's top, an old TV set in its middle, as its
// card draws it, and a remote with one button at each seat.
import type { Dressing } from '../dressing/dressing';
import { P } from '../kit/palette';
import { onCloth, wholeCloth } from '../props/cloth';
import { buildRemote, buildTv } from '../props/tv';

const tv: Dressing = {
	props: [
		{
			build: (kit) => wholeCloth(kit, P.orange),
			place: { kind: 'at', x: 0, y: 0, z: 0 },
			few: true,
		},
		// Toward the open side, so that it stands before no face.
		{
			build: onCloth(buildTv),
			place: { kind: 'top', on: { round: 0, out: -0.3 } },
			few: true,
		},
		{ build: onCloth(buildRemote), place: { kind: 'seats', out: 0.08, turn: 0.3 } },
	],
};

export default tv;
