import { describe, expect, it } from 'vitest';
import { PLAYER_START } from './avatars/avatars';
import { createCrowd, type Member } from './avatars/crowd';
import { PLAYER } from './avatars/design';
import { createDirector, type View } from './camera/director';
import { framedRun, framedSeats } from './camera/framing';
import { bandView, besideView, spaceBeside, stripView } from './camera/strip';
import { createPlazaGrid, groundHeight } from './nav/walkable';
import { createRandom } from './random';
import { tableNear } from './reach';
import { TABLES, tableOf } from './tables';
import { createTableVisit } from './tableVisit';

const DT = 1 / 30;
const GAIT = { speed: 2.6, cadence: 13 };

// The strip along the top, the slim band there, and the whole canvas beside a game's column
// centered over it.
const WIDE = { kind: 'wide' } as const;
const BAND = { kind: 'band' } as const;
const BESIDE = { kind: 'beside', column: 560 } as const;

const plazaView: View = () => ({
	az: 90,
	el: 30,
	dist: 15,
	fov: 44,
	target: { x: 0, y: 0, z: 0 },
	shift: [0, 0],
});

/**
 * A visit, where those of the crowd's avatars `givesUp` names give their seat up to the player, and
 * with `lessMotion`, the player asks for less motion.
 */
function visitOf(members: readonly Member[], givesUp: readonly number[] = [], lessMotion = false) {
	const crowd = createCrowd({
		members,
		grid: createPlazaGrid(),
		ground: groundHeight,
		random: createRandom(1),
		wander: false,
	});
	const director = createDirector(plazaView, () => lessMotion);
	const visit = createTableVisit(
		crowd,
		director,
		TABLES,
		plazaView,
		() => 1440,
		(avatar) => givesUp.includes(avatar),
	);
	let time = 0;
	// As the plaza steps them on each frame: the crowd, who sits where; then the framing; then the
	// camera.
	const run = (seconds: number): void => {
		for (let t = 0; t < seconds; t += DT) {
			time += DT;
			crowd.step(DT, time);
			visit.step(DT);
			director.step(DT);
		}
	};
	return { crowd, director, visit, run, player: crowd.avatars[0] };
}

const playerAt = (x: number, z: number): Member => ({
	design: PLAYER,
	x,
	z,
	facing: 0,
	wanders: false,
	gait: GAIT,
});

describe('createTableVisit', () => {
	it('sits the player at the best framed free seat, and frames the table', () => {
		const { director, visit, run, player } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('games');
		expect(visit.table).toBe('games');
		expect(director.view).not.toBe(plazaView);
		run(10);
		expect(player?.seat).toBe(tableOf('games').seats[0]);
		expect(player?.sit.value).toBeCloseTo(1, 2);
		expect(director.settled).toBe(true);
	});

	it('stands the player up where they sit, and frames the plaza again', () => {
		const { director, visit, run, player } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('games');
		run(10);
		const seat = player?.seat;
		visit.standUp();
		expect(visit.table).toBeNull();
		expect(director.view).toBe(plazaView);
		run(3);
		expect(player?.sit.value).toBeCloseTo(0, 2);
		expect(player?.x).toBeCloseTo(seat?.x ?? NaN, 1);
		expect(player?.z).toBeCloseTo(seat?.z ?? NaN, 1);
	});

	it('stops the player where they are when they stand up on the way', () => {
		const { visit, run, player } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('games');
		run(0.5);
		visit.standUp();
		const x = player?.x ?? NaN;
		const z = player?.z ?? NaN;
		run(2);
		expect(player?.seat).toBeNull();
		expect(Math.hypot((player?.x ?? 0) - x, (player?.z ?? 0) - z)).toBeLessThan(0.2);
	});

	it('passes over a seat someone else has taken', () => {
		const [best, next] = tableOf('games').seats;
		const { crowd, visit, run, player } = visitOf([
			playerAt(PLAYER_START.x, PLAYER_START.z),
			playerAt(-4, 2.5),
		]);
		if (best) crowd.sit(1, best);
		run(5);
		visit.sitAt('games');
		run(10);
		expect(player?.seat).toBe(next);
	});

	it('moves the player to another free seat when someone sits in theirs too', () => {
		const [best, next, third] = tableOf('games').seats;
		const { crowd, director, visit, run, player } = visitOf([
			playerAt(PLAYER_START.x, PLAYER_START.z),
			playerAt(-4, 2.5),
			playerAt(-3, 3),
		]);
		visit.sitAt('games');
		run(10);
		expect(player?.seat).toBe(best);
		// Two members come: one takes the next seat, the other the player's.
		if (next) crowd.sit(2, next);
		if (best) crowd.sit(1, best);
		visit.changeSeat();
		run(10);
		expect(player?.seat).toBe(third);
		expect(player?.sit.value).toBeCloseTo(1, 2);
		expect(visit.table).toBe('games');
		expect(director.view).not.toBe(plazaView);
	});

	it('stands the player by the table when no other seat is free', () => {
		const table = tableOf('games');
		const others = table.seats.map((_, i) => playerAt(-3 + i * 0.6, 7.5));
		const { crowd, visit, run, player } = visitOf([
			playerAt(PLAYER_START.x, PLAYER_START.z),
			...others,
		]);
		visit.sitAt('games');
		run(10);
		const mine = player?.seat;
		// A member in each other seat, and one more in the player's.
		let member = 1;
		for (const seat of table.seats) if (seat !== mine) crowd.sit(member++, seat);
		if (mine) crowd.sit(member, mine);
		visit.changeSeat();
		run(10);
		expect(player?.seat).toBeNull();
		expect(player?.sit.value).toBeCloseTo(0, 2);
		expect(tableNear(TABLES, player?.x ?? 0, player?.z ?? 0)).toBe('games');
	});

	it('sits the player at a full table in the worst framed seat of one who gives it up', () => {
		const seats = tableOf('games').seats;
		const others = seats.map((_, i) => playerAt(-3 + i * 0.6, 7.5));
		// The last two seated give their seats up, as a room's bots do.
		const giving = [seats.length - 1, seats.length];
		const { crowd, visit, run, player } = visitOf(
			[playerAt(PLAYER_START.x, PLAYER_START.z), ...others],
			giving,
		);
		for (const [i, seat] of seats.entries()) crowd.sit(i + 1, seat);
		run(10);
		visit.sitAt('games');
		run(10);
		expect(player?.seat).toBe(seats.at(-1));
		expect(player?.sit.value).toBeCloseTo(1, 2);
	});

	it('moves the player to the seat of one who gives it up when a member keeps theirs', () => {
		const table = tableOf('games');
		const others = table.seats.map((_, i) => playerAt(-3 + i * 0.6, 7.5));
		const { crowd, visit, run, player } = visitOf(
			[playerAt(PLAYER_START.x, PLAYER_START.z), ...others],
			[1],
		);
		visit.sitAt('games');
		run(10);
		const mine = player?.seat;
		// A member who gives up their seat in one, and others in the rest, the player's included.
		let member = 1;
		for (const seat of table.seats) if (seat !== mine) crowd.sit(member++, seat);
		if (mine) crowd.sit(member, mine);
		visit.changeSeat();
		run(10);
		expect(player?.seat).toBe(crowd.find(1)?.seat);
		expect(player?.seat).not.toBe(mine);
	});

	it('changes no seat when the player sits nowhere', () => {
		const { visit, run, player } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.changeSeat();
		run(1);
		expect(player?.seat).toBeNull();
		expect(player?.x).toBe(PLAYER_START.x);
	});

	it('sits the player at the seat they are given, even one a member holds', () => {
		const seats = tableOf('games').seats;
		// The member just behind the seat, so that they sit down well before the player gets there.
		const { crowd, director, visit, run, player } = visitOf([
			playerAt(PLAYER_START.x, PLAYER_START.z),
			playerAt(seats[3]?.x ?? 0, (seats[3]?.z ?? 0) - 1.2),
		]);
		if (seats[3]) crowd.sit(1, seats[3]);
		visit.sitAt('games', 3);
		expect(director.view).not.toBe(plazaView);
		run(10);
		expect(player?.seat).toBe(seats[3]);
		expect(player?.sit.value).toBeCloseTo(1, 2);
	});

	it('moves the player at the table to the seat they are given, the camera staying', () => {
		const seats = tableOf('games').seats;
		const { director, visit, run, player } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('games');
		run(10);
		expect(player?.seat).toBe(seats[0]);
		const strip = director.view;
		visit.sitAt('games', 2);
		expect(director.view).toBe(strip);
		run(10);
		expect(player?.seat).toBe(seats[2]);
		expect(player?.sit.value).toBeCloseTo(1, 2);
		expect(visit.table).toBe('games');
	});

	it('leaves the player where they sit when given that seat again, or no seat', () => {
		const seats = tableOf('games').seats;
		const { visit, run, player } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('games', 1);
		run(10);
		visit.sitAt('games', 1);
		visit.sitAt('games');
		run(1);
		expect(player?.seat).toBe(seats[1]);
		expect(player?.sit.value).toBeCloseTo(1, 2);
	});

	it('stands the player by the table when given a seat past its seats', () => {
		const { director, visit, run, player } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('games', tableOf('games').seats.length);
		expect(visit.table).toBe('games');
		expect(director.view).not.toBe(plazaView);
		run(10);
		expect(player?.seat).toBeNull();
		expect(tableNear(TABLES, player?.x ?? 0, player?.z ?? 0)).toBe('games');
	});

	it('moves the camera in close at the table, and back to its strip, the player staying', () => {
		const { director, visit, run, player } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('games');
		run(10);
		const strip = director.view;
		const close: View = () => ({ ...plazaView(1), dist: 4 });
		visit.closeUp(close, 5);
		expect(director.view).toBe(close);
		run(3);
		visit.closeUp(null, 1);
		expect(director.view).toBe(strip);
		expect(visit.table).toBe('games');
		expect(player?.seat).toBe(tableOf('games').seats[0]);
	});

	it('frames the table for the strip’s shape, from the sit on', () => {
		const wide = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		const beside = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		beside.visit.setShape(BESIDE);
		wide.visit.sitAt('games');
		beside.visit.sitAt('games');
		expect(beside.director.view).not.toBe(wide.director.view);
		wide.run(10);
		beside.run(10);
		expect(beside.director.settled).toBe(true);
		// The view beside a game frames the seats from higher, in the space left of its column: on a
		// canvas 1440 pixels wide, its left 440, whose middle is 500 pixels left of the canvas's.
		const [w, b] = [wide.director.shot(1.6), beside.director.shot(1.6)];
		expect(b.el).toBeGreaterThan(w.el);
		expect(b.shift[0]).toBeCloseTo(-1000 / 1440, 6);
	});

	it('frames the table beside the column on the canvas as it is now', () => {
		let width = 1440;
		const crowd = createCrowd({
			members: [playerAt(PLAYER_START.x, PLAYER_START.z)],
			grid: createPlazaGrid(),
			ground: groundHeight,
			random: createRandom(1),
			wander: false,
		});
		const director = createDirector(plazaView);
		const visit = createTableVisit(crowd, director, TABLES, plazaView, () => width);
		visit.setShape(BESIDE);
		visit.sitAt('games');
		for (let t = 0; t < 10; t += DT) director.step(DT);
		expect(director.shot(1.6).shift[0]).toBeCloseTo(440 / 1440 - 1, 6);
		width = 1280;
		expect(director.shot(1280 / 800).shift[0]).toBeCloseTo(360 / 1280 - 1, 6);
	});

	it('frames the table in the space a game leaves as its width changes, with no move', () => {
		let width = 1440;
		const crowd = createCrowd({
			members: [playerAt(PLAYER_START.x, PLAYER_START.z)],
			grid: createPlazaGrid(),
			ground: groundHeight,
			random: createRandom(1),
			wander: false,
		});
		const director = createDirector(plazaView);
		const visit = createTableVisit(crowd, director, TABLES, plazaView, () => width);
		visit.setShape({ kind: 'beside', column: 840 });
		visit.sitAt('games');
		for (let t = 0; t < 10; t += DT) director.step(DT);
		const view = director.view;
		expect(director.shot(1440 / 900).shift[0]).toBeCloseTo(300 / 1440 - 1, 6);
		// The window resized wider, the game with it.
		width = 1920;
		visit.setShape({ kind: 'beside', column: 1152 });
		expect(director.view).toBe(view);
		expect(director.settled).toBe(true);
		expect(director.shot(1920 / 1080).shift[0]).toBeCloseTo(384 / 1920 - 1, 6);
	});

	it('moves the camera from one strip to the other as the strip changes shape, and back', () => {
		const { director, visit, run } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('games');
		run(10);
		const wide = director.view;
		visit.setShape(BESIDE);
		const beside = director.view;
		expect(beside).not.toBe(wide);
		expect(director.settled).toBe(false);
		run(3);
		expect(director.settled).toBe(true);
		// The same shape again moves nothing.
		visit.setShape(BESIDE);
		expect(director.settled).toBe(true);
		visit.setShape(WIDE);
		expect(director.view).toBe(wide);
		run(3);
		visit.setShape(BESIDE);
		expect(director.view).toBe(beside);
	});

	it('moves the camera from the strip to the band and back, as a game needs the height', () => {
		const { director, visit, run } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('games');
		run(10);
		const wide = director.view;
		visit.setShape(BAND);
		const band = director.view;
		expect(band).not.toBe(wide);
		run(3);
		expect(director.settled).toBe(true);
		// The band frames the faces of those seated, closer than the strip's wide shot of the table.
		expect(director.shot(270 / 100).dist).toBeLessThan(wide(270 / 100).dist);
		visit.setShape(WIDE);
		expect(director.view).toBe(wide);
		run(3);
		visit.setShape(BAND);
		expect(director.view).toBe(band);
	});

	it('sits the player at a table framed for the band, if that’s the strip’s shape', () => {
		const wide = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		const band = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		band.visit.setShape(BAND);
		wide.visit.sitAt('games');
		band.visit.sitAt('games');
		expect(band.director.view).not.toBe(wide.director.view);
		band.run(10);
		expect(band.director.settled).toBe(true);
	});

	it('stays in close as the strip changes shape, and comes back to the new one', () => {
		const { director, visit, run } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('games');
		run(10);
		const wide = director.view;
		const close: View = () => ({ ...plazaView(1), dist: 4 });
		visit.closeUp(close, 5);
		visit.setShape(BESIDE);
		expect(director.view).toBe(close);
		run(3);
		visit.closeUp(null, 1);
		expect(director.view).not.toBe(wide);
		expect(director.view).not.toBe(close);
		visit.setShape(WIDE);
		expect(director.view).toBe(wide);
	});

	it('with less motion, takes the camera to the strip, the band and the plaza at once', () => {
		const { director, visit, run } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)], [], true);
		visit.sitAt('games');
		// Framing the player's seat already, as they walk there.
		expect(director.settled).toBe(true);
		expect(visit.settled).toBe(true);
		const strip = director.shot(390 / 253);
		run(10);
		expect(director.shot(390 / 253)).toEqual(strip);
		visit.setShape(BAND);
		expect(director.settled).toBe(true);
		expect(director.shot(270 / 100)).toEqual(director.view(270 / 100));
		expect(director.shot(270 / 100)).not.toEqual(strip);
		visit.setShape(WIDE);
		expect(director.shot(390 / 253)).toEqual(strip);
		visit.standUp();
		expect(director.settled).toBe(true);
		expect(director.shot(1.6)).toEqual(plazaView(1.6));
	});

	it('moves no camera as the strip changes shape away from a table', () => {
		const { director, visit } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.setShape(BESIDE);
		expect(director.view).toBe(plazaView);
		expect(director.settled).toBe(true);
	});

	it('moves no camera in close away from a table', () => {
		const { director, visit } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.closeUp(() => plazaView(1), 1);
		visit.closeUp(null, 1);
		expect(director.view).toBe(plazaView);
		expect(director.settled).toBe(true);
	});

	it('frames the seats taken and the table’s middle, from the sit on', () => {
		const table = tableOf('games');
		// Four members already seated in the four best framed seats.
		const { crowd, director, visit, run } = visitOf([
			playerAt(PLAYER_START.x, PLAYER_START.z),
			...[0, 1, 2, 3].map(() => playerAt(-4, 2.5)),
		]);
		for (const [i, seat] of table.seats.slice(0, 4).entries())
			crowd.place(i + 1, seat.x, seat.z, seat);
		visit.sitAt('games');
		// Framed for the player's seat as they set off for it: the camera moves to it once.
		expect(visit.settled).toBe(true);
		const five = table.seats.slice(0, 5);
		const seats = framedSeats(
			table,
			framedRun(table, (seat) => five.includes(seat)),
		);
		expect(seats).toHaveLength(5);
		run(10);
		expect(director.settled).toBe(true);
		expect(director.shot(390 / 253)).toEqual(stripView(table, seats)(390 / 253));
	});

	it.each([
		['the strip', WIDE, 390 / 253],
		['the band', BAND, 270 / 100],
		['beside a game', BESIDE, 1440 / 900],
	] as const)(
		'eases %s to frame whoever sits down, and back as they get up',
		(_, shape, aspect) => {
			const table = tableOf('games');
			const { crowd, director, visit, run } = visitOf([
				playerAt(PLAYER_START.x, PLAYER_START.z),
				playerAt(-4, 2.5),
			]);
			visit.setShape(shape);
			visit.sitAt('games');
			run(10);
			const framing = (places: readonly number[]) => {
				const seats = framedSeats(
					table,
					framedRun(table, (seat) => places.some((place) => table.seats[place] === seat)),
				);
				if (shape.kind === 'wide') return stripView(table, seats);
				if (shape.kind === 'band') return bandView(table, seats);
				return besideView(table, () => spaceBeside(1440, BESIDE.column), seats);
			};
			const alone = director.shot(aspect);
			expect(alone).toEqual(framing([0])(aspect));
			// A member sits three seats out: the framing eases out to them, the camera's view staying.
			const view = director.view;
			const seat = table.seats[6];
			if (seat) crowd.sit(1, seat);
			run(DT);
			expect(visit.settled).toBe(false);
			expect(director.view).toBe(view);
			run(10);
			expect(visit.settled).toBe(true);
			expect(director.shot(aspect)).toEqual(framing([0, 6])(aspect));
			expect(director.shot(aspect).dist).toBeGreaterThan(alone.dist);
			// And back in as they get up.
			crowd.stand(1);
			run(10);
			expect(director.shot(aspect)).toEqual(alone);
		},
	);

	it('stays in close as someone sits down, and comes back to who sits there', () => {
		const table = tableOf('games');
		const { crowd, director, visit, run } = visitOf([
			playerAt(PLAYER_START.x, PLAYER_START.z),
			playerAt(-4, 2.5),
		]);
		visit.sitAt('games');
		run(10);
		const close: View = () => ({ ...plazaView(1), dist: 4 });
		visit.closeUp(close, 5);
		const seat = table.seats[4];
		if (seat) crowd.sit(1, seat);
		run(3);
		expect(director.view).toBe(close);
		visit.closeUp(null, 1);
		run(10);
		const seats = framedSeats(
			table,
			framedRun(table, (s) => s === seat || s === table.seats[0]),
		);
		expect(director.shot(1.6)).toEqual(stripView(table, seats)(1.6));
	});

	it('does nothing to stand up from when the player sits nowhere', () => {
		const { director, visit } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.standUp();
		expect(director.view).toBe(plazaView);
		expect(director.settled).toBe(true);
	});

	it('looks at the table from the plaza, the player staying, and back at the plaza', () => {
		const table = tableOf('games');
		const { director, visit, run, player } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.frameTable('games');
		expect(visit.framed).toBe('games');
		expect(visit.table).toBeNull();
		expect(director.view).not.toBe(plazaView);
		run(10);
		expect(director.settled && visit.settled).toBe(true);
		// The table's wide strip, of its middle with nobody seated, refit to a box's shape.
		const seats = framedSeats(
			table,
			framedRun(table, () => false),
		);
		expect(director.shot(366 / 400)).toEqual(stripView(table, seats)(366 / 400));
		expect(player?.seat).toBeNull();
		expect(player?.x).toBeCloseTo(PLAYER_START.x, 6);
		expect(player?.z).toBeCloseTo(PLAYER_START.z, 6);
		visit.frameTable(null);
		expect(visit.framed).toBeNull();
		expect(director.view).toBe(plazaView);
		run(10);
		expect(director.shot(1.6)).toEqual(plazaView(1.6));
	});

	it('frames whoever sits down at the table it looks at from the plaza, easing there', () => {
		const table = tableOf('games');
		const { crowd, director, visit, run } = visitOf([
			playerAt(PLAYER_START.x, PLAYER_START.z),
			playerAt(-4, 2.5),
		]);
		visit.frameTable('games');
		run(10);
		const view = director.view;
		const seat = table.seats[6];
		if (seat) crowd.sit(1, seat);
		run(DT);
		expect(visit.settled).toBe(false);
		expect(director.view).toBe(view);
		run(10);
		expect(visit.settled).toBe(true);
		const seats = framedSeats(
			table,
			framedRun(table, (s) => s === seat),
		);
		expect(director.shot(366 / 300)).toEqual(stripView(table, seats)(366 / 300));
	});

	it('keeps the strip at a table, and looks at the table it was told once the player stands up', () => {
		const { director, visit, run } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.setShape(BAND);
		visit.sitAt('games');
		run(10);
		const band = director.view;
		visit.frameTable('games');
		expect(director.view).toBe(band);
		visit.standUp();
		expect(director.view).not.toBe(band);
		expect(director.view).not.toBe(plazaView);
		visit.frameTable(null);
		expect(director.view).toBe(plazaView);
	});

	it('eases the framing as the player sits at the table it looks at, rather than cut it', () => {
		const { director, visit, run } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.frameTable('games');
		run(10);
		const before = director.shot(390 / 253);
		visit.sitAt('games', 6);
		// The camera looks at the same wide strip: nothing moves on the frame the player sits.
		expect(director.shot(390 / 253)).toEqual(before);
		expect(visit.settled).toBe(false);
		run(10);
		expect(visit.settled).toBe(true);
	});

	it('with less motion, looks at the table and back at the plaza at once', () => {
		const { director, visit } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)], [], true);
		visit.frameTable('games');
		expect(director.settled && visit.settled).toBe(true);
		expect(director.shot(366 / 400)).toEqual(director.view(366 / 400));
		visit.frameTable(null);
		expect(director.settled).toBe(true);
		expect(director.shot(1.6)).toEqual(plazaView(1.6));
	});
});
