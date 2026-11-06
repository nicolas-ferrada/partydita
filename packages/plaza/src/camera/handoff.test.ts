import { describe, expect, it } from 'vitest';
import { PLAYER_START } from '../avatars/avatars';
import { createCrowd } from '../avatars/crowd';
import { PLAYER } from '../avatars/design';
import { createPlazaGrid, groundHeight } from '../nav/walkable';
import { OVERVIEW } from '../overview';
import { createRandom } from '../random';
import { cameraPosition, type Shot } from '../shot';
import { TABLES, tableOf } from '../tables';
import { createTableVisit } from '../tableVisit';
import { createDirector, type View } from './director';
import { createFollowCamera } from './follow';

const DT = 1 / 60;

/** How long the client's layout takes to shrink the host to the strip or grow it back, in seconds. */
const LAYOUT_TIME = 0.7;

/** The layout's easing, CSS's cubic-bezier(0.3, 0, 0.15, 1): how far along it is at `t`, 0 to 1. */
function layoutEase(t: number): number {
	const curve = (u: number, a: number, b: number): number =>
		3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
	let low = 0;
	let high = 1;
	for (let i = 0; i < 40; i++) {
		const mid = (low + high) / 2;
		if (curve(mid, 0.3, 0.15) < t) low = mid;
		else high = mid;
	}
	return curve((low + high) / 2, 0, 1);
}

// The plaza's camera as the plaza wires it: the follow camera is the plaza view, which the
// director moves from to a table's strip and back, while the host shrinks to the strip and grows
// back.
describe('the plaza view handed to the director', () => {
	for (const [name, width, height] of [
		['a phone in portrait', 390, 844],
		['a wide PC screen', 1440, 900],
	] as const) {
		it(`moves to a table and back without a jump on ${name}, from where the follow camera looks`, () => {
			const crowd = createCrowd({
				members: [
					{ design: PLAYER, ...PLAYER_START, wanders: false, gait: { speed: 2.6, cadence: 13 } },
				],
				grid: createPlazaGrid(),
				ground: groundHeight,
				random: createRandom(1),
				wander: false,
			});
			const player = crowd.avatars[0];
			if (!player) throw new Error('no player');
			const follow = createFollowCamera();
			let aspect = width / height;
			let plazaShot: Shot | undefined;
			const plazaView: View = (a) => (plazaShot ??= follow.update(0, player, a));
			const director = createDirector(plazaView);
			const visit = createTableVisit(crowd, director, TABLES, plazaView);
			let time = 0;
			const shots: Shot[] = [];
			const run = (seconds: number, aspectAt: (t: number) => number = () => aspect): void => {
				for (let t = 0; t < seconds; t += DT) {
					aspect = aspectAt(t);
					time += DT;
					crowd.step(DT, time);
					plazaShot = follow.update(DT, player, aspect);
					director.step(DT);
					shots.push(director.shot(aspect));
				}
			};
			/** The host's shape as the layout takes it from `from` to `to` pixels tall. */
			const resizing =
				(from: number, to: number) =>
				(t: number): number =>
					width / (from + (to - from) * layoutEase(Math.min(1, t / LAYOUT_TIME)));

			// Off to the front of Twenty-one's table, where the camera no longer looks as the overview.
			const table = tableOf('twentyOne').at;
			crowd.walkTo(0, table.x, table.z + 2);
			run(6);
			const away = shots.at(-1)?.target ?? OVERVIEW.target;
			expect(Math.hypot(away.x - OVERVIEW.target.x, away.z - OVERVIEW.target.z)).toBeGreaterThan(2);

			const before = shots.length;
			visit.sitAt('twentyOne');
			run(2.5, resizing(height, height * 0.3));
			expect(director.settled).toBe(true);
			visit.standUp();
			run(2.5, resizing(height * 0.3, height));
			expect(director.settled).toBe(true);

			// Never a jump. Each move sets off from where the camera looked: a step of centimetres, where
			// starting from the overview instead would leap the 2 m and more between them. And no frame
			// of either move lurches: the camera's pace changes from one frame to the next by much less
			// than such a leap.
			const where = (i: number) => cameraPosition(shots[i] ?? OVERVIEW);
			const apart = (i: number, j: number): number => {
				const a = where(i);
				const b = where(j);
				return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
			};
			const sat = before + 149;
			expect(apart(before - 1, before)).toBeLessThan(0.15);
			expect(apart(sat, sat + 1)).toBeLessThan(0.15);
			let lurch = 0;
			for (let i = 2; i < shots.length; i++)
				lurch = Math.max(lurch, Math.abs(apart(i - 1, i) - apart(i - 2, i - 1)));
			expect(lurch).toBeLessThan(0.5);
			// And back in the plaza, it looks where the follow camera does.
			const last = shots.at(-1);
			expect(last).toEqual(plazaShot);
		});
	}
});
