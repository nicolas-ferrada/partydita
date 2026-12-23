import {
	listenOneButton,
	PAD_PRESS,
	PAD_RELEASE,
	type ButtonInput,
} from '@partydita/game-kit/oneButton';
import { readCambioGame, type CambioPrivateView, type CambioView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { beatMsOf } from './beat';
import { seedAt } from './block';
import { VIEWS } from './fixtures';
import { FREEZE_MS } from './freeze';
import { createRunner, type Result } from './runner';
import {
	MICROGAME,
	msOf,
	run,
	saltoMid,
	schedule,
	type Entry,
	type Microgame,
	type MicrogameId,
	type Playing,
} from './sim';

// A block of three at ×1.0, level 1, from 10 s on the server's clock: Infla's play runs from 1,000 ms
// after it starts to 7,000 ms, and its payoff to 7,700 ms, where Carril's order starts.
const START = 10_000;
const LIST = ['infla', 'carril', 'cuerda'] as const;
const SLOTS = schedule(LIST, 1, 10);

function viewOf(changes: Partial<Record<keyof CambioView, unknown>> = {}): CambioView {
	const game = readCambioGame({
		phase: 'playing',
		view: {
			...VIEWS.playing,
			block: 1,
			speed: 10,
			level: 1,
			startsAt: START,
			list: LIST,
			...changes,
		},
	});
	if (game === null) throw new Error('unreadable');
	return game.view;
}

/** When microgame `i`'s play starts, plus `ms`. */
const playAt = (i: number, ms = 0): number => START + msOf(SLOTS[i]?.play ?? 0) + ms;
/** When microgame `i`'s play ends. */
const endAt = (i: number): number => START + msOf((SLOTS[i]?.play ?? 0) + (SLOTS[i]?.ticks ?? 0));

const press = (serverTime: number | null): ButtonInput => ({ kind: 'press', time: 0, serverTime });
const release = (serverTime: number | null): ButtonInput => ({
	kind: 'release',
	time: 0,
	serverTime,
	held: 0,
	gesture: 'tap',
});

function setUp(view = viewOf(), own: CambioPrivateView = null, open = true) {
	const sent: Result[] = [];
	const sounds: string[] = [];
	const runner = createRunner({
		send: (result) => sent.push(result),
		sound: (effect) => sounds.push(effect),
		miss: (costs) => sounds.push(costs ? 'miss' : 'free miss'),
		note: (streak) => sounds.push(`note:${streak}`),
	});
	runner.see(view, 'play', own, open, START - 1000);
	return { runner, sent, sounds, view };
}

/** Steps the runner through every frame from `from` to `to`, 60 to a second. */
function framesThrough(runner: ReturnType<typeof createRunner>, from: number, to: number): void {
	for (let now = from; now <= to; now += 1000 / 60) runner.update(now);
	runner.update(to);
}

const ran = (view: CambioView, i: number, log: readonly Entry[]) =>
	run(LIST[i] ?? 'infla', seedAt(view, i), view.level, view.speed, log);

/**
 * The steps at which taps clear microgame `id`'s first `count` moments, or its goal, from `seed` at
 * level 1 and ×1.0: the first tap that clears each, with no miss.
 */
function tapsFor(id: MicrogameId, seed: number, count?: number): number[] {
	const game = MICROGAME[id] as Microgame<Playing>;
	const clearedIn = (state: Playing): number => game.tally(state).cleared;
	let state = game.init(seed, 1, 10);
	const taps: number[] = [];
	while (taps.length < (count ?? game.tally(state).goal)) {
		let tapped = game.step(state, ['down']);
		while (clearedIn(tapped) === clearedIn(state) && tapped.tick < state.tick + 60) {
			if (tapped.hurt > 0) break;
			tapped = game.step(tapped, []);
		}
		if (clearedIn(tapped) > clearedIn(state)) {
			taps.push(state.tick);
			state = tapped;
		} else state = game.step(state, []);
	}
	return taps;
}

/** A log of `ticks`' taps. */
const logOf = (ticks: readonly number[]): Entry[] => ticks.map((tick) => [tick, 'down']);

/** The server's time of Infla's play's step `tick`. */
const stepAt = (tick: number): number => playAt(0, msOf(tick) + 1);

/** Taps at each of `ticks` of Infla's play, the runner's frames drawn on the way from step `from`. */
function tapThrough(
	runner: ReturnType<typeof createRunner>,
	ticks: readonly number[],
	from = 0,
): void {
	let now = stepAt(from);
	for (const tick of ticks) {
		framesThrough(runner, now, stepAt(tick - 1));
		now = stepAt(tick);
		runner.input(press(now));
	}
	framesThrough(runner, now, stepAt((ticks.at(-1) ?? from) + 1));
}

describe('the runner', () => {
	it('logs each tap at its step on the server’s clock, not the frame’s', () => {
		const { runner, sent, view } = setUp();
		framesThrough(runner, START, playAt(0, 100));
		// The tap is taken a frame late, yet goes in at its own step.
		runner.input(press(playAt(0, 500)));
		framesThrough(runner, playAt(0, 100), playAt(0, 900));
		runner.input(press(playAt(0, 900)));
		framesThrough(runner, playAt(0, 900), endAt(0) + 50);
		expect(sent).toHaveLength(1);
		const [result] = sent;
		expect(result?.log).toEqual([
			[30, 'down'],
			[54, 'down'],
		]);
		expect(result?.i).toBe(0);
		expect(result?.block).toBe(1);
		expect(result?.saw).toBe(ran(view, 0, result?.log ?? []).passed);
	});

	it('takes the button going down alone: no release, no swipe, however long it’s held', () => {
		const { runner, sent } = setUp();
		framesThrough(runner, START, playAt(0));
		runner.input(press(playAt(0, 100)));
		runner.input({ kind: 'swipe', time: 0, serverTime: playAt(0, 150), direction: 'left' });
		framesThrough(runner, playAt(0), playAt(0, 3000));
		runner.input(release(playAt(0, 3000)));
		framesThrough(runner, playAt(0, 3000), endAt(0) + 50);
		expect(sent[0]?.log).toEqual([[6, 'down']]);
	});

	it('takes no tap of the order, held into the play or not', () => {
		const { runner, sent } = setUp();
		runner.update(START + 100);
		runner.input(press(START + 400));
		runner.input(release(START + 500));
		runner.input(press(playAt(0, -10)));
		framesThrough(runner, START + 400, playAt(0, 300));
		runner.input(release(playAt(0, 300)));
		framesThrough(runner, playAt(0, 300), endAt(0) + 50);
		expect(sent[0]?.log).toEqual([]);
	});

	it('sends what the simulation saw as each play ends, in order, never at a miss', () => {
		const { runner, sent, view } = setUp();
		// Infla let alone pops, one balloon after another, and plays on to its end.
		framesThrough(runner, START, endAt(0) - 20);
		expect(runner.shown(endAt(0) - 20)?.run?.missed).toBe(true);
		expect(sent).toEqual([]);
		framesThrough(runner, endAt(0) - 20, endAt(0) + 50);
		expect(sent).toEqual([{ block: 1, i: 0, log: [], saw: false }]);
		// Carril let alone crashes into its first obstacle, which always comes in the bike's lane, and
		// plays on too: its result goes out once its last obstacle is behind.
		framesThrough(runner, endAt(0), playAt(1, 2500));
		expect(runner.shown(playAt(1, 2500))?.run?.missed).toBe(true);
		expect(sent).toHaveLength(1);
		framesThrough(runner, playAt(1, 2500), endAt(1) + 50);
		expect(sent[1]).toEqual({ block: 1, i: 1, log: [], saw: false });
		expect(ran(view, 1, []).passed).toBe(false);
	});

	it('logs no more than the simulation’s 64 inputs', () => {
		const { runner, sent } = setUp(viewOf({ list: ['cuerda'] }));
		const cuerda = schedule(['cuerda'], 1, 10)[0];
		const from = START + msOf(cuerda?.play ?? 0);
		runner.update(from);
		// Taps a step apart, all through the first jump: in the air, they do nothing.
		for (let k = 0; k < 50; k += 1) {
			runner.input(press(from + 5 + k * 17));
			runner.input(press(from + 6 + k * 17));
			runner.update(from + 10 + k * 17);
		}
		framesThrough(runner, from + 900, START + msOf((cuerda?.play ?? 0) + (cuerda?.ticks ?? 0)));
		expect(sent[0]?.log).toHaveLength(64);
	});

	it('plays nothing it missed, and the next one as it comes', () => {
		const { runner, sent } = setUp();
		// Back in the middle of Carril's order: Infla was missed, and the room fails it.
		framesThrough(runner, playAt(1, -300), endAt(1) + 50);
		expect(sent.map((result) => result.i)).toEqual([1]);
	});

	it('plays the rest of a play it comes back in, from where it is', () => {
		const { runner, sent } = setUp();
		framesThrough(runner, playAt(0, 2000), endAt(0) + 50);
		expect(sent.map((result) => result.i)).toEqual([0]);
	});

	it('plays again none the room already decided, and shows its verdict', () => {
		const own: CambioPrivateView = {
			block: 1,
			results: [{ ok: true, precision: 900, extra: 1 }],
		};
		const { runner, sent } = setUp(viewOf(), own);
		framesThrough(runner, START, endAt(0) + 50);
		expect(sent).toEqual([]);
		expect(runner.shown(endAt(0) + 100)?.passed).toBe(true);
	});

	it('holds its results until the phase plays, and sends them as it does', () => {
		const { runner, sent, view } = setUp(viewOf(), null, false);
		framesThrough(runner, START, endAt(0) + 50);
		expect(sent).toEqual([]);
		runner.see(view, 'play', null, true, endAt(0) + 50);
		expect(sent.map((result) => result.i)).toEqual([0]);
	});

	it('sends again what the room hasn’t answered, as the room comes back', () => {
		const { runner, sent, view } = setUp();
		framesThrough(runner, START, endAt(1) + 50);
		expect(sent).toHaveLength(2);
		runner.see(
			view,
			'play',
			{ block: 1, results: [{ ok: false, precision: 0, extra: 0 }, null] },
			true,
			endAt(1) + 50,
		);
		runner.resend();
		expect(sent.map((result) => result.i)).toEqual([0, 1, 1]);
	});

	it('starts over with a new block', () => {
		const { runner, sent } = setUp();
		framesThrough(runner, START, endAt(0) + 50);
		const next = viewOf({ block: 2, startsAt: START + 20_000 });
		runner.see(next, 'play', null, true, endAt(0) + 50);
		framesThrough(runner, START + 20_000, START + 20_000 + msOf((SLOTS[0]?.end ?? 0) - 10));
		expect(sent.map((result) => [result.block, result.i])).toEqual([
			[1, 0],
			[2, 0],
		]);
	});

	it('plays on past the goal until the play ends, and sends the result then', () => {
		const { runner, sent, sounds, view } = setUp();
		const taps = tapsFor('infla', seedAt(view, 0), 3);
		framesThrough(runner, START, playAt(0));
		tapThrough(runner, taps.slice(0, 2));
		const met = (taps[1] ?? 0) + 1;
		// The goal met: the microgame passed, its heart safe, and its play goes on.
		expect(sounds).toEqual(['tap', 'tap', 'correct']);
		expect(sent).toEqual([]);
		expect(runner.shown(stepAt(met))).toMatchObject({
			moment: { kind: 'play', i: 0 },
			passed: null,
			run: { goal: 2, cleared: 2, extra: 0, met: true, missed: false },
		});
		// Past the goal, the next balloon stopped in its zone is a point.
		tapThrough(runner, taps.slice(2), met);
		const point = (taps[2] ?? 0) + 1;
		expect(sounds).toEqual(['tap', 'tap', 'correct', 'tap', 'pop']);
		expect(runner.shown(stepAt(point))?.run).toMatchObject({ cleared: 3, extra: 1 });
		expect(sent).toEqual([]);
		framesThrough(runner, stepAt(point), endAt(0) + 50);
		expect(sent).toEqual([{ block: 1, i: 0, log: logOf(taps), saw: true }]);
		expect(ran(view, 0, sent[0]?.log ?? [])).toMatchObject({ passed: true, extra: 1 });
	});

	it('costs the microgame at once on a miss before the goal, and plays on for points', () => {
		const { runner, sent, sounds, view } = setUp();
		framesThrough(runner, START, playAt(0));
		// Stopped as soon as it grows, short of its outline: the balloon goes flat.
		tapThrough(runner, [20]);
		expect(sounds).toEqual(['tap', 'miss']);
		expect(sent).toEqual([]);
		const failed = runner.shown(stepAt(21));
		expect(failed).toMatchObject({
			moment: { kind: 'play', i: 0 },
			passed: null,
			run: { cleared: 0, met: false, missed: true, hurt: true },
			misses: 1,
			fails: [0],
		});
		// The same list until another fails, so that what reads it needn't be drawn again.
		framesThrough(runner, stepAt(21), stepAt(70));
		expect(runner.shown(stepAt(70))?.run).toMatchObject({ missed: true, hurt: false });
		expect(runner.shown(stepAt(70))?.fails).toBe(failed?.fails);
		// Let alone from there, each balloon pops: a miss each, none costing any more.
		framesThrough(runner, stepAt(70), endAt(0) + 50);
		const [, , ...later] = sounds;
		expect(later.length).toBeGreaterThan(1);
		expect(new Set(later)).toEqual(new Set(['free miss']));
		expect(runner.shown(endAt(0) + 50)).toMatchObject({
			passed: false,
			misses: 1 + later.length,
			fails: [0],
		});
		expect(sent).toEqual([{ block: 1, i: 0, log: logOf([20]), saw: false }]);
		expect(ran(view, 0, logOf([20])).passed).toBe(false);
	});

	it('gives the points past the goal after a miss too, with no sound of a goal met', () => {
		const { runner, sent, sounds, view } = setUp();
		framesThrough(runner, START, playAt(0));
		tapThrough(runner, [20]);
		// Then every balloon stopped as it reaches its outline.
		let tick = 21;
		for (; tick < (SLOTS[0]?.ticks ?? 0) - 1; tick += 1) {
			framesThrough(runner, stepAt(tick), stepAt(tick));
			const scene = runner.shown(stepAt(tick))?.scene;
			if (scene?.id !== 'infla') throw new Error('Infla plays.');
			const { hurt, rest, size, targets, n } = scene.state;
			if (hurt > 0 || rest > 0 || size < (targets[n] ?? 0)) continue;
			runner.input(press(stepAt(tick)));
		}
		framesThrough(runner, stepAt(tick), endAt(0) + 50);
		const played = ran(view, 0, sent[0]?.log ?? []);
		expect(played.passed).toBe(false);
		expect(played.extra).toBeGreaterThan(0);
		expect(sounds.filter((sound) => sound === 'pop')).toHaveLength(played.extra);
		expect(sounds).not.toContain('correct');
		expect(runner.shown(endAt(0) + 50)?.run).toMatchObject({ extra: played.extra, met: false });
	});

	it('costs nothing on a miss past the goal: the microgame stays passed, and plays on', () => {
		const { runner, sent, sounds, view } = setUp();
		const taps = tapsFor('infla', seedAt(view, 0));
		const wait = Math.max(...taps) + 20;
		framesThrough(runner, START, playAt(0));
		tapThrough(runner, [...taps, wait]);
		expect(sounds).toEqual(['tap', 'tap', 'correct', 'tap', 'free miss']);
		expect(sent).toEqual([]);
		expect(runner.shown(stepAt(wait + 1))).toMatchObject({
			moment: { kind: 'play', i: 0 },
			passed: null,
			run: { met: true, missed: false, hurt: true },
			misses: 1,
			fails: [],
		});
		framesThrough(runner, stepAt(wait + 1), endAt(0) + 50);
		expect(sent[0]?.saw).toBe(true);
		expect(runner.shown(endAt(0) + 50)).toMatchObject({ passed: true, fails: [] });
	});

	it('costs the microgame as its time ends with the goal not reached, where no miss had', () => {
		// Apila with no crate let go: nothing falls, and nothing's stacked.
		const { runner, sent, sounds } = setUp(viewOf({ list: ['apila'] }));
		const [slot] = schedule(['apila'], 1, 10);
		const end = START + msOf((slot?.play ?? 0) + (slot?.ticks ?? 0));
		framesThrough(runner, START, end - 20);
		expect(sounds).toEqual([]);
		expect(runner.shown(end - 20)).toMatchObject({ misses: 0, fails: [] });
		framesThrough(runner, end - 20, end + 50);
		expect(sounds).toEqual(['miss']);
		expect(sent).toHaveLength(1);
		expect(runner.shown(end + 50)).toMatchObject({ passed: false, misses: 1, fails: [0] });
	});

	it('takes nothing before the server’s clock is known', () => {
		const { runner, sent } = setUp();
		framesThrough(runner, START, playAt(0));
		runner.input(press(null));
		framesThrough(runner, playAt(0), endAt(0) + 50);
		expect(sent[0]?.log).toEqual([]);
	});

	it('sends nothing and plays no sound where the player watches, and shows each still', () => {
		const sent: Result[] = [];
		const sounds: string[] = [];
		const runner = createRunner({
			send: (result) => sent.push(result),
			sound: (effect) => sounds.push(effect),
			miss: () => sounds.push('miss'),
			note: (streak) => sounds.push(`note:${streak}`),
		});
		runner.see(viewOf(), 'watch', null, true, START - 1000);
		runner.input(press(playAt(0, 100)));
		framesThrough(runner, START, endAt(1) + 50);
		expect(sent).toEqual([]);
		expect(sounds).toEqual([]);
		const shown = runner.shown(playAt(0, 2000));
		expect(shown?.scene?.id).toBe('infla');
		expect(shown?.scene?.state.tick).toBe(0);
		expect(shown?.passed).toBeNull();
	});

	it('shows the moment, the time left and how the play ended', () => {
		const { runner } = setUp();
		expect(runner.shown(START - 500)?.moment.kind).toBe('before');
		expect(runner.shown(START + 100)).toMatchObject({ moment: { kind: 'order', i: 0 }, left: 1 });
		framesThrough(runner, START, playAt(0, 3000));
		const half = runner.shown(playAt(0, 3000));
		expect(half?.moment).toMatchObject({ kind: 'play', i: 0, tick: 180 });
		expect(half?.left).toBeCloseTo(0.5, 2);
		expect(half?.passed).toBeNull();
		framesThrough(runner, playAt(0, 3000), endAt(0) + 100);
		expect(runner.shown(endAt(0) + 100)).toMatchObject({
			moment: { kind: 'payoff', i: 0 },
			left: 0,
			passed: false,
		});
		expect(runner.shown(START + 60_000)?.moment.kind).toBe('after');
	});

	it('burns the time bar in the play’s last three beats, its microgame’s place shown', () => {
		const { runner } = setUp();
		const every = beatMsOf(10);
		expect(runner.shown(START + 100)).toMatchObject({ slot: SLOTS[0], lit: false });
		expect(runner.shown(endAt(0) - 3 * every - 1)?.lit).toBe(false);
		expect(runner.shown(endAt(0) - 3 * every)?.lit).toBe(true);
		expect(runner.shown(endAt(0) - 1)?.lit).toBe(true);
		expect(runner.shown(endAt(0))?.lit).toBe(false);
		expect(runner.shown(START - 500)).toMatchObject({ slot: null, lit: false, frozen: false });
	});

	it('holds the stage still for the payoff’s first instant, as the change lands', () => {
		const { runner } = setUp();
		expect(runner.shown(endAt(0) - 1)?.frozen).toBe(false);
		expect(runner.shown(endAt(0))?.frozen).toBe(true);
		expect(runner.shown(endAt(0) + FREEZE_MS - 1)?.frozen).toBe(true);
		expect(runner.shown(endAt(0) + FREEZE_MS)).toMatchObject({
			moment: { kind: 'payoff', i: 0 },
			frozen: false,
		});
	});
});

describe('a block at ×1.4, the fastest, on the view’s times alone', () => {
	const FAST = schedule(LIST, 1, 14);
	const fast = viewOf({ speed: 14 });
	/** The server's time `ticks` steps into the block. */
	const at = (ticks: number): number => START + msOf(ticks);
	const last = FAST[FAST.length - 1];
	if (last === undefined) throw new Error('A block of three.');

	it('shows each order, play and payoff for the time its schedule gives it, and no longer', () => {
		const { runner } = setUp(fast);
		for (const [i, slot] of FAST.entries()) {
			expect(runner.shown(at(slot.at))?.moment).toEqual({ kind: 'order', i });
			expect(runner.shown(at(slot.play) - 1)?.moment).toEqual({ kind: 'order', i });
			expect(runner.shown(at(slot.play))?.moment).toEqual({ kind: 'play', i, tick: 0 });
			expect(runner.shown(at(slot.play + slot.ticks))?.moment).toEqual({ kind: 'payoff', i });
			expect(runner.shown(at(slot.end) - 1)?.moment).toEqual({ kind: 'payoff', i });
			expect(runner.shown(at(slot.at))?.orderMs).toBe(at(slot.play) - at(slot.at));
			// How far through its order, which the order's finger and sounds follow.
			expect(runner.shown(at(slot.at))?.orderAt).toBe(0);
			const middle = (at(slot.at) + at(slot.play)) / 2;
			expect(runner.shown(middle)?.orderAt).toBeCloseTo(0.5);
			expect(runner.shown(at(slot.play))?.orderAt).toBe(1);
		}
		expect(runner.shown(at(last.end))?.moment.kind).toBe('after');
		// Shorter than ×1.0's second for each order and 0.7 s for each payoff, in proportion to the speed.
		expect(at(last.play) - at(last.at)).toBeCloseTo(1000 / 1.4, -2);
		expect(at(last.end) - at(last.play + last.ticks)).toBe(500);
	});

	it('shows the last result for its whole payoff, then the next block’s countdown until it starts', () => {
		const { runner, sent } = setUp(fast);
		const ended = at(last.play + last.ticks);
		framesThrough(runner, START, ended + 30);
		expect(sent).toHaveLength(FAST.length);
		// Every result in, the room moves on at once, the next block starting after its pause.
		const next = viewOf({ block: 2, speed: 14, startsAt: at(last.end) + 750 });
		runner.see(next, 'play', null, true, ended + 30);
		expect(runner.shown(ended + 30)).toMatchObject({
			view: { block: 1 },
			plays: 'play',
			moment: { kind: 'payoff', i: FAST.length - 1 },
			passed: false,
		});
		expect(runner.shown(at(last.end) - 1)?.view.block).toBe(1);
		expect(runner.shown(at(last.end))).toMatchObject({
			view: { block: 2 },
			moment: { kind: 'before' },
		});
		expect(runner.shown(next.startsAt - 1)?.moment.kind).toBe('before');
		expect(runner.shown(next.startsAt)).toMatchObject({
			view: { block: 2 },
			moment: { kind: 'order', i: 0 },
		});
	});

	it('plays the next block’s microgames, not the one before’s, while that one’s result shows', () => {
		const { runner, sent } = setUp(fast);
		const ended = at(last.play + last.ticks);
		framesThrough(runner, START, ended + 30);
		const next = viewOf({ block: 2, speed: 14, startsAt: at(last.end) + 750 });
		runner.see(next, 'play', null, true, ended + 30);
		runner.input(press(ended + 60));
		runner.input(release(ended + 80));
		framesThrough(runner, ended + 30, next.startsAt + msOf((FAST[0]?.end ?? 0) - 1));
		expect(sent.map((result) => [result.block, result.i])).toEqual([
			[1, 0],
			[1, 1],
			[1, 2],
			[2, 0],
		]);
		expect(sent[3]?.log).toEqual([]);
	});
});

/** An event of `type`, at `timeStamp` on the page's clock, with what a browser's would carry. */
function eventOf(type: string, timeStamp: number, fields: Record<string, unknown> = {}): Event {
	const made = new Event(type, { cancelable: true });
	for (const [name, value] of Object.entries({ timeStamp, ...fields })) {
		Object.defineProperty(made, name, { value });
	}
	return made;
}

/** A controller's button `a` as the app sends it to the stage, at the page's time now. */
const padOf = (type: string): Event => new CustomEvent(type, { detail: 'a', cancelable: true });

/** How the one button is pressed and let go, each way it can be, at a time on the page's clock. */
const WAYS = {
	touch: {
		press: (at: number) =>
			eventOf('pointerdown', at, { pointerId: 7, pointerType: 'touch', button: 0 }),
		release: (at: number) =>
			eventOf('pointerup', at, { pointerId: 7, pointerType: 'touch', button: 0 }),
	},
	mouse: {
		press: (at: number) =>
			eventOf('pointerdown', at, { pointerId: 1, pointerType: 'mouse', button: 0 }),
		release: (at: number) =>
			eventOf('pointerup', at, { pointerId: 1, pointerType: 'mouse', button: 0 }),
	},
	keyboard: {
		press: (at: number) => eventOf('keydown', at, { key: ' ', repeat: false }),
		release: (at: number) => eventOf('keyup', at, { key: ' ', repeat: false }),
	},
	controller: { press: () => padOf(PAD_PRESS), release: () => padOf(PAD_RELEASE) },
} as const;

/** The page's clock is this far behind the server's. */
const SKEW = 9_000;

/**
 * A block of `list` at ×1.0, level 1, played on a stage the one button listens to, the page's clock at
 * `time`.
 */
function setUpStage(list: readonly MicrogameId[]) {
	const { runner, sent, sounds, view } = setUp(viewOf({ list }));
	let time = START - SKEW;
	const page = Object.assign(new EventTarget(), {
		visibilityState: 'visible' as DocumentVisibilityState,
		defaultView: new EventTarget(),
	});
	const stage = Object.assign(new EventTarget(), { ownerDocument: page, setPointerCapture() {} });
	listenOneButton(stage as unknown as HTMLElement, {
		clock: { now: () => time + SKEW },
		onInput: (input) => runner.input(input),
		now: () => time,
	});
	/** The page's clock moves on to the server's `to`, its frames drawn on the way. */
	const until = (to: number): void => {
		framesThrough(runner, time + SKEW, to);
		time = to - SKEW;
	};
	/** `event`, made at the page's time now, comes to the stage. */
	const send = (make: (at: number) => Event): void => void stage.dispatchEvent(make(time));
	return { runner, sent, sounds, view, until, send };
}

/** The server's time of step `tick` of microgame `i`'s play, in the block of `list`. */
const tickIn = (list: readonly MicrogameId[], i: number, tick: number): number =>
	START + msOf((schedule(list, 1, 10)[i]?.play ?? 0) + tick) + 1;

describe('a tap', () => {
	// What grows by itself, stopped; a jump that charges by itself, made; and a knife thrown.
	const list = ['puente', 'salto', 'tronco'] as const;
	for (const [way, { press: down, release: up }] of Object.entries(WAYS)) {
		it(`plays each microgame by ${way}, logged as it goes down on the server’s clock`, () => {
			const { sent, view, until, send } = setUpStage(list);
			for (const [i, id] of list.entries()) {
				const taps = tapsFor(id, seedAt(view, i));
				for (const tick of taps) {
					until(tickIn(list, i, tick));
					send(down);
					until(tickIn(list, i, tick + 3));
					send(up);
				}
				until(START + msOf(schedule(list, 1, 10)[i]?.end ?? 0));
				const result = sent.find((sent) => sent.i === i);
				expect(result?.log, id).toEqual(logOf(taps));
				expect(result?.saw, id).toBe(true);
				expect(run(id, seedAt(view, i), 1, 10, result?.log ?? []).passed, id).toBe(true);
			}
		});
	}

	it('sings each perfect landing’s note, higher with each in a row, in place of its pop', () => {
		const { sounds, view, until, send } = setUpStage(['salto']);
		// El salto's first three posts, each reached on its middle: the goal, then a point.
		const game = MICROGAME.salto;
		let state = game.init(seedAt(view, 0), 1, 10);
		while (state.n < 3) {
			const off = state.x + state.charge * state.r - saltoMid(state, state.n + 1);
			const now = state.rest === 0 && state.air === 0 && Math.abs(off) <= state.r / 2;
			if (now) {
				until(tickIn(['salto'], 0, state.tick));
				send(WAYS.keyboard.press);
				send(WAYS.keyboard.release);
			}
			state = game.step(state, now ? ['down'] : []);
		}
		until(tickIn(['salto'], 0, state.tick + 2));
		expect(sounds).toEqual(['tap', 'note:1', 'tap', 'correct', 'note:2', 'tap', 'note:3']);
	});
});
