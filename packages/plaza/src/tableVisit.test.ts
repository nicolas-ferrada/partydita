import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_START } from './avatars/avatars';
import { NAME_HEIGHT } from './avatars/body';
import { createCrowd, type Member } from './avatars/crowd';
import { PLAYER } from './avatars/design';
import { boxView } from './camera/box';
import { createDirector, type View } from './camera/director';
import { framedRun, framedSeats } from './camera/framing';
import { bandView, columnView, wideView } from './camera/strip';
import { NAME_SIZE, nameTall } from './labels';
import { stackNames } from './nameStack';
import { createPlazaGrid, groundHeight } from './nav/walkable';
import { createRandom } from './random';
import { tableNear } from './reach';
import { applyShot } from './shot';
import { TABLES, tableOf } from './tables';
import { createTableVisit } from './tableVisit';

const DT = 1 / 30;
const GAIT = { speed: 2.6, cadence: 13 };

// The strip along the top, the slim band there, and the column at the left of a computer's screen.
const WIDE = { kind: 'wide' } as const;
const BAND = { kind: 'band' } as const;
const COLUMN = { kind: 'column' } as const;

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
	const visit = createTableVisit(crowd, director, TABLES, plazaView, (avatar) =>
		givesUp.includes(avatar),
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
		const column = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		column.visit.setShape(COLUMN);
		wide.visit.sitAt('games');
		column.visit.sitAt('games');
		expect(column.director.view).not.toBe(wide.director.view);
		wide.run(10);
		column.run(10);
		expect(column.director.settled).toBe(true);
		// The column frames the seats over its whole canvas, and from higher than a strip as wide as a
		// phone's turned sideways, which leaves room over them for the names.
		const [w, c] = [wide.director.shot(844 / 117), column.director.shot(0.5)];
		expect(c.el).toBeGreaterThan(w.el);
		expect(c.shift).toEqual([0, 0]);
		expect(w.shift[1]).toBeLessThan(0);
	});

	it('moves the camera from one strip to the other as the strip changes shape, and back', () => {
		const { director, visit, run } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('games');
		run(10);
		const wide = director.view;
		visit.setShape(COLUMN);
		const column = director.view;
		expect(column).not.toBe(wide);
		expect(director.settled).toBe(false);
		run(3);
		expect(director.settled).toBe(true);
		// The same shape again moves nothing.
		visit.setShape(COLUMN);
		expect(director.settled).toBe(true);
		visit.setShape(WIDE);
		expect(director.view).toBe(wide);
		run(3);
		visit.setShape(COLUMN);
		expect(director.view).toBe(column);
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
		visit.setShape(COLUMN);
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
		visit.setShape(COLUMN);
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
		expect(director.shot(390 / 253)).toEqual(wideView(table, seats)(390 / 253));
	});

	it.each([
		['the strip', WIDE, 390 / 253],
		['the band', BAND, 270 / 100],
		['the column', COLUMN, 360 / 900],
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
				if (shape.kind === 'wide') return wideView(table, seats);
				if (shape.kind === 'band') return bandView(table, seats);
				return columnView(table, seats);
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
		expect(director.shot(1.6)).toEqual(wideView(table, seats)(1.6));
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
		expect(director.shot(366 / 400)).toEqual(wideView(table, seats)(366 / 400));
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
		expect(director.shot(366 / 300)).toEqual(wideView(table, seats)(366 / 300));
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

	it.each([366, 351])(
		'looks at a full table from the plaza in a box %i px wide with every name clear of what covers its top',
		(width) => {
			const table = tableOf('games');
			// The player in the plaza, and twelve members seated, as a full room's bots are.
			const members = table.seats.map((seat) => playerAt(seat.x, seat.z));
			const crowd = createCrowd({
				members: [playerAt(PLAYER_START.x, PLAYER_START.z), ...members],
				grid: createPlazaGrid(),
				ground: groundHeight,
				random: createRandom(1),
				wander: false,
			});
			for (const [i, seat] of table.seats.entries()) crowd.place(i + 1, seat.x, seat.z, seat);
			// The row of the room's chip and the gear over the box's top, 44 px, and the box from its
			// least height, 120 px under that row, to what a short sheet leaves it.
			const cover = 44;
			for (const height of [cover + 120, 220, 340]) {
				const director = createDirector(plazaView);
				const visit = createTableVisit(crowd, director, TABLES, plazaView, undefined, () => ({
					height,
					top: cover,
				}));
				visit.frameTable('games');
				for (let t = 0; t < 10; t += DT) {
					visit.step(DT);
					director.step(DT);
				}
				const camera = new PerspectiveCamera();
				applyShot(camera, director.shot(width / height), width / height);
				const toPixels = (x: number, y: number, z: number) => {
					const p = new Vector3(x, y, z).project(camera);
					return { x: ((p.x + 1) / 2) * width, y: ((1 - p.y) / 2) * height };
				};
				// The names of a room of twelve as the page sets them, in CSS pixels.
				const widths = [37, 31, 41, 41, 28, 69, 64, 63, 47, 38, 78, 51];
				const tags = table.seats.map((seat, key) => ({
					key,
					...toPixels(seat.x, seat.height + NAME_HEIGHT, seat.z),
					width: widths[key] ?? 0,
				}));
				const tall = nameTall(NAME_SIZE);
				// As the plaza stacks them in the box, under what covers its top.
				const placed = stackNames(tags, { left: 0, right: width, top: cover, height: tall });
				for (const tag of tags) {
					const at = `${width}×${height}, seat ${tag.key}`;
					const name = placed.get(tag.key);
					expect(name?.width, at).toBe(tag.width);
					expect((name?.y ?? 0) - tall, at).toBeGreaterThanOrEqual(cover - 1e-6);
				}
				// And every face in the box, under its names.
				for (const seat of table.seats) {
					const face = toPixels(seat.x, seat.height + 0.3, seat.z);
					expect(face.y, `${width}×${height}`).toBeLessThan(height);
					expect(face.y, `${width}×${height}`).toBeGreaterThan(cover);
				}
			}
		},
	);

	it('eases the box’s view as what covers its top changes, taking it as it is as it sets off', () => {
		const table = tableOf('games');
		const crowd = createCrowd({
			members: [playerAt(PLAYER_START.x, PLAYER_START.z)],
			grid: createPlazaGrid(),
			ground: groundHeight,
			random: createRandom(1),
			wander: false,
		});
		const director = createDirector(plazaView);
		// The row of the chip and the gear over the screen's top, then over the box's.
		let top = 56;
		const visit = createTableVisit(crowd, director, TABLES, plazaView, undefined, () => ({
			height: 200,
			top,
		}));
		const seats = framedSeats(
			table,
			framedRun(table, () => false),
		);
		const under = (cover: number) => boxView(table, seats, () => ({ height: 200, top: cover }));
		const step = (): void => {
			visit.step(DT);
			director.step(DT);
		};
		visit.frameTable('games');
		top = 44;
		step();
		expect(visit.covered).toBe(44);
		for (let t = 0; t < 10; t += DT) step();
		expect(director.settled && visit.settled).toBe(true);
		expect(director.shot(1.8)).toEqual(under(44)(1.8));
		// A notice comes under the row: the view eases down to it, rather than jump.
		top = 100;
		step();
		expect(visit.settled).toBe(false);
		expect(visit.covered).toBeGreaterThan(44);
		expect(visit.covered).toBeLessThan(60);
		for (let t = 0; t < 10; t += DT) step();
		expect(visit.settled).toBe(true);
		expect(visit.covered).toBe(100);
		expect(director.shot(1.8)).toEqual(under(100)(1.8));
		// Away from the box, nothing over the names.
		visit.frameTable(null);
		expect(visit.covered).toBe(0);
	});

	it('leaves the names room in the column and the box at the names’ scale the box says', () => {
		const table = tableOf('games');
		const seats = framedSeats(
			table,
			framedRun(table, () => false),
		);
		for (const scale of [1, 2]) {
			// A big screen's column, as tall as the canvas, and a box under the chip's row.
			const column = { height: 720 * scale, top: 0, scale };
			const box = { height: 400 * scale, top: 44 * scale, scale };
			let cover = column;
			const crowd = createCrowd({
				members: [playerAt(PLAYER_START.x, PLAYER_START.z)],
				grid: createPlazaGrid(),
				ground: groundHeight,
				random: createRandom(1),
				wander: false,
			});
			const director = createDirector(plazaView, () => true);
			const visit = createTableVisit(crowd, director, TABLES, plazaView, undefined, () => cover);
			visit.setShape(COLUMN);
			visit.sitAt('games');
			for (let t = 0; t < 10; t += DT) visit.step(DT);
			const sat = framedSeats(
				table,
				framedRun(table, (seat) => seat === table.seats[0]),
			);
			expect(director.shot(0.5), `×${scale}`).toEqual(columnView(table, sat, () => column)(0.5));
			visit.standUp();
			cover = box;
			visit.frameTable('games');
			for (let t = 0; t < 10; t += DT) visit.step(DT);
			expect(director.shot(366 / 400), `×${scale}`).toEqual(
				boxView(table, seats, () => box)(366 / 400),
			);
		}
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

	/** A close-up away from a table, as on the player. */
	const close: View = () => ({
		az: 90,
		el: 30,
		dist: 5,
		fov: 30,
		target: { x: 1, y: 0.6, z: 1 },
		shift: [-0.3, 0],
	});

	it('moves the camera in close from the plaza, the player staying, and back to the plaza', () => {
		const { director, visit, run, player } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.closeUpAway(close);
		expect(director.view).toBe(close);
		expect(director.settled).toBe(false);
		run(10);
		expect(director.shot(16 / 9)).toEqual(close(16 / 9));
		// Told again, it moves nothing.
		visit.closeUpAway(close);
		expect(director.settled).toBe(true);
		visit.closeUpAway(null);
		expect(director.view).toBe(plazaView);
		run(10);
		expect(director.shot(16 / 9)).toEqual(plazaView(16 / 9));
		expect(player?.seat).toBeNull();
		expect(player?.x).toBeCloseTo(PLAYER_START.x, 6);
		expect(player?.z).toBeCloseTo(PLAYER_START.z, 6);
	});

	it('keeps the strip at a table, and moves in close once the player stands up', () => {
		const { director, visit, run } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.sitAt('games');
		run(10);
		const strip = director.view;
		visit.closeUpAway(close);
		expect(director.view).toBe(strip);
		visit.standUp();
		expect(director.view).toBe(close);
		// Sitting down again moves it to the strip, and standing up back in close.
		visit.sitAt('games');
		expect(director.view).toBe(strip);
		visit.closeUpAway(null);
		visit.standUp();
		expect(director.view).toBe(plazaView);
	});

	it('looks at the table from the plaza first, and moves in close once that ends', () => {
		const { director, visit } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)]);
		visit.frameTable('games');
		const table = director.view;
		visit.closeUpAway(close);
		expect(director.view).toBe(table);
		visit.frameTable(null);
		expect(director.view).toBe(close);
		visit.closeUpAway(null);
		expect(director.view).toBe(plazaView);
	});

	it('with less motion, moves in close and back at once', () => {
		const { director, visit } = visitOf([playerAt(PLAYER_START.x, PLAYER_START.z)], [], true);
		visit.closeUpAway(close);
		expect(director.settled).toBe(true);
		expect(director.shot(16 / 9)).toEqual(close(16 / 9));
		visit.closeUpAway(null);
		expect(director.settled).toBe(true);
		expect(director.shot(16 / 9)).toEqual(plazaView(16 / 9));
	});
});
