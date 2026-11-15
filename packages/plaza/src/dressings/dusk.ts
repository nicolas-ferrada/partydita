// The Impostor's dressing: dusk round the table, a purple velvet over its top as its own table had,
// its lamp back over it, the mask under the lamp, and a sealed envelope at each seat.
import type { Dressing } from '../dressing/dressing';
import { onCloth, wholeCloth } from '../props/cloth';
import { buildEnvelope, buildMask } from '../props/impostor';
import { onTable } from '../layout';
import { buildLamp, LAMP } from '../props/lamp';

/** Where the lamp's post stands: behind the row, so that its shade hangs over the middle of the top. */
const POST = onTable({ round: 0, out: -0.15 + LAMP.ahead });

const dusk: Dressing = {
	mood: { light: 0.5, night: 0.8 },
	props: [
		{
			build: (kit) => wholeCloth(kit, '#4E3192'),
			place: { kind: 'at', x: 0, y: 0, z: 0 },
			few: true,
		},
		// Between the two middle seats, behind them.
		{ build: buildLamp, place: { kind: 'at', x: POST.x, y: 0, z: POST.z }, few: true },
		{
			build: onCloth((kit) => {
				const mask = buildMask(kit);
				mask.position.y = 0.025;
				mask.rotation.set(-Math.PI / 2 + 0.45, 0, 0.12);
				return mask;
			}),
			place: { kind: 'top', on: { round: 0, out: -0.2 } },
			few: true,
		},
		{
			build: onCloth((kit, seat) => {
				const envelope = buildEnvelope(kit);
				// Each dealt its own way.
				envelope.rotation.y = ((seat * 0.53) % 0.5) - 0.25;
				return envelope;
			}),
			place: { kind: 'seats', out: 0.14 },
		},
	],
};

export default dusk;
