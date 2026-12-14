import { describe, expect, it } from 'vitest';
import { centimetres, WALK_INTERVAL_MS } from '@partydita/protocol';
import { PLAYER_START } from './avatars/avatars';
import { createCrowd, PERSONAL_SPACE, type AvatarView, type Crowd } from './avatars/crowd';
import { wrapAngle } from './blend';
import { PLAYER } from './avatars/design';
import { PLAYER_GAIT } from './avatars/gait';
import { stopWhenHidden } from './hidden';
import { createMembers, type Members } from './members';
import { createPlazaGrid, groundHeight } from './nav/walkable';
import { createRandom } from './random';
import { TABLES } from './tables';
import type { Place, Walk } from './walk';
import { createWalkReport, type WalkReport } from './walkReport';

const grid = createPlazaGrid();
/** How long a walk takes from one screen to the others, in seconds. */
const LATENCY = 0.08;
const INTERVAL = WALK_INTERVAL_MS / 1000;
/** The room's clock ticks this finely, in seconds: each screen draws on the ticks its frames fall on. */
const TICK = 1 / 720;
/** How close two screens draw the same character once all stand still: the walks' centimetre. */
const SAME = 0.01;
/** How close two screens turn the same one who stands, in radians: the walks' half a degree. */
const SAME_WAY = (0.5 * Math.PI) / 180 + 1e-6;

const onWire = (p: Place): Place => ({ x: centimetres(p.x), z: centimetres(p.z) });

/** A walk as the room passes it on: each place to the centimetre, and a way to face to the degree. */
function wired(walk: Walk): Walk {
	if (walk.kind === 'walking') return { ...walk, at: onWire(walk.at), to: onWire(walk.to) };
	if (walk.kind === 'standing' && walk.facing !== undefined)
		return { ...walk, at: onWire(walk.at), facing: Math.round(walk.facing) % 360 };
	return { ...walk, at: onWire(walk.at) };
}

/** A page whose visibility a test turns. */
function fakePage() {
	return Object.assign(new EventTarget(), {
		visibilityState: 'visible' as DocumentVisibilityState,
	});
}

interface Screen {
	readonly id: string;
	readonly crowd: Crowd;
	readonly members: Members;
	readonly report: WalkReport;
	readonly page: ReturnType<typeof fakePage>;
	readonly dt: number;
	next: number;
	/** The walks this screen's player sent, as the room got them. */
	readonly sent: Walk[];
}

interface Player {
	readonly id: string;
	readonly at: Place;
	/** How long its screen takes to draw a frame, in seconds. */
	readonly dt: number;
}

/**
 * Players in one room, each on their own screen drawing at a pace of its own, their walks passed on
 * as the client passes them: at most one each interval, the latest replacing one that waits, and a
 * moment later at the others. `bots`, in the room's order after the players unless `botsFirst`, are
 * walked by every screen alike, as the client walks them.
 */
function room(players: readonly Player[], bots: readonly string[] = [], botsFirst = false) {
	let time = 0;
	const people = players.map((p) => p.id);
	const order = botsFirst ? [...bots, ...people] : [...people, ...bots];
	const deliveries: { at: number; from: string; walk: Walk }[] = [];
	const flushes: (() => void)[] = [];
	const screens: Screen[] = players.map((player) => {
		const crowd = createCrowd({
			members: [
				{ design: PLAYER, ...player.at, facing: 0, wanders: false, gait: PLAYER_GAIT, stays: true },
			],
			grid,
			ground: groundHeight,
			random: createRandom(1),
			wander: false,
		});
		const members = createMembers({
			avatars: {
				crowd,
				join: (design, x, z) =>
					crowd.add({ design, x, z, facing: 0, wanders: false, gait: PLAYER_GAIT }).id,
				leave: (id) => crowd.remove(id),
				appear: () => {},
				dim: () => {},
				redress: () => {},
			},
			grid,
			tables: TABLES,
			entrance: PLAYER_START,
			now: () => time,
		});
		const sent: Walk[] = [];
		let latest: Walk | null = null;
		let sentAt = -Infinity;
		const flush = (): void => {
			if (latest === null || time - sentAt < INTERVAL - 1e-9) return;
			const walk = wired(latest);
			latest = null;
			sentAt = time;
			sent.push(walk);
			deliveries.push({ at: time + LATENCY, from: player.id, walk });
		};
		flushes.push(flush);
		const report = createWalkReport(crowd, 0, TABLES, (walk) => {
			latest = walk;
			flush();
		});
		const page = fakePage();
		stopWhenHidden({
			page,
			window: new EventTarget(),
			crowd,
			player: 0,
			report,
			walks: () => true,
		});
		for (const id of [...people, ...bots]) {
			if (id !== player.id) members.set(id, { name: id, away: false, character: null });
		}
		members.order(order);
		crowd.rank(0, order.indexOf(player.id));
		return { id: player.id, crowd, members, report, page, dt: player.dt, next: 0, sent };
	});
	// Each one's walk now, as a plaza attached to the room tells it, which the others get with the
	// room's welcome.
	for (const s of screens) {
		const walk = wired(s.report.now());
		for (const other of screens) if (other !== s) other.members.move(s.id, walk);
	}

	const screen = (id: string): Screen => {
		const found = screens.find((s) => s.id === id);
		if (!found) throw new Error(`no screen ${id}`);
		return found;
	};

	/** Where screen `on` draws `id`. */
	const drawn = (on: Screen, id: string): AvatarView => {
		const avatar = id === on.id ? 0 : on.members.avatarOf(id);
		const found = avatar === undefined ? undefined : on.crowd.find(avatar);
		if (!found) throw new Error(`${on.id} doesn't draw ${id}`);
		return found;
	};

	const visible = (s: Screen): boolean => s.page.visibilityState === 'visible';

	const run = (seconds: number): void => {
		const end = time + seconds;
		while (time < end - 1e-9) {
			time += TICK;
			for (const flush of flushes) flush();
			for (let i = deliveries.length - 1; i >= 0; i--) {
				const d = deliveries[i];
				if (!d || d.at > time) continue;
				deliveries.splice(i, 1);
				for (const s of screens) if (s.id !== d.from) s.members.move(d.from, d.walk);
			}
			for (const s of screens) {
				if (time < s.next) continue;
				s.next += s.dt;
				// A hidden page draws no frames.
				if (!visible(s)) continue;
				s.members.step(s.dt);
				s.crowd.step(s.dt, time);
				s.report.update(s.dt);
			}
		}
	};

	/** Moves bot `id` as `walk` says, on every screen alike, as the client works it out. */
	const walkBot = (id: string, walk: Walk): void => {
		for (const s of screens) s.members.move(id, walk);
	};

	/** Hides or shows screen `id`'s page. */
	const setHidden = (id: string, hidden: boolean): void => {
		const { page } = screen(id);
		page.visibilityState = hidden ? 'hidden' : 'visible';
		page.dispatchEvent(new Event('visibilitychange'));
	};

	/** The furthest apart two screens draw the same one in the room. */
	const apart = (): number => {
		let most = 0;
		for (const id of order) {
			const spots = screens.map((s) => drawn(s, id));
			for (const a of spots) {
				for (const b of spots) most = Math.max(most, Math.hypot(a.x - b.x, a.z - b.z));
			}
		}
		return most;
	};

	/** The furthest apart two screens turn the same one in the room, in radians. */
	const turnedApart = (): number => {
		let most = 0;
		for (const id of order) {
			const ways = screens.map((s) => drawn(s, id).facing.value);
			for (const a of ways) for (const b of ways) most = Math.max(most, Math.abs(wrapAngle(a - b)));
		}
		return most;
	};

	/** The closest two in the room stand on any screen. */
	const closest = (): number => {
		let least = Infinity;
		for (const s of screens) {
			for (let i = 0; i < order.length; i++) {
				for (let j = i + 1; j < order.length; j++) {
					const a = drawn(s, order[i] ?? '');
					const b = drawn(s, order[j] ?? '');
					least = Math.min(least, Math.hypot(a.x - b.x, a.z - b.z));
				}
			}
		}
		return least;
	};

	return { screen, drawn, run, walkBot, setHidden, apart, turnedApart, closest };
}

/** Whether nobody in the room moves on any of `screens`. */
const allStill = (crowds: readonly Crowd[]): boolean =>
	crowds.every((crowd) =>
		crowd.avatars.every(
			(a) => a.anchor !== null && a.target !== null && a.x === a.target.x && a.z === a.target.z,
		),
	);

describe('two screens fed the same walks', () => {
	it('draw two players who stand on one spot on the same two spots, apart', () => {
		const r = room([
			{ id: 'ana', at: PLAYER_START, dt: 1 / 60 },
			{ id: 'beto', at: PLAYER_START, dt: 1 / 30 },
		]);
		r.run(4);
		expect(r.apart()).toBeLessThan(SAME);
		expect(r.closest()).toBeGreaterThan(PERSONAL_SPACE - 0.02);
		expect(allStill([r.screen('ana').crowd, r.screen('beto').crowd])).toBe(true);
		// The earlier one stays where they stood, and the later one stepped aside, and said so once.
		expect(r.drawn(r.screen('ana'), 'ana')).toMatchObject({ x: PLAYER_START.x, z: PLAYER_START.z });
		expect(r.screen('ana').sent).toHaveLength(0);
		expect(r.screen('beto').sent).toHaveLength(1);
	});

	it('draw a cluster of four on the same spots once they all stand still', () => {
		const r = room([
			{ id: 'ana', at: { x: 4, z: -2.5 }, dt: 1 / 60 },
			{ id: 'beto', at: { x: 7, z: -2.5 }, dt: 1 / 30 },
			{ id: 'cata', at: { x: 4, z: 0 }, dt: 1 / 144 },
			{ id: 'dani', at: { x: 7, z: 0 }, dt: 1 / 45 },
		]);
		r.run(0.5);
		// Each walks toward the middle, steered or by a tap, and lets go, one after the other.
		r.screen('ana').crowd.steer(0, 1, 1);
		r.run(0.3);
		r.screen('beto').crowd.steer(0, -1, 1);
		r.run(0.2);
		r.screen('cata').crowd.walkTo(0, 5.5, -1.4);
		r.screen('dani').crowd.steer(0, -1, -1);
		r.run(0.4);
		r.screen('ana').crowd.steer(0, 0, 0);
		r.run(0.15);
		r.screen('dani').crowd.steer(0, 0, 0);
		r.run(0.1);
		r.screen('beto').crowd.steer(0, 0, 0);
		r.run(6);
		expect(r.apart()).toBeLessThan(SAME);
		expect(r.closest()).toBeGreaterThan(PERSONAL_SPACE - 0.02);
	});

	it('draw a player let go into a slide where it ended, to the centimetre', () => {
		const r = room([
			{ id: 'ana', at: { x: 4, z: -2 }, dt: 1 / 60 },
			{ id: 'beto', at: { x: 7, z: -2.5 }, dt: 1 / 30 },
		]);
		r.run(0.5);
		// Slantwise into the stage's edge, along which it slides.
		r.screen('beto').crowd.steer(0, 0.3, -1);
		r.run(4);
		r.screen('beto').crowd.steer(0, 0, 0);
		r.run(3);
		expect(r.apart()).toBeLessThan(SAME);
	});

	it('draw a player who stands facing the way they face on their own screen', () => {
		const r = room([
			{ id: 'ana', at: { x: 4, z: -2 }, dt: 1 / 60 },
			{ id: 'beto', at: { x: 7, z: -2.5 }, dt: 1 / 30 },
		]);
		r.run(0.5);
		expect(r.turnedApart()).toBeLessThan(SAME_WAY);
		// Steered, then let go into a slide, which the others end with a step to where it ended.
		const beto = r.screen('beto');
		beto.crowd.steer(0, -1, 0.4);
		r.run(1);
		beto.crowd.steer(0, 0, 0);
		r.run(3);
		expect(r.apart()).toBeLessThan(SAME);
		expect(r.turnedApart()).toBeLessThan(SAME_WAY);
		// Turned where they stand, as to the camera or to kick the ball, once each.
		const told = beto.sent.length;
		beto.crowd.face(0, 2.6);
		r.run(1);
		expect(r.turnedApart()).toBeLessThan(SAME_WAY);
		beto.crowd.face(0, -1);
		r.run(1);
		expect(r.turnedApart()).toBeLessThan(SAME_WAY);
		expect(beto.sent.length).toBe(told + 2);
		// A tap's walk, stopping where it ends.
		r.screen('ana').crowd.walkTo(0, 5, 0.5);
		r.run(5);
		expect(r.apart()).toBeLessThan(SAME);
		expect(r.turnedApart()).toBeLessThan(SAME_WAY);
	});

	it('draw a player whose page hid mid-walk where they stopped, told as it hid', () => {
		const r = room([
			{ id: 'ana', at: { x: 4, z: -2 }, dt: 1 / 60 },
			{ id: 'beto', at: { x: 6, z: -2 }, dt: 1 / 60 },
		]);
		r.run(0.5);
		const beto = r.screen('beto');
		beto.crowd.steer(0, 0, 1);
		r.run(1);
		const told = beto.sent.length;
		r.setHidden('beto', true);
		// As it hid, with no frame drawn since.
		r.run(INTERVAL);
		expect(beto.sent.length).toBe(told + 1);
		expect(beto.sent.at(-1)?.kind).toBe('standing');
		r.run(4);
		expect(r.apart()).toBeLessThan(SAME);
		// Shown again, it stands where it stopped, and says nothing more.
		r.setHidden('beto', false);
		r.run(2);
		expect(r.apart()).toBeLessThan(SAME);
		expect(beto.sent.length).toBe(told + 1);
	});

	it('draw a bot every screen walks alike on the same spot, beside a player it stands on', () => {
		for (const botsFirst of [false, true]) {
			const r = room(
				[
					{ id: 'ana', at: { x: 4, z: -2 }, dt: 1 / 60 },
					{ id: 'beto', at: { x: 6, z: -2 }, dt: 1 / 30 },
				],
				['bot'],
				botsFirst,
			);
			r.walkBot('bot', { kind: 'standing', at: { x: 8, z: -1 } });
			r.run(0.5);
			r.walkBot('bot', { kind: 'walking', at: { x: 8, z: -1 }, to: { x: 6.1, z: -1.95 } });
			r.run(4);
			expect(r.apart(), botsFirst ? 'bot first' : 'bot last').toBeLessThan(SAME);
			expect(r.closest()).toBeGreaterThan(PERSONAL_SPACE - 0.02);
			// Whoever comes later in the room's order steps aside.
			const beto = r.screen('beto');
			const moved = r.drawn(beto, 'beto').x !== 6 || r.drawn(beto, 'beto').z !== -2;
			expect(moved).toBe(botsFirst);
		}
	});

	it('send nothing from a player who stands still', () => {
		const r = room([
			{ id: 'ana', at: { x: 4, z: -2 }, dt: 1 / 60 },
			{ id: 'beto', at: { x: 4.5, z: -2 }, dt: 1 / 30 },
		]);
		r.run(3);
		const beto = r.screen('beto');
		// Too close at first, the later one steps aside once, and says so.
		expect(beto.sent).toHaveLength(1);
		expect(r.screen('ana').sent).toHaveLength(0);
		r.run(10);
		expect(beto.sent).toHaveLength(1);
		expect(r.screen('ana').sent).toHaveLength(0);
	});
});
