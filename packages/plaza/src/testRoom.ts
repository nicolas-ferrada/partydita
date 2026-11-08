// Members walking as if a room passed their walks on, for the test build: each walks a plaza of its
// own, unseen, the way a player would, tapping, steering, sitting down and going away for a while,
// and what its walk report tells reaches this plaza's members a moment later.
import { PLAYER_GAIT } from './avatars/avatars';
import { createCrowd, type Crowd, type Seat } from './avatars/crowd';
import { PLAYER } from './avatars/design';
import type { Members } from './members';
import type { NavGrid, Point } from './nav/grid';
import { createPlazaGrid, groundHeight } from './nav/walkable';
import { between, createRandom, pick, type Random } from './random';
import type { Table } from './tables';
import type { Walk } from './walk';
import { createWalkReport, type WalkReport } from './walkReport';

/** How long a walk takes to reach the plaza, in seconds: about a room's way there and back. */
const LATENCY = 0.12;
/** How long a member waits between one move and the next, in seconds. */
const PAUSE = [1.5, 6] as const;
/** How long a member is steered, sits at a table counting the walk there, or is away, in seconds. */
const STEERED = [1, 3.5] as const;
const SEATED = [8, 18] as const;
const AWAY = [4, 9] as const;
/** Any fixed number: the test members walk the same way in every plaza. */
const SEED = 53;

export interface TestRoom {
	/** Moves the members' own plazas on by `dt` seconds, and passes on the walks that arrived. */
	step(dt: number): void;
}

export interface TestRoomOptions {
	/** The plaza's members, which this adds and moves. */
	readonly members: Members;
	/** One member for each name. */
	readonly names: readonly string[];
	readonly tables: readonly Table[];
	/** Whether someone in the plaza holds `seat`, as the local player may: the members sit elsewhere. */
	readonly taken: (seat: Seat) => boolean;
}

interface Sender {
	readonly id: string;
	readonly name: string;
	readonly avatar: number;
	readonly report: WalkReport;
	/** What it's doing until `until`, on the room's clock. */
	doing: 'idle' | 'steered' | 'seated' | 'away';
	until: number;
}

/** A free spot anywhere on `grid`'s ground. */
function anywhere(random: Random, grid: NavGrid): Point {
	const { x0, x1, z0, z1 } = grid.bounds;
	for (let tries = 0; tries < 30; tries++) {
		const spot = { x: between(random, x0, x1), z: between(random, z0, z1) };
		if (grid.isFree(spot.x, spot.z)) return spot;
	}
	return grid.nearestFree((x0 + x1) / 2, (z0 + z1) / 2);
}

export function createTestRoom({ members, names, tables, taken }: TestRoomOptions): TestRoom {
	const random = createRandom(SEED);
	const grid = createPlazaGrid();
	const crowd: Crowd = createCrowd({
		members: names.map(() => ({
			design: PLAYER,
			...anywhere(random, grid),
			facing: 0,
			wanders: false,
			gait: PLAYER_GAIT,
		})),
		grid,
		ground: groundHeight,
		random,
		wander: false,
	});
	let clock = 0;
	const inbox: { readonly due: number; readonly id: string; readonly walk: Walk }[] = [];
	const send = (id: string, walk: Walk): void => {
		inbox.push({ due: clock + LATENCY, id, walk });
	};

	const senders: Sender[] = names.map((name, i) => {
		const id = `test-${i + 1}`;
		const avatar = crowd.avatars[i]?.id ?? i;
		members.set(id, { name, away: false, character: null });
		const report = createWalkReport(crowd, avatar, tables, (walk) => send(id, walk));
		send(id, report.now());
		return { id, name, avatar, report, doing: 'idle', until: between(random, ...PAUSE) };
	});

	const freeSeat = (): Seat | null => {
		const table = pick(random, tables);
		const held = (seat: Seat): boolean => taken(seat) || crowd.avatars.some((a) => a.seat === seat);
		return table.seats.find((seat) => !held(seat)) ?? null;
	};

	/** The sender's next move, once the one before is over. */
	const act = (s: Sender): void => {
		const was = s.doing;
		s.doing = 'idle';
		s.until = clock + between(random, ...PAUSE);
		if (was === 'steered') crowd.steer(s.avatar, 0, 0);
		else if (was === 'seated') crowd.stand(s.avatar);
		else if (was === 'away') members.set(s.id, { name: s.name, away: false, character: null });
		if (was !== 'idle') return;
		const roll = random();
		if (roll < 0.55) {
			const to = anywhere(random, grid);
			crowd.walkTo(s.avatar, to.x, to.z);
		} else if (roll < 0.75) {
			const angle = between(random, 0, Math.PI * 2);
			crowd.steer(s.avatar, Math.cos(angle), Math.sin(angle));
			s.doing = 'steered';
			s.until = clock + between(random, ...STEERED);
		} else if (roll < 0.92) {
			const seat = freeSeat();
			if (!seat) return;
			crowd.sit(s.avatar, seat);
			s.doing = 'seated';
			s.until = clock + between(random, ...SEATED);
		} else {
			members.set(s.id, { name: s.name, away: true, character: null });
			s.doing = 'away';
			s.until = clock + between(random, ...AWAY);
		}
	};

	return {
		step(dt) {
			clock += dt;
			crowd.step(dt, clock);
			for (const s of senders) {
				s.report.update(dt);
				if (clock >= s.until) act(s);
			}
			while ((inbox[0]?.due ?? Infinity) <= clock) {
				const arrived = inbox.shift();
				if (arrived) members.move(arrived.id, arrived.walk);
			}
		},
	};
}
