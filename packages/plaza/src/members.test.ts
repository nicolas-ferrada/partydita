import { describe, expect, it } from 'vitest';
import { PLAYER_START } from './avatars/avatars';
import { PLAYER_GAIT } from './avatars/gait';
import { createCrowd, PERSONAL_SPACE, type AvatarView } from './avatars/crowd';
import { designFor } from './avatars/character';
import { PLAYER, type Design } from './avatars/design';
import { poseAt, restPose, type Pose } from './avatars/pose';
import { wrapAngle } from './blend';
import {
	createMembers,
	FAR,
	HURRY,
	STEERED_SILENCE,
	VERY_FAR,
	type MemberAvatars,
} from './members';
import { pathLength, pointAlong } from './nav/along';
import { createPlazaGrid, groundHeight, SEAT_FOOTPRINTS } from './nav/walkable';
import { createRandom } from './random';
import { distanceTo, REACH } from './reach';
import { tableOf } from './tables';
import { TABLES, type TableId } from './tables';
import { facingOfHeading, type Place, type Walk } from './walk';

const DT = 1 / 60;
const CRUISE = PLAYER_GAIT.speed;
const grid = createPlazaGrid();

/** Open ground south of the stage, clear of the fountain and the pot by it. */
const EAST: Place = { x: 6, z: -1 };
const FURTHER_EAST: Place = { x: 10, z: -1 };

const standing = (at: Place): Walk => ({ kind: 'standing', at });
const facingWay = (at: Place, facing: number): Walk => ({ kind: 'standing', at, facing });
const walking = (at: Place, to: Place): Walk => ({ kind: 'walking', at, to });
const steered = (at: Place, heading: number): Walk => ({ kind: 'steered', at, heading });

/** Members on a real crowd, with the avatars' looks faked to record what's asked of them. */
function setUp() {
	const crowd = createCrowd({
		members: [],
		grid,
		ground: groundHeight,
		random: createRandom(1),
	});
	const appeared: number[] = [];
	const left: number[] = [];
	const dimmed = new Map<number, boolean>();
	const worn = new Map<number, Design>();
	const spare = new Map<number, boolean>();
	const avatars: MemberAvatars = {
		crowd,
		join: (design, x, z, spareWalkers = false) => {
			const { id } = crowd.add({
				design,
				x,
				z,
				facing: 0,
				wanders: false,
				gait: PLAYER_GAIT,
			});
			worn.set(id, design);
			spare.set(id, spareWalkers);
			return id;
		},
		leave: (id) => {
			left.push(id);
			crowd.remove(id);
		},
		appear: (id) => appeared.push(id),
		dim: (id, on) => dimmed.set(id, on),
		redress: (id, design) => worn.set(id, design),
	};
	// The page's clock, which runs on while the plaza holds still, and the plaza's own.
	const clock = { wall: 0, time: 0 };
	const members = createMembers({
		avatars,
		grid,
		tables: TABLES,
		entrance: PLAYER_START,
		now: () => clock.wall,
	});
	const viewOf = (id: string) => {
		let found: { avatar: AvatarView; name: string; away: boolean } | undefined;
		members.each((m) => {
			const avatar = crowd.find(m.avatar);
			if (m.id === id && avatar) found = { avatar, name: m.name, away: m.away };
		});
		return found;
	};
	const avatarOf = (id: string): AvatarView => {
		const found = viewOf(id)?.avatar;
		if (!found) throw new Error(`${id} isn't placed`);
		return found;
	};
	/** Draws `seconds` of frames, keeping member `id`'s pose after each. */
	const run = (seconds: number, id?: string, poses: Pose[] = []): Pose[] => {
		for (let t = 0; t < seconds - 1e-9; t += DT) {
			clock.wall += DT;
			clock.time += DT;
			members.step(DT);
			crowd.step(DT, clock.time);
			if (!id) continue;
			const pose = restPose();
			poseAt(avatarOf(id), clock.time, 1, pose);
			poses.push(pose);
		}
		return poses;
	};
	/** A member placed standing at `at`, after a frame. */
	const placed = (id: string, at: Place): AvatarView => {
		members.set(id, { name: id, away: false, character: null });
		members.move(id, standing(at));
		run(DT);
		return avatarOf(id);
	};
	return {
		crowd,
		members,
		appeared,
		left,
		dimmed,
		worn,
		spare,
		clock,
		viewOf,
		avatarOf,
		run,
		placed,
	};
}

/** The largest frame-to-frame change of a pose's channel. */
function largestStep(poses: readonly Pose[], read: (p: Pose) => number, angle = false): number {
	let largest = 0;
	for (let i = 1; i < poses.length; i++) {
		const a = poses[i - 1];
		const b = poses[i];
		if (!a || !b) continue;
		const d = read(b) - read(a);
		largest = Math.max(largest, Math.abs(angle ? wrapAngle(d) : d));
	}
	return largest;
}

/** The furthest the avatar moves on the ground in one frame. */
function largestMove(poses: readonly Pose[]): number {
	return largestStep(poses, (p) => p.x) + largestStep(poses, (p) => p.z);
}

/** No channel of the pose jumps from one frame to the next, and it moves no faster than `speed`. */
function expectNoSnap(poses: readonly Pose[], speed: number): void {
	expect(largestStep(poses, (p) => p.facing, true)).toBeLessThan(0.25);
	expect(largestStep(poses, (p) => p.y)).toBeLessThan(0.05);
	expect(largestStep(poses, (p) => p.feet[0])).toBeLessThan(0.05);
	expect(largestStep(poses, (p) => p.lean)).toBeLessThan(0.02);
	expect(largestStep(poses, (p) => p.arms[0])).toBeLessThan(0.25);
	for (let i = 1; i < poses.length; i++) {
		const a = poses[i - 1];
		const b = poses[i];
		if (a && b) expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThanOrEqual(speed * DT + 1e-6);
	}
}

const distance = (a: Place, b: Place): number => Math.hypot(a.x - b.x, a.z - b.z);

/** How far, in radians, `a` is turned from facing along `heading`. */
const turnedFrom = (a: AvatarView, heading: number): number =>
	Math.abs(wrapAngle(a.facing.value - facingOfHeading(heading)));

/** How near `at` comes to any seat's footprint: 0 on one. */
const toSeats = (at: Place): number =>
	Math.min(...SEAT_FOOTPRINTS.map((seat) => distanceTo(seat, at.x, at.z)));
/** The least a stroll keeps from a seat's footprint: the clearance, but for half a cell's diagonal. */
const KEEPS = 0.38 - (grid.cell * Math.SQRT2) / 2;

describe('createMembers', () => {
	it('adds a member, who shows at the entrance once a frame passes with no walk for them', () => {
		const { members, run, viewOf, appeared } = setUp();
		members.set('ana', { name: 'Ana', away: false, character: null });
		expect(viewOf('ana')).toBeUndefined();
		run(DT);
		const ana = viewOf('ana');
		expect(ana?.name).toBe('Ana');
		expect(ana?.avatar.x).toBeCloseTo(PLAYER_START.x);
		expect(ana?.avatar.z).toBeCloseTo(PLAYER_START.z);
		expect(appeared).toEqual([ana?.avatar.id]);
	});

	it('eases members added with no walk apart, and off the player who stands at the entrance', () => {
		const { crowd, members, run, avatarOf } = setUp();
		const player = crowd.add({
			design: PLAYER,
			...PLAYER_START,
			wanders: false,
			gait: PLAYER_GAIT,
		});
		members.set('ana', { name: 'Ana', away: false, character: null });
		members.set('beto', { name: 'Beto', away: false, character: null });
		run(2);
		const ana = avatarOf('ana');
		const beto = avatarOf('beto');
		const apart = PERSONAL_SPACE - 0.02;
		expect(distance(ana, beto)).toBeGreaterThan(apart);
		expect(distance(ana, player)).toBeGreaterThan(apart);
		expect(distance(beto, player)).toBeGreaterThan(apart);
		// The player, who doesn't step aside, stays where they started.
		expect(distance(player, PLAYER_START)).toBeLessThan(1e-9);
	});

	it('draws a member in the character they chose, or until they choose, in their id’s', () => {
		const { members, run, avatarOf, worn } = setUp();
		const chosen = { body: 'teal', accessory: 'none', accent: 'dark' } as const;
		members.set('ana', { name: 'Ana', away: false, character: chosen });
		members.set('beto', { name: 'Beto', away: false, character: null });
		run(DT);
		expect(worn.get(avatarOf('ana').id)).toEqual(designFor('ana', chosen));
		expect(worn.get(avatarOf('beto').id)).toEqual(designFor('beto'));
	});

	it('changes a member’s character where they are, as they walk, and only when it changes', () => {
		const { members, placed, run, avatarOf, worn, appeared } = setUp();
		const ana = placed('ana', EAST);
		members.move('ana', walking(EAST, FURTHER_EAST));
		run(0.3);
		const before = { x: ana.x, z: ana.z };
		const redressed: Design[] = [];
		const record = (): void => {
			const design = worn.get(ana.id);
			if (design && design !== redressed.at(-1)) redressed.push(design);
		};
		record();
		const chosen = { body: 'lime', accessory: 'crown', accent: 'white' } as const;
		members.set('ana', { name: 'ana', away: false, character: chosen });
		record();
		members.set('ana', { name: 'Ana', away: false, character: { ...chosen } });
		record();
		run(0.3);
		// The same avatar, which went on walking from where it was, and never appeared again.
		expect(avatarOf('ana')).toBe(ana);
		expect(appeared).toEqual([ana.id]);
		expect(distance(ana, before)).toBeGreaterThan(0.3);
		expect(redressed).toEqual([designFor('ana'), designFor('ana', chosen)]);
		members.set('ana', { name: 'Ana', away: false, character: null });
		expect(worn.get(ana.id)).toEqual(designFor('ana'));
	});

	it('says whether a member gives their seat up to the player, by their avatar', () => {
		const { members } = setUp();
		members.set('bot', { name: 'Bot', away: false, character: null, givesUpSeat: true });
		members.set('ana', { name: 'Ana', away: false, character: null });
		const bot = members.avatarOf('bot') ?? -1;
		expect(members.givesUpSeat(bot)).toBe(true);
		expect(members.givesUpSeat(members.avatarOf('ana') ?? -1)).toBe(false);
		members.set('bot', { name: 'Bot', away: false, character: null, givesUpSeat: false });
		expect(members.givesUpSeat(bot)).toBe(false);
		expect(members.givesUpSeat(-1)).toBe(false);
	});

	it('spares the walkers for a member who says so, as a bot, and not for anyone else', () => {
		const { members, spare } = setUp();
		members.set('bot', { name: 'Bot', away: false, character: null, sparesWalkers: true });
		members.set('ana', { name: 'Ana', away: false, character: null });
		expect(spare.get(members.avatarOf('bot') ?? -1)).toBe(true);
		expect(spare.get(members.avatarOf('ana') ?? -1)).toBe(false);
	});

	it('updates the name, and dims a member who is away, where they are, until they are back', () => {
		const { members, placed, viewOf, dimmed, run } = setUp();
		const ana = placed('ana', EAST);
		members.set('ana', { name: 'Ana B', away: true, character: null });
		run(1);
		expect(viewOf('ana')).toMatchObject({ name: 'Ana B', away: true });
		expect(dimmed.get(ana.id)).toBe(true);
		expect(distance(ana, EAST)).toBeLessThan(0.01);
		members.set('ana', { name: 'Ana B', away: false, character: null });
		expect(dimmed.get(ana.id)).toBe(false);
	});

	it('passes a member’s mark and icon on to their name, and takes them off once they’re gone', () => {
		const { members, placed } = setUp();
		placed('ana', EAST);
		const shown = () => {
			const views: { mark: string | undefined; icon: string | undefined }[] = [];
			members.each(({ mark, icon }) => views.push({ mark, icon }));
			return views;
		};
		expect(shown()).toEqual([{ mark: undefined, icon: undefined }]);
		members.set('ana', { name: 'ana', mark: 'DEV', icon: 'crown', away: false, character: null });
		expect(shown()).toEqual([{ mark: 'DEV', icon: 'crown' }]);
		members.set('ana', { name: 'ana', away: false, character: null });
		expect(shown()).toEqual([{ mark: undefined, icon: undefined }]);
	});

	it('holds a member who goes away still where they were, mid-walk and mid-steer', () => {
		const { members, placed, run, avatarOf } = setUp();
		const from = { x: 3.5, z: 1.5 };
		placed('ana', EAST);
		placed('beto', from);
		members.move('ana', walking(EAST, FURTHER_EAST));
		members.move('beto', steered(from, 90));
		run(0.5);
		members.set('ana', { name: 'ana', away: true, character: null });
		members.set('beto', { name: 'beto', away: true, character: null });
		const ana = { x: avatarOf('ana').x, z: avatarOf('ana').z };
		const beto = { x: avatarOf('beto').x, z: avatarOf('beto').z };
		expect(distance(ana, EAST)).toBeGreaterThan(0.3);
		expect(distance(beto, from)).toBeGreaterThan(0.3);
		run(3);
		expect(distance(avatarOf('ana'), ana)).toBeLessThan(0.01);
		expect(distance(avatarOf('beto'), beto)).toBeLessThan(0.01);
	});

	it("plays the walk that came while a member was away once they're back", () => {
		const { members, placed, run, avatarOf } = setUp();
		placed('ana', EAST);
		members.set('ana', { name: 'ana', away: true, character: null });
		const there = { x: 8.5, z: -0.6 };
		expect(grid.isFree(there.x, there.z)).toBe(true);
		members.move('ana', walking(EAST, there));
		run(1);
		expect(distance(avatarOf('ana'), EAST)).toBeLessThan(0.01);
		members.set('ana', { name: 'ana', away: false, character: null });
		run(4);
		expect(distance(avatarOf('ana'), there)).toBeLessThan(0.05);
	});

	it('takes a member out, who leaves with their name, and ignores walks for whoever is not in', () => {
		const { members, placed, viewOf, left, run } = setUp();
		const ana = placed('ana', EAST);
		members.remove('ana');
		expect(left).toEqual([ana.id]);
		expect(viewOf('ana')).toBeUndefined();
		members.move('ana', standing(FURTHER_EAST));
		members.move('nobody', standing(FURTHER_EAST));
		run(1);
		expect(viewOf('ana')).toBeUndefined();
	});

	it('places a member first where their walk puts them, or where it ends if it began long ago', () => {
		const { members, run, avatarOf, appeared } = setUp();
		members.set('fresh', { name: 'Fresh', away: false, character: null });
		members.move('fresh', walking(EAST, FURTHER_EAST));
		members.set('old', { name: 'Old', away: false, character: null });
		members.move('old', walking(EAST, FURTHER_EAST), 30);
		const seat = tableOf('games').seats[1];
		members.set('seated', { name: 'Seated', away: false, character: null });
		members.move('seated', { kind: 'sitting', at: EAST, seat: { table: 'games', seat: 1 } }, 30);
		run(DT);
		// Each appears, and none walks there from the entrance.
		expect(appeared).toHaveLength(3);
		expect(distance(avatarOf('fresh'), EAST)).toBeLessThan(0.1);
		expect(avatarOf('fresh').pending ?? avatarOf('fresh').path[0]).toBeTruthy();
		expect(distance(avatarOf('old'), FURTHER_EAST)).toBeLessThan(0.01);
		expect(avatarOf('seated').seat).toBe(seat);
		expect(avatarOf('seated').sit.value).toBe(1);
	});

	it('places a member first as far along their way as they’d have got, when it began a while ago', () => {
		const { members, run, avatarOf, appeared } = setUp();
		const from = { x: -8.5, z: 4.6 };
		members.set('ana', { name: 'Ana', away: false, character: null });
		members.move('ana', walking(from, FURTHER_EAST), 3);
		members.set('beto', { name: 'Beto', away: false, character: null });
		members.move('beto', { kind: 'sitting', at: from, seat: { table: 'games', seat: 1 } }, 2);
		const seat = tableOf('games').seats[1]!;
		// Where they'd have got along the plaza's paths at their pace, by the frame they're placed on.
		const anaThere = pointAlong(grid, from, FURTHER_EAST, CRUISE * (3 + DT));
		const betoThere = pointAlong(grid, from, seat, CRUISE * (2 + DT));
		run(DT);
		expect(appeared).toHaveLength(2);
		const ana = avatarOf('ana');
		expect(distance(ana, anaThere)).toBeLessThan(0.05);
		expect(distance(ana, from)).toBeGreaterThan(CRUISE * 2);
		expect(ana.pending ?? ana.path[0]).toBeTruthy();
		// On their way on from there, to sit once they get to the seat.
		const beto = avatarOf('beto');
		expect(distance(beto, betoThere)).toBeLessThan(0.05);
		expect(distance(beto, from)).toBeGreaterThan(CRUISE);
		expect(beto.seat).toBe(seat);
		expect(beto.sit.value).toBe(0);
	});

	it('places a member on a walk around something as far along the path as they’d have got', () => {
		const { members, run, avatarOf } = setUp();
		// A walk whose path goes round an arm of the table and its curve, from before its open side to
		// behind it, half as long again as the straight line.
		const from = { x: -1.4, z: 2.8 };
		const to = { x: -1.4, z: -3.4 };
		const metres = 7;
		expect(distance(from, to)).toBeLessThan(metres);
		expect(pathLength(grid, from, to)).toBeGreaterThan(metres + 2);
		members.set('ana', { name: 'Ana', away: false, character: null });
		members.move('ana', walking(from, to), metres / CRUISE);
		run(DT);
		const there = pointAlong(grid, from, to, metres + CRUISE * DT);
		expect(distance(avatarOf('ana'), there)).toBeLessThan(0.05);
		expect(distance(avatarOf('ana'), to)).toBeGreaterThan(1);
	});

	it('walks a member on from where they’re drawn when a walk that began a while ago comes again', () => {
		const { members, placed, run, avatarOf, appeared } = setUp();
		const from = { x: -8.5, z: 4.6 };
		const ana = placed('ana', from);
		members.move('ana', walking(from, FURTHER_EAST));
		const poses = run(4, 'ana');
		expect(distance(avatarOf('ana'), from)).toBeGreaterThan(VERY_FAR);
		// Told the same walk again, four seconds into it, as a screen that drew them anew does.
		members.move('ana', walking(from, FURTHER_EAST), 4);
		run(2, 'ana', poses);
		expectNoSnap(poses, CRUISE);
		expect(appeared).toEqual([ana.id]);
	});

	it('walks a member along the plaza paths to where a tap sent them, at their pace', () => {
		const { members, placed, run, avatarOf } = setUp();
		// Across the table, which the path goes round.
		const from = { x: -1.6, z: 2.4 };
		const to = { x: -1.6, z: -2.8 };
		placed('ana', from);
		members.move('ana', walking(from, to));
		const poses = run(6, 'ana');
		for (const p of poses) expect(grid.isFree(p.x, p.z), `${p.x}, ${p.z}`).toBe(true);
		expectNoSnap(poses, CRUISE);
		expect(distance(avatarOf('ana'), to)).toBeLessThan(0.05);
	});

	it('walks a member who strolls round the table’s seats, never over one, and still to sit in one', () => {
		const { members, run, avatarOf } = setUp();
		// From before the table to just behind its middle seats: the way round an arm and its curve.
		const from = { x: -1.6, z: 2.4 };
		const to = { x: -1.9, z: -3.4 };
		const seat = tableOf('games').seats[0];
		if (!seat) throw new Error('no seat');
		members.set('bot', { name: 'Bot', away: false, character: null, strolls: true });
		members.set('ana', { name: 'Ana', away: false, character: null });
		for (const id of ['bot', 'ana']) members.move(id, standing(id === 'bot' ? from : EAST));
		run(DT);
		members.move('bot', walking(from, to));
		const strolled = run(12, 'bot');
		expect(Math.min(...strolled.map(toSeats))).toBeGreaterThanOrEqual(KEEPS);
		expect(distance(avatarOf('bot'), to)).toBeLessThan(0.05);
		// Standing there, stepping aside from one who comes to stand behind them, they step across
		// rather than toward the seats.
		members.order(['ana', 'bot']);
		members.move('ana', walking(EAST, { x: to.x, z: to.z - 0.4 }));
		const stood = run(15, 'bot');
		expect(distance(avatarOf('bot'), to)).toBeGreaterThan(0.3);
		expect(grid.strolling.isFree(avatarOf('bot').x, avatarOf('bot').z)).toBe(true);
		expect(Math.min(...stood.map(toSeats))).toBeGreaterThanOrEqual(KEEPS);
		// Their walk to sit goes in, as anyone's does.
		members.move('bot', { kind: 'sitting', at: to, seat: { table: 'games', seat: 0 } });
		run(10);
		expect(avatarOf('bot').seat).toBe(seat);
		expect(avatarOf('bot').sit.value).toBeCloseTo(1, 2);
		expect(distance(avatarOf('bot'), seat)).toBeLessThan(0.05);
		// Up and strolling again: out of their own seat, and from there round the others.
		members.move('bot', walking(seat, from));
		const away = run(12, 'bot');
		const out = away.findIndex((p) => distance(p, seat) > 0.8);
		expect(out).toBeGreaterThan(0);
		expect(Math.min(...away.slice(out).map(toSeats))).toBeGreaterThanOrEqual(KEEPS);
		expect(distance(avatarOf('bot'), from)).toBeLessThan(0.05);
	});

	it('walks a member who doesn’t stroll the same way over the seats, as before', () => {
		const { members, placed, run } = setUp();
		const from = { x: -1.6, z: 2.4 };
		placed('ana', from);
		members.move('ana', walking(from, { x: -1.6, z: -3.8 }));
		expect(Math.min(...run(12, 'ana').map(toSeats))).toBe(0);
	});

	it('places a member who strolls as far along their stroll as they’d have got, round the seats', () => {
		const { members, run, avatarOf } = setUp();
		const from = { x: -1.4, z: 2.8 };
		const to = { x: -1.4, z: -3.8 };
		const metres = 9;
		expect(pathLength(grid.strolling, from, to)).toBeGreaterThan(pathLength(grid, from, to));
		members.set('bot', { name: 'Bot', away: false, character: null, strolls: true });
		members.move('bot', walking(from, to), metres / CRUISE);
		run(DT);
		const there = pointAlong(grid.strolling, from, to, metres + CRUISE * DT);
		expect(distance(avatarOf('bot'), there)).toBeLessThan(0.05);
		expect(toSeats(avatarOf('bot'))).toBeGreaterThanOrEqual(KEEPS);
	});

	it('steers a member on along their heading at walking pace, and stops them where told', () => {
		const { members, placed, run, avatarOf } = setUp();
		placed('ana', EAST);
		// Toward +x.
		members.move('ana', steered(EAST, 0));
		const poses = run(1, 'ana');
		const ana = avatarOf('ana');
		expect(ana.x - EAST.x).toBeGreaterThan(CRUISE * 0.7);
		expect(Math.abs(ana.z - EAST.z)).toBeLessThan(0.05);
		expect(wrapAngle(ana.facing.value - Math.PI / 2)).toBeCloseTo(0, 1);
		// Let go, they're told where they come to rest a little further on.
		const rest = { x: ana.x + 0.4, z: ana.z };
		members.move('ana', standing(rest));
		run(2, 'ana', poses);
		expectNoSnap(poses, CRUISE);
		expect(distance(avatarOf('ana'), rest)).toBeLessThan(0.05);
		expect(avatarOf('ana').speed.value).toBeLessThan(0.01);
	});

	it('sits a member in the seat the walk names, and stands them up where they sit', () => {
		const { members, placed, run, avatarOf } = setUp();
		const table = tableOf('games');
		const seat = table.seats[0];
		if (!seat) throw new Error('no seat');
		const from = { x: 2.1, z: 6 };
		placed('ana', from);
		members.move('ana', { kind: 'sitting', at: from, seat: { table: 'games', seat: 0 } });
		const poses = run(10, 'ana');
		expectNoSnap(poses, CRUISE);
		const ana = avatarOf('ana');
		expect(ana.seat).toBe(seat);
		expect(ana.sit.value).toBeCloseTo(1, 2);
		// A walk ends within a few centimetres of where it goes, a seat on free ground too.
		expect(distance(ana, seat)).toBeLessThan(0.05);
		members.move('ana', standing({ x: seat.x, z: seat.z }));
		run(2, 'ana', poses);
		expectNoSnap(poses, CRUISE);
		expect(avatarOf('ana').sit.value).toBeLessThan(0.01);
		expect(distance(avatarOf('ana'), seat)).toBeLessThan(0.05);
	});

	it('stands a member by the table when told of a seat past its seats', () => {
		const { members, placed, run, avatarOf } = setUp();
		const table = tableOf('games');
		placed('ana', EAST);
		members.move('ana', {
			kind: 'sitting',
			at: EAST,
			seat: { table: 'games', seat: table.seats.length },
		});
		run(10);
		expect(avatarOf('ana').seat).toBeNull();
		expect(distanceTo(table.footprint, avatarOf('ana').x, avatarOf('ana').z)).toBeLessThan(REACH);
	});

	it('stands a member where they are when told of a table the plaza does not have', () => {
		const { members, placed, run, avatarOf } = setUp();
		placed('ana', EAST);
		members.move('ana', {
			kind: 'sitting',
			at: EAST,
			// As a newer app's table may be.
			seat: { table: 'stage' as TableId, seat: 0 },
		});
		run(1);
		expect(avatarOf('ana').seat).toBeNull();
		expect(distance(avatarOf('ana'), EAST)).toBeLessThan(0.01);
	});

	it('walks a member drawn elsewhere to where their walk at a table it does not have says', () => {
		const { members, placed, run, avatarOf } = setUp();
		placed('ana', EAST);
		// As an older app's table may be, where the walk says they were as they headed there.
		members.move('ana', {
			kind: 'sitting',
			at: FURTHER_EAST,
			seat: { table: 'impostor' as TableId, seat: 2 },
		});
		run(4);
		expect(avatarOf('ana').seat).toBeNull();
		expect(avatarOf('ana').sit.value).toBeCloseTo(0, 2);
		expect(distance(avatarOf('ana'), FURTHER_EAST)).toBeLessThan(0.05);
	});

	it('eases a member told to stand a step from where they stand there, to the centimetre', () => {
		const { members, placed, run, avatarOf } = setUp();
		placed('ana', EAST);
		const there = { x: EAST.x + 0.12, z: EAST.z - 0.03 };
		members.move('ana', standing(there));
		const poses = run(DT, 'ana');
		// Eased there, rather than walked.
		expect(avatarOf('ana').path).toHaveLength(0);
		expect(avatarOf('ana').pending).toBeNull();
		run(1, 'ana', poses);
		expectNoSnap(poses, CRUISE);
		expect(avatarOf('ana')).toMatchObject(there);
	});

	it('steps aside whichever of two told to stand on one spot comes later in the room’s order', () => {
		for (const order of [
			['ana', 'beto'],
			['beto', 'ana'],
		]) {
			const { members, run, avatarOf } = setUp();
			for (const id of ['ana', 'beto']) members.set(id, { name: id, away: false, character: null });
			members.order(order);
			members.move('ana', standing(EAST));
			members.move('beto', standing(EAST));
			run(2);
			const first = avatarOf(order[0] ?? '');
			const later = avatarOf(order[1] ?? '');
			expect(first).toMatchObject(EAST);
			expect(distance(first, later)).toBeCloseTo(PERSONAL_SPACE, 2);
		}
	});

	it('bends a near correction into their walk, with no jump and at their own pace', () => {
		const { members, placed, run, avatarOf } = setUp();
		placed('ana', EAST);
		members.move('ana', walking(EAST, FURTHER_EAST));
		const poses = run(0.5, 'ana');
		// The room says they were a little to the side, and are off elsewhere now.
		const said = { x: avatarOf('ana').x, z: avatarOf('ana').z + FAR * 0.6 };
		members.move('ana', walking(said, { x: 9, z: 2 }));
		run(4, 'ana', poses);
		expectNoSnap(poses, CRUISE);
		expect(avatarOf('ana').pace).toBe(1);
		expect(distance(avatarOf('ana'), { x: 9, z: 2 })).toBeLessThan(0.05);
	});

	it('walks a member quickly to a far correction, never teleporting them, then at their pace', () => {
		const { members, placed, run, avatarOf, appeared } = setUp();
		placed('ana', EAST);
		const there = { x: EAST.x + (FAR + VERY_FAR) / 2, z: EAST.z };
		expect(grid.isFree(there.x, there.z)).toBe(true);
		members.move('ana', standing(there));
		const poses = run(4, 'ana');
		expectNoSnap(poses, CRUISE * HURRY);
		// Faster than they walk, for a while.
		expect(largestMove(poses)).toBeGreaterThan(CRUISE * DT * 1.3);
		expect(distance(avatarOf('ana'), there)).toBeLessThan(0.05);
		expect(avatarOf('ana').pace).toBe(1);
		expect(appeared).toHaveLength(1);
	});

	it('makes a member appear at a very far correction, rather than walk all that way', () => {
		const { members, placed, run, avatarOf, appeared } = setUp();
		const ana = placed('ana', { x: -8.5, z: 4.6 });
		members.move('ana', standing(FURTHER_EAST));
		run(DT);
		expect(distance(avatarOf('ana'), FURTHER_EAST)).toBeLessThan(0.01);
		expect(appeared).toEqual([ana.id, ana.id]);
	});

	it('catches a steered member up with where their walks put them, with no jump', () => {
		const { members, placed, run, avatarOf } = setUp();
		const from = { x: 3.5, z: 1.5 };
		placed('ana', from);
		// Toward +z, once a second, and the second word says they're ahead of where they're drawn.
		members.move('ana', steered(from, 90));
		const poses = run(1, 'ana');
		const ahead = { x: from.x, z: avatarOf('ana').z + 0.8 };
		members.move('ana', steered(ahead, 90));
		run(1, 'ana', poses);
		expectNoSnap(poses, CRUISE * HURRY);
		const where = { x: ahead.x, z: ahead.z + CRUISE };
		expect(distance(avatarOf('ana'), where)).toBeLessThan(0.3);
	});

	it("follows a steered member's own pace, as a half-tilted stick walks", () => {
		const { members, placed, run, avatarOf } = setUp();
		const from = { x: -9, z: 4.6 };
		placed('ana', from);
		const half = CRUISE / 2;
		for (let s = 0; s < 4; s++) {
			members.move('ana', steered({ x: from.x + half * s, z: from.z }, 0));
			run(1);
		}
		const said = { x: from.x + half * 4, z: from.z };
		expect(distance(avatarOf('ana'), said)).toBeLessThan(0.25);
		expect(avatarOf('ana').speed.value).toBeLessThan(half * 1.2);
	});

	it('stops a steered member where their walk put them once not heard from for long', () => {
		const { members, placed, run, avatarOf } = setUp();
		const from = { x: 3.5, z: 1.5 };
		placed('ana', from);
		members.move('ana', steered(from, 90));
		run(STEERED_SILENCE + 2);
		const ana = avatarOf('ana');
		expect(ana.steer).toBeNull();
		expect(ana.speed.value).toBeLessThan(0.01);
		expect(ana.z - from.z).toBeCloseTo(CRUISE * STEERED_SILENCE, 0);
	});

	it('plays a walk that came while the plaza held still as having aged meanwhile', () => {
		const { members, placed, run, avatarOf, clock } = setUp();
		const from = { x: -8.5, z: 4.6 };
		placed('ana', from);
		members.move('ana', walking(from, FURTHER_EAST));
		// The page goes on for a minute while the plaza draws nothing.
		clock.wall += 60;
		run(DT);
		expect(distance(avatarOf('ana'), FURTHER_EAST)).toBeLessThan(0.01);
	});

	it('ignores a walk with a number that is no number, and takes an unknown age as none', () => {
		const { members, placed, run, avatarOf } = setUp();
		placed('ana', EAST);
		members.move('ana', standing({ x: Number.NaN, z: 0 }));
		members.move('ana', walking(EAST, { x: Number.POSITIVE_INFINITY, z: 0 }));
		members.move('ana', steered(EAST, Number.NaN));
		run(1);
		expect(distance(avatarOf('ana'), EAST)).toBeLessThan(0.01);
		members.move('ana', walking(EAST, FURTHER_EAST), Number.NaN);
		run(DT);
		expect(distance(avatarOf('ana'), EAST)).toBeLessThan(0.1);
		run(4);
		expect(distance(avatarOf('ana'), FURTHER_EAST)).toBeLessThan(0.05);
	});

	it('turns a member who stands the way their walk says, once they stand there, with no jump', () => {
		const { members, placed, run, avatarOf } = setUp();
		placed('ana', EAST);
		// A metre east of where they're drawn, facing back west: the step there goes east.
		const there = { x: EAST.x + 1, z: EAST.z };
		members.move('ana', facingWay(there, 180));
		const poses = run(3, 'ana');
		expectNoSnap(poses, CRUISE);
		expect(distance(avatarOf('ana'), there)).toBeLessThan(0.05);
		expect(turnedFrom(avatarOf('ana'), 180)).toBeLessThan(0.01);
		// Told to face another way where they stand, they turn there.
		members.move('ana', facingWay(there, 90));
		run(1, 'ana', poses);
		expectNoSnap(poses, CRUISE);
		expect(distance(avatarOf('ana'), there)).toBeLessThan(0.05);
		expect(turnedFrom(avatarOf('ana'), 90)).toBeLessThan(0.01);
	});

	it('turns a member who stands the way their walk says only after a walk under way ends', () => {
		const { members, placed, run, avatarOf } = setUp();
		placed('ana', EAST);
		members.move('ana', walking(EAST, FURTHER_EAST));
		run(0.5);
		// Already stopped on their own screen, where the room says they face south, toward -z.
		members.move('ana', facingWay(FURTHER_EAST, 270));
		run(0.5);
		// Still on their way, they face where they go.
		expect(avatarOf('ana').path.length).toBeGreaterThan(0);
		expect(turnedFrom(avatarOf('ana'), 0)).toBeLessThan(0.1);
		run(4);
		expect(distance(avatarOf('ana'), FURTHER_EAST)).toBeLessThan(0.05);
		expect(turnedFrom(avatarOf('ana'), 270)).toBeLessThan(0.01);
	});

	it('leaves a member whose standing walk says no way to face as their step there left them', () => {
		const { members, placed, run, avatarOf } = setUp();
		placed('ana', EAST);
		// As an older app's member, and every bot, stands.
		members.move('ana', standing({ x: EAST.x + 1, z: EAST.z }));
		run(3);
		expect(turnedFrom(avatarOf('ana'), 0)).toBeLessThan(0.1);
		members.move('ana', standing({ x: EAST.x + 1, z: EAST.z }));
		run(1);
		expect(turnedFrom(avatarOf('ana'), 0)).toBeLessThan(0.1);
	});

	it('places a member first facing the way their standing walk says, as a late screen does', () => {
		const { members, run, avatarOf } = setUp();
		members.set('ana', { name: 'Ana', away: false, character: null });
		members.move('ana', facingWay(EAST, 200), 30);
		run(1);
		expect(avatarOf('ana')).toMatchObject(EAST);
		expect(turnedFrom(avatarOf('ana'), 200)).toBeLessThan(0.01);
	});

	it('ignores a standing walk facing a way that is no number', () => {
		const { members, placed, run, avatarOf } = setUp();
		placed('ana', EAST);
		members.move('ana', facingWay({ x: EAST.x + 1, z: EAST.z }, Number.NaN));
		run(1);
		expect(distance(avatarOf('ana'), EAST)).toBeLessThan(0.01);
		expect(Number.isFinite(avatarOf('ana').facing.value)).toBe(true);
	});

	it('plays only the latest of the walks that came between two frames', () => {
		const { members, placed, run, avatarOf } = setUp();
		placed('ana', EAST);
		members.move('ana', walking(EAST, { x: 6, z: 4 }));
		members.move('ana', walking(EAST, FURTHER_EAST));
		run(4);
		expect(distance(avatarOf('ana'), FURTHER_EAST)).toBeLessThan(0.05);
	});
});
