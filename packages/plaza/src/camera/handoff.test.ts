import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_START } from '../avatars/avatars';
import { createCrowd } from '../avatars/crowd';
import { PLAYER } from '../avatars/design';
import { createPlazaGrid, groundHeight } from '../nav/walkable';
import { OVERVIEW } from '../overview';
import { createRandom } from '../random';
import { applyShot, cameraPosition, type Point, type Shot } from '../shot';
import { TABLES, tableOf } from '../tables';
import { createTableVisit } from '../tableVisit';
import { boxView } from './box';
import { createDirector, type View } from './director';
import { createFollowCamera } from './follow';
import { framedRun, framedSeats } from './framing';
import { bandView, columnView, framesAhead, overFoot, wideView, type StripShape } from './strip';

const DT = 1 / 60;
const GAIT = { speed: 2.6, cadence: 13 };

/**
 * A crowd of the player, at the plaza's entrance, and `others` members seated in the table's best
 * framed seats after its first, which is left to the player.
 */
function crowdWith(others: number) {
	const seats = tableOf('games').seats.slice(1, others + 1);
	const crowd = createCrowd({
		members: [
			{ design: PLAYER, ...PLAYER_START, wanders: false, gait: GAIT },
			...seats.map((seat) => ({
				design: PLAYER,
				x: seat.x,
				z: seat.z,
				facing: 0,
				wanders: false,
				gait: GAIT,
			})),
		],
		grid: createPlazaGrid(),
		ground: groundHeight,
		random: createRandom(1),
		wander: false,
	});
	for (const [i, seat] of seats.entries()) crowd.place(i + 1, seat.x, seat.z, seat);
	return crowd;
}

/** The seats the table's views frame with a party of `count` in its best framed seats. */
function partySeats(count: number) {
	const table = tableOf('games');
	const seated = table.seats.slice(0, count);
	return framedSeats(
		table,
		framedRun(table, (seat) => seated.includes(seat)),
	);
}

/** The strip's shape of `kind`. */
const shapeOf = (kind: StripShape['kind']): StripShape => ({ kind });

/**
 * How wide a computer's column at the left of the screen is, in CSS pixels, as the client lays it on
 * a screen from 1200 px wide.
 */
const COLUMN = 360;

/** The plaza's host, in CSS pixels. */
interface Size {
	readonly w: number;
	readonly h: number;
}

/**
 * How much of the strip's foot the table's panel covers on a phone, in CSS pixels: its rounded top, a
 * panel's radius over the strip, as the client lays it.
 */
const PANEL_TOP = 26;

/** How much of the strip's top the buttons over it cover on a phone, in CSS pixels, as the client lays it. */
const BUTTONS = 56;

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
	for (const [name, width, height, shape] of [
		['a phone in portrait', 390, 844, 'wide'],
		['a wide PC screen', 1440, 900, 'wide'],
		['a computer with the column', 1280, 800, 'column'],
		['a big computer with the column', 1920, 1080, 'column'],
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
			// The strip as wide as the screen, as the plaza tells the visit; a column the views don't read.
			const visit = createTableVisit(
				crowd,
				director,
				TABLES,
				plazaView,
				undefined,
				undefined,
				() => ({
					width,
				}),
			);
			visit.setShape(shapeOf(shape));
			let time = 0;
			const shots: Shot[] = [];
			// As the plaza aims: while the host moves to its new shape, the camera's move goes to its
			// view as framed for that shape (`toward`).
			const run = (
				seconds: number,
				aspectAt: (t: number) => number = () => aspect,
				toward?: number,
			): void => {
				for (let t = 0; t < seconds; t += DT) {
					aspect = aspectAt(t);
					time += DT;
					crowd.step(DT, time);
					plazaShot = follow.update(DT, player, aspect);
					director.step(DT);
					shots.push(director.shot(aspect, t < LAYOUT_TIME ? (toward ?? aspect) : aspect));
				}
			};
			// The strip along the top, 30% of the height, or the column at the left, the screen's height.
			const strip: Size =
				shape === 'wide' ? { w: width, h: height * 0.3 } : { w: COLUMN, h: height };
			const full: Size = { w: width, h: height };
			/** The host's shape as the layout takes it from `from` to `to`. */
			const resizing =
				(from: Size, to: Size) =>
				(t: number): number => {
					const k = layoutEase(Math.min(1, t / LAYOUT_TIME));
					return (from.w + (to.w - from.w) * k) / (from.h + (to.h - from.h) * k);
				};

			// Off to the plaza's west side, where the camera no longer looks as the overview.
			crowd.walkTo(0, -8, 4.6);
			run(6);
			const away = shots.at(-1)?.target ?? OVERVIEW.target;
			expect(Math.hypot(away.x - OVERVIEW.target.x, away.z - OVERVIEW.target.z)).toBeGreaterThan(2);

			const before = shots.length;
			visit.sitAt('games');
			run(2.5, resizing(full, strip), strip.w / strip.h);
			expect(director.settled).toBe(true);
			visit.standUp();
			run(2.5, resizing(strip, full), full.w / full.h);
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
			expect(apart(before - 1, before)).toBeLessThan(0.2);
			expect(apart(sat, sat + 1)).toBeLessThan(0.2);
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

// The player sits down on a phone, the host shrinking from the whole screen to the strip along the
// top, the table's panel rising under it to cover the strip's foot: the camera goes from where it
// was as the host set off to the strip's view as framed for the strip's shape, as the plaza moves it
// (`Director.shot(aspect, toward)`), and that view keeps the part over the panel all the way.
describe('sitting down under the table’s panel', () => {
	it.each([
		['Discord on a phone', 390, 677, 2],
		['a phone in portrait', 390, 844, 5],
		['a phone turned sideways', 844, 390, 9],
	] as const)('frames the strip over the panel from the move’s start on %s', (_, w, h, count) => {
		const crowd = crowdWith(count - 1);
		const plazaView: View = () => OVERVIEW;
		const director = createDirector(plazaView);
		const full: Size = { w, h };
		const strip: Size = { w, h: h * 0.3 };
		let host = full;
		const foot = () => ({
			foot: PANEL_TOP,
			width: host.w,
			home: { width: strip.w, height: strip.h },
		});
		const visit = createTableVisit(crowd, director, TABLES, plazaView, undefined, undefined, foot);
		const toward = strip.w / strip.h;
		let time = 0;
		const ends: Shot[] = [];
		const shots: Shot[] = [];
		visit.sitAt('games', 0);
		for (let t = 0; t < 4; t += DT) {
			const k = layoutEase(Math.min(1, t / LAYOUT_TIME));
			host = k === 1 ? strip : { w, h: full.h + (strip.h - full.h) * k };
			time += DT;
			crowd.step(DT, time);
			director.step(DT);
			shots.push(director.shot(host.w / host.h, toward));
			ends.push(director.view(toward));
		}
		expect(director.settled).toBe(true);
		// Where the move goes never moves, however tall the picture on the way: the part it keeps is
		// the strip's.
		for (const end of ends) expect(end).toEqual(ends[0]);
		const table = tableOf('games');
		expect(shots.at(-1)).toEqual(overFoot(wideView(table, partySeats(count), foot), foot)(toward));
	});
});

// The player sits down at the host's table on a phone, and the room's bots take the other seats as
// they hear of it, before the camera's first step: the camera goes there one way, as if they'd sat
// there already, rather than set off for the player's seat and the middle ones and step back for
// theirs, turning as it passed each seat.
describe('sitting down as the bots take their seats', () => {
	const sizes = [
		['Discord on a phone', 390, 677],
		['a phone in portrait', 390, 844],
		['a phone turned sideways', 844, 390],
	] as const;
	it.each(sizes.flatMap(([name, w, h]) => [2, 5, 9].map((count) => [name, w, h, count] as const)))(
		'goes there one way on %s at %i×%i with %i seated',
		(_, w, h, count) => {
			const seats = tableOf('games').seats.slice(1, count);
			/**
			 * The path of the camera as the player sits, with the bots seated before or after, and
			 * whether it's there after the first step, as with `lessMotion`.
			 */
			const path = (seatedFirst: boolean, lessMotion = false) => {
				const crowd = createCrowd({
					members: [
						{ design: PLAYER, ...PLAYER_START, wanders: false, gait: GAIT },
						// Strolling near the table, a few metres from their seats.
						...seats.map((seat) => ({
							design: PLAYER,
							x: seat.x,
							z: seat.z + 3,
							facing: 0,
							wanders: false,
							gait: GAIT,
						})),
					],
					grid: createPlazaGrid(),
					ground: groundHeight,
					random: createRandom(1),
					wander: false,
				});
				const takeSeats = (): void => {
					for (const [i, seat] of seats.entries()) crowd.sit(i + 1, seat);
				};
				const plazaView: View = () => OVERVIEW;
				const director = createDirector(plazaView, () => lessMotion);
				const full: Size = { w, h };
				const strip: Size = { w, h: h * 0.3 };
				let host = full;
				const canvas = () => ({
					foot: PANEL_TOP,
					top: BUTTONS,
					width: host.w,
					home: { width: strip.w, height: strip.h },
				});
				const visit = createTableVisit(
					crowd,
					director,
					TABLES,
					plazaView,
					undefined,
					undefined,
					canvas,
				);
				const toward = strip.w / strip.h;
				if (seatedFirst) takeSeats();
				visit.sitAt('games', 0);
				if (!seatedFirst) takeSeats();
				let time = 0;
				const shots: Shot[] = [];
				let there = false;
				for (let t = 0; t < 4; t += DT) {
					const k = layoutEase(Math.min(1, t / LAYOUT_TIME));
					host = k === 1 ? strip : { w, h: full.h + (strip.h - full.h) * k };
					time += DT;
					crowd.step(DT, time);
					visit.step(DT);
					director.step(DT);
					if (t === 0) there = director.settled && visit.settled;
					shots.push(director.shot(host.w / host.h, k < 1 ? toward : host.w / host.h));
				}
				expect(director.settled && visit.settled).toBe(true);
				return { shots, there };
			};
			const { shots } = path(false);
			// Shot for shot, as if they'd sat there before the player did.
			expect(shots).toEqual(path(true).shots);
			// With less motion, it cuts there, the bots framed with the player: nothing eases after.
			expect(path(false, true).there).toBe(true);
			// And one way: from one frame to the next, the camera's path turns by a few degrees at most.
			const turn = (a: Point, b: Point): number =>
				(Math.acos(
					Math.min(
						1,
						(a.x * b.x + a.y * b.y + a.z * b.z) /
							(Math.hypot(a.x, a.y, a.z) * Math.hypot(b.x, b.y, b.z)),
					),
				) *
					180) /
				Math.PI;
			let last: Point | undefined;
			let most = 0;
			for (let i = 1; i < shots.length; i++) {
				const p = cameraPosition(shots[i - 1] ?? OVERVIEW);
				const q = cameraPosition(shots[i] ?? OVERVIEW);
				const step = { x: q.x - p.x, y: q.y - p.y, z: q.z - p.z };
				// Under a millimetre, it has arrived: no way to turn.
				if (Math.hypot(step.x, step.y, step.z) < 1e-3) continue;
				if (last) most = Math.max(most, turn(last, step));
				last = step;
			}
			expect(most).toBeLessThan(5);
		},
	);
});

// The player gets up while the table's framing still eases to someone who just sat down, and sits
// again before the camera is back in the plaza: the move out reads the strip's view, which reads
// the framing, so the camera turns back from wherever it is.
describe('sitting down again on the way back to the plaza', () => {
	it.each([
		['the strip on a phone in portrait', 390, 253, 'wide'],
		['the band on a phone in portrait', 270, 100, 'band'],
		['the column on a computer at 1280×800', COLUMN, 800, 'column'],
	] as const)('turns back without a jump on %s', (_, width, height, kind) => {
		const table = tableOf('games');
		const seat = table.seats[6];
		if (!seat) throw new Error('no seat');
		const crowd = createCrowd({
			members: [
				{ design: PLAYER, ...PLAYER_START, wanders: false, gait: GAIT },
				{ design: PLAYER, x: seat.x, z: seat.z - 1.2, facing: 0, wanders: false, gait: GAIT },
			],
			grid: createPlazaGrid(),
			ground: groundHeight,
			random: createRandom(1),
			wander: false,
		});
		const plazaView: View = () => OVERVIEW;
		const director = createDirector(plazaView);
		const visit = createTableVisit(crowd, director, TABLES, plazaView);
		visit.setShape(shapeOf(kind));
		const aspect = width / height;
		let time = 0;
		const shots: Shot[] = [];
		const run = (seconds: number): void => {
			for (let t = 0; t < seconds; t += DT) {
				time += DT;
				crowd.step(DT, time);
				visit.step(DT);
				director.step(DT);
				shots.push(director.shot(aspect));
			}
		};

		visit.sitAt('games', 0);
		run(4);
		// Someone sits three seats out, and the framing eases out to them.
		crowd.sit(1, seat);
		run(0.2);
		expect(visit.settled).toBe(false);
		// The player gets up, and sits again before the camera is back in the plaza.
		visit.standUp();
		run(0.3);
		expect(director.settled).toBe(false);
		const before = director.shot(aspect);
		visit.sitAt('games', 0);
		const after = director.shot(aspect);
		const reset = shots.length;
		run(4);
		expect(director.settled && visit.settled).toBe(true);
		// And it ends framing the two of them, as it would have.
		const seats = framedSeats(
			table,
			framedRun(table, (s) => s === seat || s === table.seats[0]),
		);
		const view =
			kind === 'wide'
				? wideView(table, seats)
				: kind === 'band'
					? bandView(table, seats)
					: columnView(table, seats);
		expect(shots.at(-1)).toEqual(view(aspect));

		const gap = (a: Shot, b: Shot): number => {
			const p = cameraPosition(a);
			const q = cameraPosition(b);
			return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
		};
		// Sitting down again moves nothing on the frame it's asked: the camera turns back from where
		// it is, and its step across that frame is no longer than the move's others.
		expect(gap(before, after)).toBeLessThan(1e-9);
		const steps = shots.slice(1).map((shot, i) => gap(shots[i] ?? shot, shot));
		const across = steps[reset - 1] ?? 0;
		const others = Math.max(...steps.filter((_, i) => i !== reset - 1));
		expect(across).toBeLessThanOrEqual(others);
	});
});

// A window resized across the client's rule at a table: the plaza goes from the strip along the top
// to the column at the left, the host going from the strip to the column on the layout's move, while
// the camera moves from the wide strip's view to the column's, and back.
describe('the strip changing shape at a table', () => {
	it.each([
		['a 16:9 window', 1280, 720, 12],
		['a 16:10 window', 1440, 900, 12],
		['a big 16:9 window', 1920, 1080, 12],
		['a 16:10 window, with a party of four', 1440, 900, 4],
	] as const)('moves between the two strips without a jump on %s', (_, width, height, count) => {
		const crowd = crowdWith(count - 1);
		const plazaView: View = () => OVERVIEW;
		const director = createDirector(plazaView);
		const table = tableOf('games');
		const top: Size = { w: width, h: height * 0.3 };
		const column: Size = { w: COLUMN, h: height };
		let host = top;
		// The strip as wide as the host is now, as the plaza tells the visit.
		const strip = () => ({ width: host.w });
		const visit = createTableVisit(crowd, director, TABLES, plazaView, undefined, undefined, strip);
		let time = 0;
		const frames: { shot: Shot; aspect: number; host: Size }[] = [];
		const run = (seconds: number, at: (t: number) => Size = () => host): void => {
			for (let t = 0; t < seconds; t += DT) {
				host = at(t);
				time += DT;
				crowd.step(DT, time);
				visit.step(DT);
				director.step(DT);
				const aspect = host.w / host.h;
				frames.push({ shot: director.shot(aspect), aspect, host });
			}
		};
		const resizing =
			(from: Size, to: Size) =>
			(t: number): Size => {
				const k = layoutEase(Math.min(1, t / LAYOUT_TIME));
				return { w: from.w + (to.w - from.w) * k, h: from.h + (to.h - from.h) * k };
			};

		visit.sitAt('games', 0);
		run(4);
		expect(director.settled).toBe(true);
		const start = frames.length;
		visit.setShape(shapeOf('column'));
		run(3, resizing(top, column));
		expect(director.settled).toBe(true);
		const seats = partySeats(count);
		expect(frames.at(-1)?.shot).toEqual(columnView(table, seats)(column.w / column.h));
		visit.setShape(shapeOf('wide'));
		run(3, resizing(column, top));
		expect(director.settled).toBe(true);
		expect(frames.at(-1)?.shot).toEqual(wideView(table, seats, strip)(top.w / top.h));

		// Where the player, seated in the middle, shows on the host on each frame, in pixels.
		const seat = table.seats[0];
		if (!seat) throw new Error('no seat');
		const head = new Vector3();
		const camera = new PerspectiveCamera();
		const shown = frames.map(({ shot, aspect, host: { w, h } }) => {
			applyShot(camera, shot, aspect);
			head.set(seat.x, seat.height + 1, seat.z).project(camera);
			return { x: ((head.x + 1) / 2) * w, y: ((1 - head.y) / 2) * h };
		});
		// How wide a view the host shows on each frame, in metres where it aims.
		const across = frames.map(
			({ shot, aspect }) => 2 * shot.dist * Math.tan((shot.fov * Math.PI) / 360) * aspect,
		);
		// Whether every seat framed, someone seated there, shows on the host on each frame.
		const seen = frames.map(({ shot, aspect }) => {
			applyShot(camera, shot, aspect);
			return seats.every(({ x, height, z }) => {
				head.set(x, height + 0.6, z).project(camera);
				return Math.abs(head.x) < 1 && Math.abs(head.y) < 1;
			});
		});
		// How far the player moves on screen from one frame to the next.
		const step = (i: number): { x: number; y: number } => {
			const p = shown[i - 1];
			const q = shown[i];
			return p && q ? { x: q.x - p.x, y: q.y - p.y } : { x: 0, y: 0 };
		};
		let widens = 0;
		let moved = 0;
		let lurch = 0;
		for (let i = start; i < frames.length; i++) {
			const a = across[i - 1] ?? Number.NaN;
			const b = across[i] ?? Number.NaN;
			widens = Math.max(widens, Math.abs(Math.log(b / a)));
			const now = step(i);
			const before = step(i - 1);
			moved = Math.max(moved, Math.hypot(now.x, now.y));
			lurch = Math.max(lurch, Math.hypot(now.x - before.x, now.y - before.y));
		}
		// What the player sees, rather than where the camera stands: a refit keeps the width it shows
		// by opening its field of view, then by stepping back, so the camera changes pace where the
		// picture doesn't. A cut would halve the view in one frame, about 0.64 of its log, and leap
		// the player across the strip: here the view changes by a sixth a frame at most, fastest as
		// the host's shape does, which goes from about six times as wide as tall to about half as
		// wide, and the player's pace on screen by a few pixels. On its way, the strip passes from
		// the shapes that look from low to those that look from as high as the column (pitchOf), and
		// its view turns up as it goes: the player's pace changes by up to 2.2% of the host's shorter
		// side in a frame, where looking from low all the way it changed by under 1.7%. Nobody seated
		// at the table is ever cut off on the way.
		expect(widens).toBeLessThan(0.18);
		expect(moved).toBeLessThan(Math.min(width, height) / 12);
		expect(lurch).toBeLessThan(Math.min(width, height) / 40);
		for (let i = start; i < frames.length; i++) expect(seen[i], `frame ${i - start}`).toBe(true);
	});
});

// A game needing the screen's height on a phone: at its table, the client shrinks the strip along
// the top to a slim band, as wide as the screen less a side for the screen's buttons on each, on the
// layout's move, while the camera moves from the strip's view to the band's, and back as the game
// lets go.
describe('the strip shrinking to the band at a table', () => {
	it.each([
		['a phone in portrait', 390, 844, 12, 0],
		['a small phone in portrait', 360, 640, 12, 0],
		['a phone turned sideways', 844, 390, 12, 0],
		['a phone in portrait, with a party of four', 390, 844, 4, 0],
		['a small phone, with a party of four', 360, 640, 4, 0],
		// The table's panel over the strip's foot, its rounded top, as the client lays it on a phone.
		['a phone in portrait, under the panel', 390, 844, 12, PANEL_TOP],
		['Discord on a phone, under the panel', 390, 677, 12, PANEL_TOP],
		['a phone turned sideways, under the panel', 844, 390, 12, PANEL_TOP],
		['Discord on a phone, with a pair under the panel', 390, 677, 2, PANEL_TOP],
		['a small phone, with a party of four under the panel', 360, 640, 4, PANEL_TOP],
	] as const)(
		'moves between the strip and the band without a jump on %s',
		(_, width, height, count, panel) => {
			const crowd = crowdWith(count - 1);
			const plazaView: View = () => OVERVIEW;
			const director = createDirector(plazaView);
			const strip: Size = { w: width, h: height * 0.3 };
			const band: Size = { w: width - 120, h: 100 };
			let host = strip;
			const foot = () => ({
				foot: panel,
				width: host.w,
				home: { width: strip.w, height: strip.h },
			});
			const visit = createTableVisit(
				crowd,
				director,
				TABLES,
				plazaView,
				undefined,
				undefined,
				foot,
			);
			const table = tableOf('games');
			const seats = partySeats(count);
			let time = 0;
			const frames: { shot: Shot; aspect: number; host: Size }[] = [];
			const run = (seconds: number, at: (t: number) => Size = () => host): void => {
				for (let t = 0; t < seconds; t += DT) {
					host = at(t);
					time += DT;
					crowd.step(DT, time);
					director.step(DT);
					const aspect = host.w / host.h;
					frames.push({ shot: director.shot(aspect), aspect, host });
				}
			};
			const resizing =
				(from: Size, to: Size) =>
				(t: number): Size => {
					const k = layoutEase(Math.min(1, t / LAYOUT_TIME));
					return { w: from.w + (to.w - from.w) * k, h: from.h + (to.h - from.h) * k };
				};

			visit.sitAt('games', 0);
			run(4);
			expect(director.settled).toBe(true);
			const start = frames.length;
			visit.setShape({ kind: 'band' });
			run(3, resizing(strip, band));
			expect(director.settled).toBe(true);
			expect(frames.at(-1)?.shot).toEqual(bandView(table, seats)(band.w / band.h));
			visit.setShape({ kind: 'wide' });
			run(3, resizing(band, strip));
			expect(director.settled).toBe(true);
			expect(frames.at(-1)?.shot).toEqual(
				overFoot(wideView(table, seats, foot), foot)(strip.w / strip.h),
			);

			const camera = new PerspectiveCamera();
			const head = new Vector3();
			// Where each sitter framed shows on the host on each frame, in pixels, and whether they all do.
			const shown = frames.map(({ shot, aspect, host: { w, h } }) => {
				applyShot(camera, shot, aspect);
				return seats.map(({ x, height: y, z }) => {
					head.set(x, y + 0.6, z).project(camera);
					return {
						x: ((head.x + 1) / 2) * w,
						y: ((1 - head.y) / 2) * h,
						in: Math.abs(head.x) < 1 && Math.abs(head.y) < 1,
					};
				});
			});
			// How wide a view the host shows on each frame, in metres where it aims.
			const across = frames.map(
				({ shot, aspect }) => 2 * shot.dist * Math.tan((shot.fov * Math.PI) / 360) * aspect,
			);
			let widens = 0;
			let moved = 0;
			let lurch = 0;
			for (let i = start; i < frames.length; i++) {
				const a = across[i - 1] ?? Number.NaN;
				const b = across[i] ?? Number.NaN;
				widens = Math.max(widens, Math.abs(Math.log(b / a)));
				for (const [seat, now] of (shown[i] ?? []).entries()) {
					const p = shown[i - 1]?.[seat];
					const q = shown[i - 2]?.[seat];
					if (!p || !q) continue;
					const step = { x: now.x - p.x, y: now.y - p.y };
					const before = { x: p.x - q.x, y: p.y - q.y };
					moved = Math.max(moved, Math.hypot(step.x, step.y));
					lurch = Math.max(lurch, Math.hypot(step.x - before.x, step.y - before.y));
				}
				expect(
					shown[i]?.every((seat) => seat.in),
					`frame ${i - start}`,
				).toBe(true);
			}
			// The view changes by a few percent a frame, and each sitter on screen by a few pixels, their
			// pace by less: a cut would halve the view, or double it, in one frame, and leap them across
			// the band. Nobody seated at the table is ever cut off on the way.
			expect(widens).toBeLessThan(0.1);
			expect(moved).toBeLessThan(Math.min(width, height) / 12);
			expect(lurch).toBeLessThan(Math.min(width, height) / 60);
			// Nor does the camera itself change pace by more than a few centimetres from one frame to
			// the next: the strip's view framed for each shape the picture passes, rather than for the
			// strip as it's laid out, swung it by 40 cm a frame and back on a phone in portrait, while
			// those seated still moved one way on screen.
			const gap = (i: number): number => {
				const p = cameraPosition(frames[i - 1]?.shot ?? OVERVIEW);
				const q = cameraPosition(frames[i]?.shot ?? OVERVIEW);
				return Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
			};
			let jolt = 0;
			for (let i = start + 2; i < frames.length; i++)
				jolt = Math.max(jolt, Math.abs(gap(i) - gap(i - 1)));
			expect(jolt).toBeLessThan(0.15);
		},
	);
});

// A game asking for the screen's height on a phone, and letting it go, as the plaza aims: between
// the strip and the band (framesAhead), the camera goes from where it was as the host set off,
// held, to the new strip's view as framed for the host's new shape, rather than both refit to each
// shape the host passes, which turned its path back on a phone in portrait.
describe('the strip shrinking to the band and back, as the plaza aims', () => {
	it('frames ahead between the strip and the band, and refits to and from a computer’s column', () => {
		const [wide, band, column] = (['wide', 'band', 'column'] as const).map(shapeOf);
		if (!wide || !band || !column) throw new Error('no shape');
		expect(framesAhead(wide, band)).toBe(true);
		expect(framesAhead(band, wide)).toBe(true);
		expect(framesAhead(wide, column)).toBe(false);
		expect(framesAhead(column, band)).toBe(false);
		expect(framesAhead(wide, wide)).toBe(false);
	});

	it.each([
		['Discord on a phone', 390, 677, 2],
		['Discord on a phone', 390, 677, 5],
		['Discord on a phone', 390, 677, 9],
		['a phone in portrait', 390, 844, 2],
		['a phone in portrait', 390, 844, 5],
		['a phone in portrait', 390, 844, 12],
		['a phone turned sideways', 844, 390, 2],
		['a phone turned sideways', 844, 390, 5],
		['a phone turned sideways', 844, 390, 12],
	] as const)(
		'moves one way, both ways, on %s at %i×%i with %i seated',
		(_, width, height, count) => {
			const crowd = crowdWith(count - 1);
			const plazaView: View = () => OVERVIEW;
			const director = createDirector(plazaView);
			const strip: Size = { w: width, h: height * 0.3 };
			const band: Size = { w: width - 120, h: 100 };
			let host = strip;
			// The strip as the plaza tells the visit of it: the panel over its foot, the buttons over its
			// top, and the strip as it's laid out.
			const canvas = () => ({
				width: host.w,
				top: BUTTONS,
				foot: PANEL_TOP,
				home: { width: strip.w, height: strip.h },
			});
			const visit = createTableVisit(
				crowd,
				director,
				TABLES,
				plazaView,
				undefined,
				undefined,
				canvas,
			);
			const table = tableOf('games');
			const seats = partySeats(count);
			let time = 0;
			const frames: { shot: Shot; host: Size }[] = [];
			// As the plaza moves it: while the host moves to its new shape, on the page's clock, as far
			// along as the picture is (`pace`), to the new strip's view as framed for that shape.
			const run = (seconds: number, at: (t: number) => Size, to: Size, paced = false): void => {
				for (let t = 0; t < seconds; t += DT) {
					host = at(t);
					time += DT;
					crowd.step(DT, time);
					if (!paced) director.step(DT);
					else director.pace(t < LAYOUT_TIME ? layoutEase(t / LAYOUT_TIME) : 1);
					const aspect = host.w / host.h;
					frames.push({
						shot: director.shot(aspect, t < LAYOUT_TIME ? to.w / to.h : aspect),
						host,
					});
				}
			};
			const resizing =
				(from: Size, to: Size) =>
				(t: number): Size => {
					const k = layoutEase(Math.min(1, t / LAYOUT_TIME));
					return { w: from.w + (to.w - from.w) * k, h: from.h + (to.h - from.h) * k };
				};

			visit.sitAt('games', 0);
			run(4, () => strip, strip);
			expect(director.settled).toBe(true);
			const camera = new PerspectiveCamera();
			const head = new Vector3();
			for (const [from, to, kind] of [
				[strip, band, 'band'],
				[band, strip, 'wide'],
			] as const) {
				const start = frames.length;
				visit.setShape(shapeOf(kind));
				run(3, resizing(from, to), to, true);
				expect(director.settled).toBe(true);
				const end =
					kind === 'band'
						? bandView(table, seats)(to.w / to.h)
						: overFoot(wideView(table, seats, canvas), canvas)(to.w / to.h);
				expect(frames.at(-1)?.shot).toEqual(end);
				// Each step of the camera, and of where it aims, goes on the way the one before went, never
				// back: a step of under a millimetre counts for nothing.
				const turn = (a: number[], b: number[]): number =>
					(Math.acos(
						Math.max(
							-1,
							Math.min(
								1,
								(a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!) /
									(Math.hypot(...a) * Math.hypot(...b)),
							),
						),
					) *
						180) /
					Math.PI;
				const at = `${count} seated, ${width}×${height}, to the ${kind}`;
				for (const of of [(shot: Shot) => cameraPosition(shot), (shot: Shot) => shot.target]) {
					let last: number[] | undefined;
					for (let i = start; i < frames.length; i++) {
						const p = of(frames[i - 1]?.shot ?? end);
						const q = of(frames[i]?.shot ?? end);
						const step = [q.x - p.x, q.y - p.y, q.z - p.z];
						if (Math.hypot(...step) < 1e-3) continue;
						if (last) expect(turn(last, step), `${at}, frame ${i - start}`).toBeLessThan(5);
						last = step;
					}
				}
				// Those seated stay on screen, every one of them, and move one way on it, up or down, never
				// back more than a fraction of a pixel from as far as they went: on the camera's own blend,
				// which ran on after the picture had arrived, they went back by 2.4 to 5.5 px.
				const ys: number[] = [];
				for (let i = start; i < frames.length; i++) {
					const frame = frames[i];
					if (!frame) continue;
					applyShot(camera, frame.shot, frame.host.w / frame.host.h);
					const shown = seats.map(({ x, height: y, z }) =>
						head
							.set(x, y + 0.6, z)
							.clone()
							.project(camera),
					);
					for (const seen of shown)
						expect(Math.abs(seen.x) < 1 && Math.abs(seen.y) < 1, at).toBe(true);
					ys.push(((1 - (shown[0]?.y ?? 0)) / 2) * frame.host.h);
				}
				const way = Math.sign((ys.at(-1) ?? 0) - (ys[0] ?? 0));
				let furthest = ys[0] ?? 0;
				let back = 0;
				for (const y of ys) {
					furthest = way > 0 ? Math.max(furthest, y) : Math.min(furthest, y);
					back = Math.max(back, way * (furthest - y));
				}
				expect(back, at).toBeLessThan(0.5);
			}
		},
	);
});

// A party gathering at the table and breaking up, with the player seated in its middle: members
// walk in from a step behind their seats and sit, one a quarter of a second after another, so
// that each comes while the framing still eases to the one before, more come as others get up,
// and then most go. The table's views ease to frame those seated on the views' move.
describe('the framing as people sit down and get up at the table', () => {
	it.each([
		['the strip on a phone in portrait', 390, 844, 'wide'],
		['the strip on a phone turned sideways', 844, 390, 'wide'],
		['the band on a phone in portrait', 390, 844, 'band'],
		['the band on a small phone', 360, 640, 'band'],
		['the column on a computer at 1440×900', 1440, 900, 'column'],
		['the column on a computer at 1280×720', 1280, 720, 'column'],
	] as const)('eases with no jump on %s', (_, width, height, kind) => {
		const table = tableOf('games');
		const seats = table.seats.slice(1, 9);
		const crowd = createCrowd({
			members: [
				{ design: PLAYER, ...PLAYER_START, wanders: false, gait: GAIT },
				...seats.map((seat) => ({
					design: PLAYER,
					x: seat.x,
					z: seat.z - 1.2,
					facing: 0,
					wanders: false,
					gait: GAIT,
				})),
			],
			grid: createPlazaGrid(),
			ground: groundHeight,
			random: createRandom(1),
			wander: false,
		});
		const plazaView: View = () => OVERVIEW;
		const director = createDirector(plazaView);
		const visit = createTableVisit(crowd, director, TABLES, plazaView);
		visit.setShape(shapeOf(kind));
		// The strip along the top, 30% of the height; the band there, as wide as the screen less a
		// side for its buttons on each; or the column at the left, the screen's height.
		const host: Size =
			kind === 'wide'
				? { w: width, h: height * 0.3 }
				: kind === 'band'
					? { w: width - 120, h: 100 }
					: { w: COLUMN, h: height };
		const aspect = host.w / host.h;
		let time = 0;
		const frames: Shot[] = [];
		// Where each seated sitter shows on the host on each frame, in pixels, and whether they do.
		const seen: Map<number, { x: number; y: number; in: boolean }>[] = [];
		const camera = new PerspectiveCamera();
		const head = new Vector3();
		/** Runs `seconds`, doing what `cues` says at each time it gives, from the start. */
		const run = (seconds: number, cues: readonly (readonly [number, () => void])[] = []) => {
			for (let t = 0; t < seconds; t += DT) {
				for (const [when, act] of cues) if (Math.abs(t - when) < DT / 2) act();
				time += DT;
				crowd.step(DT, time);
				visit.step(DT);
				director.step(DT);
				const shot = director.shot(aspect);
				frames.push(shot);
				applyShot(camera, shot, aspect);
				const shown = new Map<number, { x: number; y: number; in: boolean }>();
				for (const avatar of crowd.avatars) {
					if (!avatar.seat || avatar.sit.value < 0.5) continue;
					head.set(avatar.seat.x, avatar.seat.height + 0.6, avatar.seat.z).project(camera);
					shown.set(avatar.id, {
						x: ((head.x + 1) / 2) * host.w,
						y: ((1 - head.y) / 2) * host.h,
						in: Math.abs(head.x) < 1 && Math.abs(head.y) < 1,
					});
				}
				seen.push(shown);
			}
		};
		const sit = (member: number) => () => {
			const seat = seats[member - 1];
			if (seat) crowd.sit(member, seat);
		};
		const stand = (member: number) => () => crowd.stand(member);

		visit.sitAt('games', 0);
		run(4);
		expect(director.settled).toBe(true);
		const start = frames.length;
		// Five come, a quarter of a second apart.
		run(4, [
			[0, sit(1)],
			[0.25, sit(2)],
			[0.5, sit(3)],
			[0.75, sit(4)],
			[1, sit(5)],
		]);
		// Three more come as two get up.
		run(4, [
			[0, sit(6)],
			[0.2, stand(5)],
			[0.4, sit(7)],
			[0.6, stand(3)],
			[0.8, sit(8)],
		]);
		const party = framedSeats(
			table,
			framedRun(table, (seat) => crowd.avatars.some((a) => a.seat === seat)),
		);
		expect(visit.settled).toBe(true);
		const view =
			kind === 'wide'
				? wideView(table, party)
				: kind === 'band'
					? bandView(table, party)
					: columnView(table, party);
		expect(frames.at(-1)).toEqual(view(aspect));
		// And all but one go, one after another.
		run(
			4,
			[1, 2, 4, 6, 7, 8].map((member, i) => [i * 0.3, stand(member)] as const),
		);
		expect(visit.settled).toBe(true);

		// How wide a view the host shows on each frame, in metres where it aims.
		const across = frames.map(
			(shot) => 2 * shot.dist * Math.tan((shot.fov * Math.PI) / 360) * aspect,
		);
		let widens = 0;
		let moved = 0;
		let lurch = 0;
		for (let i = start; i < frames.length; i++) {
			const a = across[i - 1] ?? Number.NaN;
			const b = across[i] ?? Number.NaN;
			widens = Math.max(widens, Math.abs(Math.log(b / a)));
			for (const [id, now] of seen[i] ?? []) {
				expect(now.in, `frame ${i - start}, ${id}`).toBe(true);
				const p = seen[i - 1]?.get(id);
				const q = seen[i - 2]?.get(id);
				if (!p || !q) continue;
				const step = { x: now.x - p.x, y: now.y - p.y };
				const before = { x: p.x - q.x, y: p.y - q.y };
				moved = Math.max(moved, Math.hypot(step.x, step.y));
				lurch = Math.max(lurch, Math.hypot(step.x - before.x, step.y - before.y));
			}
		}
		// The view changes by a few percent a frame, and each sitter on screen by a few pixels, their
		// pace by less, however the party comes and goes: a cut would leap them across the strip in
		// one frame, and a move set off again from rest would stop them dead. Nobody seated is ever
		// cut off.
		expect(widens).toBeLessThan(0.1);
		expect(moved).toBeLessThan(Math.min(width, height) / 12);
		expect(lurch).toBeLessThan(Math.min(width, height) / 60);
	});
});

// A sheet opening over the plaza on a phone held upright: the client shrinks the host into a box
// over it, the screen's inset inside its sides and top and over the sheet, on the layout's move,
// while the camera moves from the plaza view to the table's wide view, refit to the box under the
// row of the room's chip and the gear over its top, and back as the sheet closes and the box grows
// to the whole screen. The row covers 56 px of the screen's top, from its inset, and 44 of the box's.
describe('the plaza view handed to the table in the box over a sheet', () => {
	it.each([
		['a phone in portrait, under a short sheet', 390, 844, 400, 0],
		['a phone in portrait, under the tallest sheet', 390, 844, 700, 0],
		['a phone in portrait, with four seated', 390, 844, 400, 4],
		['a phone in portrait, with eleven seated, under the tallest sheet', 390, 844, 700, 11],
		['a small phone, under a short sheet', 375, 667, 300, 0],
		['a small phone, with six seated, under the tallest sheet', 375, 667, 523, 6],
	] as const)(
		'moves to the table and back without a jump on %s',
		(_, width, height, sheet, seated) => {
			const crowd = crowdWith(seated);
			const player = crowd.avatars[0];
			if (!player) throw new Error('no player');
			const follow = createFollowCamera();
			let plazaShot: Shot | undefined;
			const plazaView: View = (a) => (plazaShot ??= follow.update(0, player, a));
			const director = createDirector(plazaView);
			const table = tableOf('games');
			const full: Size = { w: width, h: height };
			// Its least height is 120 px under the row.
			const box: Size = { w: width - 24, h: Math.max(44 + 120, height - sheet - 24) };
			let host = full;
			// What the client says covers the host's top: the row, from the screen's top or the box's.
			let cover = 56;
			const visit = createTableVisit(crowd, director, TABLES, plazaView, undefined, () => ({
				height: host.h,
				top: cover,
			}));
			let time = 0;
			const frames: { shot: Shot; host: Size }[] = [];
			const run = (seconds: number, at: (t: number) => Size = () => host): void => {
				for (let t = 0; t < seconds; t += DT) {
					host = at(t);
					time += DT;
					crowd.step(DT, time);
					plazaShot = follow.update(DT, player, host.w / host.h);
					visit.step(DT);
					director.step(DT);
					frames.push({ shot: director.shot(host.w / host.h), host });
				}
			};
			const resizing =
				(from: Size, to: Size) =>
				(t: number): Size => {
					const k = layoutEase(Math.min(1, t / LAYOUT_TIME));
					return { w: from.w + (to.w - from.w) * k, h: from.h + (to.h - from.h) * k };
				};

			// Off to the plaza's west side, where the camera no longer looks as the overview.
			crowd.walkTo(0, -8, 4.6);
			run(6);
			const start = frames.length;
			visit.frameTable('games');
			cover = 44;
			run(2.5, resizing(full, box));
			expect(director.settled && visit.settled).toBe(true);
			expect(visit.table).toBeNull();
			const seats = framedSeats(
				table,
				framedRun(table, (seat) => crowd.avatars.some((a) => a.seat === seat)),
			);
			expect(frames.at(-1)?.shot).toEqual(
				boxView(table, seats, () => ({ height: box.h, top: 44 }))(box.w / box.h),
			);
			const back = frames.length;
			visit.frameTable(null);
			cover = 56;
			run(2.5, resizing(box, full));
			expect(director.settled).toBe(true);
			// Back in the plaza, it looks where the follow camera does.
			expect(frames.at(-1)?.shot).toEqual(plazaShot);

			const where = (i: number) => cameraPosition(frames[i]?.shot ?? OVERVIEW);
			const apart = (i: number, j: number): number => {
				const a = where(i);
				const b = where(j);
				return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
			};
			// How wide a view the host shows on each frame, in metres where it aims, and by how much of
			// itself that changes from the frame before.
			const across = frames.map(
				({ shot, host: { w, h } }) =>
					2 * shot.dist * Math.tan((shot.fov * Math.PI) / 360) * (w / h),
			);
			const rate = (i: number): number => Math.log((across[i] ?? 1) / (across[i - 1] ?? 1));
			let widens = 0;
			let lurch = 0;
			for (let i = start + 1; i < frames.length; i++) {
				widens = Math.max(widens, Math.abs(rate(i)));
				lurch = Math.max(lurch, Math.abs(rate(i) - rate(i - 1)));
			}
			// Each move sets off from where the camera looked: a step of centimetres. Then what the
			// player sees rather than where the camera stands, as for the strip's shapes: a refit keeps
			// the table's width by stepping back on a host still tall, so the camera changes pace where
			// the picture doesn't. What the box shows widens or narrows by a few percent a frame, where
			// a cut would halve it at once, and that pace changes by less still.
			expect(apart(start - 1, start)).toBeLessThan(0.2);
			expect(apart(back - 1, back)).toBeLessThan(0.2);
			expect(widens).toBeLessThan(0.1);
			expect(lurch).toBeLessThan(0.08);
		},
	);
});
