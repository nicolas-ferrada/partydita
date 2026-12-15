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
	puenteEdge,
	run,
	saltoLanding,
	saltoMid,
	schedule,
	type Entry,
	type MicrogameId,
} from './sim';

// A block of three at ×1.0, level 1, from 10 s on the server's clock: Infla's play runs from 500 ms
// after it starts to 4,500 ms, and its payoff to 4,900 ms, where Carril's order starts.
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
 * The first step at which letting go of Infla's balloon, held since step `held`, after `log`, passes
 * the microgame with `extra` points past its goal.
 */
function letGoAt(view: CambioView, log: readonly Entry[], held: number, extra: number): number {
	for (let tick = held + 1; tick < (SLOTS[0]?.ticks ?? 0); tick += 1) {
		const result = ran(view, 0, [...log, [held, 'down'], [tick, 'up']]);
		if (result.passed && result.extra === extra) return tick;
	}
	throw new Error('No step lets it go in the zone.');
}

/** The server's time of Infla's play's step `tick`. */
const stepAt = (tick: number): number => playAt(0, msOf(tick) + 1);

describe('the runner', () => {
	it('logs each press and release at its step on the server’s clock, not the frame’s', () => {
		const { runner, sent, view } = setUp();
		framesThrough(runner, START, playAt(0, 100));
		// The press is taken a frame late, yet goes in at its own step.
		runner.input(press(playAt(0, 500)));
		framesThrough(runner, playAt(0, 100), playAt(0, 600));
		runner.input(release(playAt(0, 900)));
		framesThrough(runner, playAt(0, 600), endAt(0) + 50);
		expect(sent).toHaveLength(1);
		const [result] = sent;
		expect(result?.log).toEqual([
			[30, 'down'],
			[54, 'up'],
		]);
		expect(result?.i).toBe(0);
		expect(result?.block).toBe(1);
		expect(result?.saw).toBe(ran(view, 0, result?.log ?? []).passed);
	});

	it('starts the play with the button held through the order', () => {
		const { runner, sent } = setUp();
		runner.update(START + 100);
		runner.input(press(START + 400));
		framesThrough(runner, START + 400, playAt(0, 300));
		runner.input(release(playAt(0, 300)));
		framesThrough(runner, playAt(0, 300), endAt(0) + 50);
		expect(sent[0]?.log).toEqual([
			[0, 'down'],
			[18, 'up'],
		]);
	});

	it('takes a press of the order that comes after the play started as soon as it can', () => {
		const { runner, sent } = setUp();
		framesThrough(runner, START, playAt(0, 200));
		runner.input(press(playAt(0, -10)));
		runner.input(release(playAt(0, 400)));
		framesThrough(runner, playAt(0, 200), endAt(0) + 50);
		expect(sent[0]?.log[0]).toEqual([12, 'down']);
		expect(sent[0]?.log[1]).toEqual([24, 'up']);
	});

	it('sends what the simulation saw as each play ends, decided or out of time, in order', () => {
		const { runner, sent, view } = setUp();
		framesThrough(runner, START, endAt(0) + 50);
		expect(sent.map((result) => result.i)).toEqual([0]);
		// Infla let alone goes flat at the end: failed, and the screen saw it so.
		expect(sent[0]).toEqual({ block: 1, i: 0, log: [], saw: false });
		// Carril let alone crashes into its first obstacle, which always comes in the bike's lane:
		// decided before its time is up, and sent at once.
		framesThrough(runner, endAt(0), playAt(1, 1500));
		expect(sent.map((result) => result.i)).toEqual([0, 1]);
		expect(sent[1]).toEqual({ block: 1, i: 1, log: [], saw: false });
		expect(ran(view, 1, []).passed).toBe(false);
	});

	it('logs a press as down and a release as up, and no swipe', () => {
		const { runner, sent } = setUp();
		framesThrough(runner, START, playAt(0));
		runner.input(press(playAt(0, 100)));
		runner.input({ kind: 'swipe', time: 0, serverTime: playAt(0, 150), direction: 'left' });
		runner.input(release(playAt(0, 200)));
		framesThrough(runner, playAt(0), endAt(0) + 50);
		expect(sent[0]?.log.map(([, kind]) => kind)).toEqual(['down', 'up']);
	});

	it('logs no more than the simulation’s 64 inputs', () => {
		const { runner, sent } = setUp(viewOf({ list: ['cuerda'] }));
		const cuerda = schedule(['cuerda'], 1, 10)[0];
		const from = START + msOf(cuerda?.play ?? 0);
		runner.update(from);
		// Taps a step apart, all through the first jump: in the air, they do nothing.
		for (let k = 0; k < 50; k += 1) {
			runner.input(press(from + 5 + k * 17));
			runner.input(release(from + 6 + k * 17));
			runner.update(from + 10 + k * 17);
		}
		framesThrough(runner, from + 900, START + msOf((cuerda?.play ?? 0) + (cuerda?.ticks ?? 0)));
		expect(sent[0]?.log.length).toBeLessThanOrEqual(64);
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
		const goal = letGoAt(view, [], 0, 0);
		framesThrough(runner, START, playAt(0, -10));
		runner.input(press(playAt(0, 1)));
		framesThrough(runner, playAt(0, -10), stepAt(goal - 2));
		runner.input(release(stepAt(goal)));
		framesThrough(runner, stepAt(goal - 2), stepAt(goal + 6));
		// The goal met: the microgame passed, its heart safe, and its play goes on.
		expect(sounds).toEqual(['tap', 'correct']);
		expect(sent).toEqual([]);
		expect(runner.shown(stepAt(goal + 6))).toMatchObject({
			moment: { kind: 'play', i: 0 },
			passed: null,
			run: { goal: 1, cleared: 1, extra: 0, met: true, missed: false },
		});
		// Past the goal, the next balloon blown up and let go in its zone is a point.
		runner.input(press(stepAt(goal + 6)));
		const log: Entry[] = [
			[0, 'down'],
			[goal, 'up'],
		];
		const point = letGoAt(view, log, goal + 6, 1);
		framesThrough(runner, stepAt(goal + 6), stepAt(point - 2));
		runner.input(release(stepAt(point)));
		framesThrough(runner, stepAt(point - 2), stepAt(point + 2));
		expect(sounds).toEqual(['tap', 'correct', 'tap', 'pop']);
		expect(runner.shown(stepAt(point + 2))?.run).toMatchObject({ cleared: 2, extra: 1 });
		expect(sent).toEqual([]);
		framesThrough(runner, stepAt(point + 2), endAt(0) + 50);
		expect(sent).toHaveLength(1);
		expect(sent[0]?.saw).toBe(true);
		expect(ran(view, 0, sent[0]?.log ?? [])).toMatchObject({ passed: true, extra: 1 });
	});

	it('ends the run on a miss past the goal at once, passed, with no failure', () => {
		const { runner, sent, sounds, view } = setUp();
		const goal = letGoAt(view, [], 0, 0);
		framesThrough(runner, START, playAt(0, -10));
		runner.input(press(playAt(0, 1)));
		framesThrough(runner, playAt(0, -10), stepAt(goal - 2));
		runner.input(release(stepAt(goal)));
		// The next balloon let go at once, short of its outline: it goes flat, and the run ends.
		runner.input(press(stepAt(goal + 6)));
		runner.input(release(stepAt(goal + 8)));
		framesThrough(runner, stepAt(goal - 2), stepAt(goal + 12));
		expect(sent).toHaveLength(1);
		expect(sent[0]?.saw).toBe(true);
		expect(ran(view, 0, sent[0]?.log ?? [])).toMatchObject({ passed: true, extra: 0 });
		// Both presses sound as they come; the goal, as the board steps through it; and no miss.
		expect(sounds).toEqual(['tap', 'tap', 'correct']);
		expect(runner.shown(stepAt(goal + 12))).toMatchObject({
			moment: { kind: 'play', i: 0 },
			passed: true,
			run: { met: true, missed: true },
		});
	});

	it('plays sounds at once: the press, and how the play ended', () => {
		const { runner, sounds } = setUp();
		framesThrough(runner, START, playAt(0));
		runner.input(press(playAt(0, 100)));
		runner.input(release(playAt(0, 120)));
		framesThrough(runner, playAt(0), endAt(0) + 50);
		expect(sounds).toEqual(['tap', 'wrong']);
	});

	it('takes nothing before the server’s clock is known', () => {
		const { runner, sent } = setUp();
		framesThrough(runner, START, playAt(0));
		runner.input(press(null));
		runner.input(release(null));
		framesThrough(runner, playAt(0), endAt(0) + 50);
		expect(sent[0]?.log).toEqual([]);
	});

	it('sends nothing and plays no sound where the player watches, and shows each still', () => {
		const sent: Result[] = [];
		const sounds: string[] = [];
		const runner = createRunner({
			send: (result) => sent.push(result),
			sound: (effect) => sounds.push(effect),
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
		framesThrough(runner, START, playAt(0, 2000));
		const half = runner.shown(playAt(0, 2000));
		expect(half?.moment).toMatchObject({ kind: 'play', i: 0, tick: 120 });
		expect(half?.left).toBeCloseTo(0.5, 2);
		expect(half?.passed).toBeNull();
		framesThrough(runner, playAt(0, 2000), endAt(0) + 100);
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

describe('a block at ×2.0, on the view’s times alone', () => {
	const FAST = schedule(LIST, 1, 20);
	const fast = viewOf({ speed: 20 });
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
		}
		expect(runner.shown(at(last.end))?.moment.kind).toBe('after');
		// Half of ×1.0's: a quarter of a second for each order, a fifth for each payoff.
		expect(at(last.play) - at(last.at)).toBe(250);
		expect(at(last.end) - at(last.play + last.ticks)).toBe(200);
	});

	it('shows the last result for its whole payoff, then the next block’s countdown until it starts', () => {
		const { runner, sent } = setUp(fast);
		const ended = at(last.play + last.ticks);
		framesThrough(runner, START, ended + 30);
		expect(sent).toHaveLength(FAST.length);
		// Every result in, the room moves on at once, the next block starting after its pause.
		const next = viewOf({ block: 2, speed: 20, startsAt: at(last.end) + 750 });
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
		const next = viewOf({ block: 2, speed: 20, startsAt: at(last.end) + 750 });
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

// El puente, then El salto, both held and let go, at ×1.0, level 1, from 10 s on the server's clock.
const HOLDS = ['puente', 'salto'] as const;
const HOLD_SLOTS = schedule(HOLDS, 1, 10);

/** The server's time of microgame `i`'s step `tick` in the block of holds. */
const holdAt = (i: number, tick: number): number =>
	START + msOf((HOLD_SLOTS[i]?.play ?? 0) + tick) + 1;

/** How many steps to hold microgame `i` of the block of holds for its stick, or its jump, to reach the next platform's middle. */
function holdFor(view: CambioView, i: number): number {
	const seed = seedAt(view, i);
	if (i === 0) {
		const state = MICROGAME.puente.init(seed, 1, 10);
		const middle = (state.lefts[1] ?? 0) + (state.widths[1] ?? 0) / 2;
		return Math.round((middle - puenteEdge(state, 0)) / state.v);
	}
	const state = MICROGAME.salto.init(seed, 1, 10);
	return Math.round((saltoMid(state, 1) - state.x) / state.r);
}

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
 * A block of `list`, the holds' by default, played on a stage the one button listens to, the page's
 * clock at `time`.
 */
function setUpStage(list: readonly MicrogameId[] = HOLDS) {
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

describe('a hold let go', () => {
	for (const [way, { press: down, release: up }] of Object.entries(WAYS)) {
		it(`plays El puente and El salto by ${way}, each step held logged on the server’s clock`, () => {
			const { sent, view, until, send } = setUpStage();
			for (const [i, id] of HOLDS.entries()) {
				const held = holdFor(view, i);
				until(holdAt(i, 6));
				send(down);
				until(holdAt(i, 6 + held));
				send(up);
				until(START + msOf(HOLD_SLOTS[i]?.end ?? 0));
				const result = sent.find((sent) => sent.i === i);
				expect(result?.log, id).toEqual([
					[6, 'down'],
					[6 + held, 'up'],
				]);
				expect(result?.saw, id).toBe(true);
				expect(run(id, seedAt(view, i), 1, 10, result?.log ?? []).passed, id).toBe(true);
			}
		});
	}

	it('sings each perfect landing’s note, higher with each in a row, in place of its pop', () => {
		const { sounds, view, until, send } = setUpStage();
		// El salto's first two posts, each reached on its middle: the goal, then a point, both perfect.
		const start = MICROGAME.salto.init(seedAt(view, 1), 1, 10);
		let x = start.x;
		let tick = 6;
		for (const k of [1, 2]) {
			const held = Math.round((saltoMid(start, k) - x) / start.r);
			until(holdAt(1, tick));
			send(WAYS.keyboard.press);
			until(holdAt(1, tick + held));
			send(WAYS.keyboard.release);
			x = saltoLanding(start, k - 1, x, held);
			tick += held + start.airTicks + 4;
		}
		until(holdAt(1, tick));
		// El puente, left alone, failed first.
		expect(sounds).toEqual(['wrong', 'tap', 'correct', 'note:1', 'tap', 'note:2']);
	});
});

// Clavar en el tronco, tapped, then Bajar rompiendo, held and let go, at ×1.0, level 1, from 10 s on
// the server's clock.
const TURNS = ['tronco', 'bajar'] as const;
const TURN_SLOTS = schedule(TURNS, 1, 10);

/** The server's time of microgame `i`'s step `tick` in the block of turning things. */
const turnAt = (i: number, tick: number): number =>
	START + msOf((TURN_SLOTS[i]?.play ?? 0) + tick) + 1;

/** The steps at which a tap throws a knife that sticks, the first at each, for the goal's knives. */
function tapsFor(seed: number): number[] {
	const game = MICROGAME.tronco;
	let state = game.init(seed, 1, 10);
	const taps: number[] = [];
	while (taps.length < state.goal) {
		if (state.wait === 0 && state.flying === 0) {
			let thrown = game.step(state, ['down']);
			while (thrown.flying > 0) thrown = game.step(thrown, []);
			if (thrown.n > state.n) {
				taps.push(state.tick);
				state = thrown;
				continue;
			}
		}
		state = game.step(state, []);
	}
	return taps;
}

/**
 * The presses and releases that take the ball through the goal's black rings: each pressed at the
 * first step from which it gets through the next one, and let go as soon as it did.
 */
function holdsFor(seed: number): Entry[] {
	const game = MICROGAME.bajar;
	let state = game.init(seed, 1, 10);
	const log: Entry[] = [];
	while (state.n < state.goal) {
		let held = game.step(state, ['down']);
		while (held.n === state.n && !game.done(held)) held = game.step(held, []);
		if (held.n === state.n) {
			state = game.step(state, []);
			continue;
		}
		log.push([state.tick, 'down'], [held.tick, 'up']);
		state = game.step(held, ['up']);
	}
	return log;
}

describe('a tap and a hold on something that turns', () => {
	for (const [way, { press: down, release: up }] of Object.entries(WAYS)) {
		it(`plays Clavar en el tronco and Bajar rompiendo by ${way}, each logged on the server’s clock`, () => {
			const { sent, view, until, send } = setUpStage(TURNS);
			const taps = tapsFor(seedAt(view, 0));
			for (const tick of taps) {
				until(turnAt(0, tick));
				send(down);
				until(turnAt(0, tick + 1));
				send(up);
			}
			const holds = holdsFor(seedAt(view, 1));
			until(turnAt(1, 0));
			for (const [tick, kind] of holds) {
				until(turnAt(1, tick));
				send(kind === 'down' ? down : up);
			}
			until(START + msOf(TURN_SLOTS[1]?.end ?? 0));
			const logs = [
				taps.flatMap((tick): Entry[] => [
					[tick, 'down'],
					[tick + 1, 'up'],
				]),
				holds,
			];
			for (const [i, id] of TURNS.entries()) {
				const result = sent.find((sent) => sent.i === i);
				expect(result?.log, id).toEqual(logs[i]);
				expect(result?.saw, id).toBe(true);
				expect(run(id, seedAt(view, i), 1, 10, result?.log ?? []).passed, id).toBe(true);
			}
		});
	}
});
