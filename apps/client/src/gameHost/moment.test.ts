import type { Timers } from '@partydita/core';
import type { StripMoment, StripStunt } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { MOVE_MS } from '../move';
import {
	createMomentPlayer,
	MARGIN_MS,
	planMoment,
	SHORTEST_MS,
	type MomentShown,
	type MomentStunts,
} from './moment';

/** Timers that run only when the test moves the time on. */
function fakeTimers() {
	let now = 0;
	let last = 0;
	const due = new Map<number, { readonly at: number; readonly run: () => void }>();
	const timers: Timers = {
		setTimeout(run, ms) {
			due.set(++last, { at: now + ms, run });
			return last;
		},
		clearTimeout(id) {
			due.delete(id);
		},
	};
	return {
		timers,
		pending: () => due.size,
		advance(ms: number) {
			now += ms;
			for (const [id, timer] of [...due]) {
				if (timer.at > now) continue;
				due.delete(id);
				timer.run();
			}
		},
	};
}

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const CAUGHT: StripMoment = {
	focus: 'ana',
	title: 'Ana was the impostor!',
	detail: 'The impostor was caught!',
	until: null,
};

/** The Impostor's moment as the impostor's stunt plays: flung into the fountain. */
const LAUNCHED: StripMoment = {
	...CAUGHT,
	stunts: [{ stunt: 'launched', ids: ['ana'], to: 'fountain' }],
};

/** The plaza's stunts, which only record what they're asked to play, and what's ended. */
function fakeStunts() {
	const asked: [StripStunt, number | undefined, number | undefined][] = [];
	const ended: string[] = [];
	const stunts: MomentStunts = {
		stunt: (stunt, within, until) => {
			asked.push([stunt, within, until]);
			return () => void ended.push(stunt.stunt);
		},
	};
	return { stunts, asked, ended };
}

/** The plaza's camera, which only records whom it's asked to move in on. */
function fakeCamera() {
	const asked: (string | null)[] = [];
	return { closeUp: { closeUp: (id: string | null) => void asked.push(id) }, asked };
}

function setUp() {
	const clock = fakeTimers();
	const player = createMomentPlayer(clock.timers);
	const shown: (MomentShown | null)[] = [];
	player.subscribe((now) => shown.push(now));
	/** Plays `moment`, and keeps whether it has given the screen back. */
	const play = (...args: Parameters<typeof player.play>) => {
		const out = { back: false };
		void player.play(...args).then(() => (out.back = true));
		return out;
	};
	return { clock, player, shown, play };
}

describe('planMoment', () => {
	it('grows the strip, and holds as long as it may, with the phase far from over', () => {
		const plan = planMoment(12_000, true);
		expect(plan?.grow).toBe(true);
		const longest = plan?.grow ? plan.hold : 0;
		expect(planMoment(null, true)).toEqual(plan);
		// Growing, holding and shrinking back are over well before the phase.
		expect(2 * MOVE_MS + longest).toBeLessThan(12_000);
	});

	it('holds for less as less of the phase is left, and is over before it ends', () => {
		for (const left of [6_000, 5_000, 4_000, 3_200]) {
			const plan = planMoment(left, true);
			if (!plan?.grow) throw new Error(`no growing with ${left} ms left`);
			expect(plan.hold).toBeGreaterThanOrEqual(SHORTEST_MS);
			expect(2 * MOVE_MS + plan.hold, `${left} ms left`).toBeLessThan(left);
		}
	});

	it('shows a card where too little is left to grow and shrink back, and nothing with less', () => {
		const plan = planMoment(2_500, true);
		expect(plan).toEqual({ grow: false, show: expect.any(Number) });
		expect(plan && !plan.grow && plan.show).toBeLessThan(2_500);
		expect(planMoment(SHORTEST_MS, true)).toBeNull();
		expect(planMoment(0, true)).toBeNull();
		expect(planMoment(-3_000, false)).toBeNull();
	});

	it('shows a card where the strip may not grow, whatever is left', () => {
		for (const left of [null, 30_000, 4_000, 2_500]) {
			const plan = planMoment(left, false);
			expect(plan?.grow, `${left} ms left`).toBe(false);
			if (left !== null) expect(plan && !plan.grow && plan.show).toBeLessThan(left);
		}
	});
});

describe('createMomentPlayer', () => {
	it('grows the strip with the camera moving in, and shrinks it back with the camera, once', async () => {
		const { clock, shown, play } = setUp();
		const camera = fakeCamera();
		const out = play(CAUGHT, 12_000, camera.closeUp);
		expect(shown.at(-1)).toEqual({
			grow: true,
			title: 'Ana was the impostor!',
			detail: 'The impostor was caught!',
		});
		expect(camera.asked).toEqual(['ana']);
		const plan = planMoment(12_000, true);
		const hold = plan?.grow ? plan.hold : 0;
		clock.advance(MOVE_MS + hold - 1);
		await settled();
		expect(out.back).toBe(false);
		clock.advance(1);
		await settled();
		// The strip shrinks back as the screen comes back, with the camera.
		expect(shown.at(-1)).toBeNull();
		expect(camera.asked).toEqual(['ana', null]);
		expect(out.back).toBe(true);
		expect(clock.pending()).toBe(0);
		expect(shown.filter((now) => now !== null)).toHaveLength(1);
	});

	it('shows a card, moving no camera, without one', async () => {
		const { clock, shown, play } = setUp();
		const out = play(CAUGHT, null, null);
		expect(shown.at(-1)).toMatchObject({ grow: false });
		const plan = planMoment(null, false);
		clock.advance(plan && !plan.grow ? plan.show : 0);
		await settled();
		expect(shown.at(-1)).toBeNull();
		expect(out.back).toBe(true);
	});

	it('ends at once, once, when it ends before its time, and says whether one played', async () => {
		const { clock, player, shown, play } = setUp();
		const camera = fakeCamera();
		const out = play(CAUGHT, 12_000, camera.closeUp);
		expect(player.end()).toBe(true);
		await settled();
		expect(shown.at(-1)).toBeNull();
		expect(camera.asked).toEqual(['ana', null]);
		expect(out.back).toBe(true);
		expect(clock.pending()).toBe(0);
		expect(player.end()).toBe(false);
		expect(camera.asked).toHaveLength(2);
	});

	it('gives the screen back at once, showing nothing, with too little of the phase left', async () => {
		const { clock, player, shown, play } = setUp();
		const camera = fakeCamera();
		const out = play(CAUGHT, 900, camera.closeUp);
		await settled();
		expect(out.back).toBe(true);
		expect(shown).toEqual([null]);
		expect(camera.asked).toEqual([]);
		expect(clock.pending()).toBe(0);
		expect(player.end()).toBe(false);
	});

	it('plays one asked while another plays in its place, giving back the first', async () => {
		const { clock, shown, play } = setUp();
		const camera = fakeCamera();
		const first = play(CAUGHT, null, camera.closeUp);
		const second = play({ ...CAUGHT, focus: 'cata', title: 'Cata!' }, null, camera.closeUp);
		await settled();
		expect(first.back).toBe(true);
		expect(second.back).toBe(false);
		expect(camera.asked).toEqual(['ana', null, 'cata']);
		expect(shown.at(-1)).toMatchObject({ title: 'Cata!' });
		expect(clock.pending()).toBe(1);
	});

	it('plays its stunts as it grows, what goes on after it by the phase’s end, and lets them finish', async () => {
		const { clock, player, play } = setUp();
		const camera = fakeCamera();
		const { stunts, asked, ended } = fakeStunts();
		play(LAUNCHED, 12_000, camera.closeUp, stunts);
		const plan = planMoment(12_000, true);
		const hold = plan?.grow ? plan.hold : 0;
		// What it shows of them in its time, and the rest, as a launch's run back, by the phase's end.
		expect(asked).toEqual([
			[LAUNCHED.stunts?.[0], (MOVE_MS + hold) / 1000, (12_000 - MARGIN_MS) / 1000],
		]);
		// Over in its time, it leaves them to finish, until the next phase ends them.
		clock.advance(MOVE_MS + hold);
		await settled();
		expect(player.state).toBeNull();
		expect(ended).toEqual([]);
		expect(player.end()).toBe(false);
		expect(ended).toEqual([]);
		player.endStunts();
		expect(ended).toEqual(['launched']);
		player.endStunts();
		expect(ended).toEqual(['launched']);
	});

	it('ends its stunts with it as it’s ended early, and gives none an end with no end to the phase', async () => {
		const { player, play } = setUp();
		const { stunts, asked, ended } = fakeStunts();
		play(LAUNCHED, null, fakeCamera().closeUp, stunts);
		expect(asked[0]?.[2]).toBeUndefined();
		player.end();
		await settled();
		expect(ended).toEqual(['launched']);
		player.endStunts();
		expect(ended).toEqual(['launched']);
	});

	it('plays its stunts for as long as its card shows, with less motion, and ends them as it’s skipped', async () => {
		const { player, play } = setUp();
		const { stunts, asked, ended } = fakeStunts();
		play(LAUNCHED, null, null, stunts);
		const plan = planMoment(null, false);
		expect(asked).toEqual([
			[LAUNCHED.stunts?.[0], (plan && !plan.grow ? plan.show : 0) / 1000, undefined],
		]);
		player.end();
		await settled();
		expect(ended).toEqual(['launched']);
	});

	it('plays no stunt where it doesn’t play, nor without the strip', async () => {
		const { play } = setUp();
		const { stunts, asked } = fakeStunts();
		play(LAUNCHED, 900, fakeCamera().closeUp, stunts);
		await settled();
		expect(asked).toEqual([]);
		const out = play(LAUNCHED, 12_000, null, null);
		expect(out.back).toBe(false);
		expect(asked).toEqual([]);
	});
});
