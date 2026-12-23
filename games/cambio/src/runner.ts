// The block as this device runs it, on the server's clock: which microgame shows and how, its board
// played from the one button where the player plays, by taps alone, on past its goal and past any
// miss until its play ends, and each result sent as it does, in order. Whatever the device missed, as
// while it was away or reloading, it never plays: the room fails it. A microgame the room already
// decided for the player, as the private view says after a reconnection, isn't played again. Where
// the player only watches, each microgame shows still, at its start, and nothing goes out. As the
// next block comes, the one before stays on screen until the microgame it shows has had its payoff,
// as the schedule times it.
import type { SoundEffect } from '@partydita/game-kit';
import type { ButtonInput } from '@partydita/game-kit/oneButton';
import type { CambioPrivateView, CambioView } from '@partydita/protocol';
import { fuseLit } from './beat';
import { endsAt, momentAt, playEndOf, playStartOf, seedAt, slotsOf, type Moment } from './block';
import { createAnyBoard, type AnyBoard, type Board } from './board';
import { frozenAt } from './freeze';
import type { Plays } from './plays';
import { runOf, type Run } from './run';
import {
	msOf,
	TICKS_PER_SECOND,
	type Entry,
	type MicrogameId,
	type Slot,
	type States,
} from './sim';

/** One microgame's result, as the room takes it: the player's taps, and what the screen showed. */
export interface Result {
	readonly block: number;
	readonly i: number;
	readonly log: readonly Entry[];
	/** The screen showed it passed. */
	readonly saw: boolean;
}

/** What the runner does outside itself. */
export interface RunnerHooks {
	/** Sends a result to the room, which decides. */
	send(result: Result): void;
	/**
	 * Plays an effect at once: as the player taps, as they clear a microgame's goal, and as they make
	 * each point past it.
	 */
	sound(effect: SoundEffect): void;
	/**
	 * Plays a miss at once, or the end of a play whose goal wasn't reached: one that `costs` the
	 * microgame its heart, as the first before its goal does, or one that costs nothing more.
	 */
	miss(costs: boolean): void;
	/** Plays a perfect's note at once, the `streak`-th in a row, in place of a point's effect. */
	note(streak: number): void;
}

/** A microgame's scene: its state, and before its last step, which a frame draws between. */
export type Scene = {
	readonly [Id in MicrogameId]: {
		readonly id: Id;
		readonly state: States[Id];
		readonly before: States[Id];
	};
}[MicrogameId];

/** What the stage draws at a moment. */
export interface Shown {
	/**
	 * The view of the block on screen, and how this device took it: the block before, while the
	 * microgame it showed as the next one came ends.
	 */
	readonly view: CambioView;
	readonly plays: Plays;
	readonly moment: Moment;
	/** The microgame on screen, or null before the first and after the last. */
	readonly scene: Scene | null;
	/** Its place in its block, as the schedule gives it, or null with no microgame. */
	readonly slot: Slot | null;
	/** How far between its last step and the next it is, from 0 to 1. */
	readonly alpha: number;
	/** How much of its play's time is left, from 1 to 0. */
	readonly left: number;
	/** How long its order lasts, in milliseconds, as the schedule gives it: 0 with no microgame. */
	readonly orderMs: number;
	/** How far through its order it is, from 0 to 1, and 1 once its play starts: 0 with no microgame. */
	readonly orderAt: number;
	/** Its play's last beats before the change: the time bar burns as a fuse. */
	readonly lit: boolean;
	/** Its payoff's first instant, as the change lands: the stage holds still. */
	readonly frozen: boolean;
	/** How it ended, as this screen knows it, or null while it plays or where it can't know. */
	readonly passed: boolean | null;
	/** How the player's run goes in it, as the state on screen says, or null with no microgame. */
	readonly run: Run | null;
	/** The player's misses in it so far, an end with its goal not reached one too. */
	readonly misses: number;
	/**
	 * The block's microgames this device saw the player fail, by index, as each fails: the same list
	 * until another does.
	 */
	readonly fails: readonly number[];
}

export interface Runner {
	/**
	 * Takes the views as they come, at `now` on the server's clock, or null before it's known, and
	 * whether results may go out now (the phase plays).
	 */
	see(
		view: CambioView,
		plays: Plays,
		own: CambioPrivateView,
		open: boolean,
		now: number | null,
	): void;
	/** Moves the board on to `now`, on the server's clock, and sends what ended. */
	update(now: number): void;
	/** Takes an input of the one button. */
	input(input: ButtonInput): void;
	/** What shows at `now`, on the server's clock, or null where nothing plays. */
	shown(now: number): Shown | null;
	/** Sends again every result the room hasn't answered yet, as the room comes back. */
	resend(): void;
}

/** A block as this device takes it, with its boards. */
interface Block {
	view: CambioView;
	slots: readonly Slot[] | null;
	plays: Plays;
	/** The room's verdicts on the player's own results in it, by microgame. */
	verdicts: readonly (boolean | null)[];
	/** Its boards, by microgame: those the player plays, and those that only show. */
	readonly boards: Map<number, AnyBoard>;
	readonly stills: Map<number, AnyBoard>;
	/** What the player heard of each board so far, by microgame. */
	readonly heard: Map<number, Heard>;
	/** The microgames failed on this device, by index. */
	fails: readonly number[];
}

/** What the player heard of a board: each moment cleared and each miss sounds once. */
interface Heard {
	readonly cleared: number;
	readonly misses: number;
	/** The pause after a miss had this many steps left: more, and another miss came. */
	readonly hurt: number;
	/** A miss had already cost the microgame. */
	readonly missed: boolean;
}

const NOTHING_HEARD: Heard = { cleared: 0, misses: 0, hurt: 0, missed: false };

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

function sceneOf<Id extends MicrogameId>(board: Board<Id>): Scene {
	// A board's id names its state's type: the union can't say so of a generic one.
	return { id: board.id, state: board.state, before: board.before } as Scene;
}

/** Microgame `i`'s scene at its start, for a screen that doesn't play it. */
function stillOf(block: Block, i: number): AnyBoard | undefined {
	const found = block.stills.get(i);
	const slot = block.slots?.[i];
	if (found !== undefined || slot === undefined) return found;
	const still = createAnyBoard(slot.id, seedAt(block.view, i), block.view.level, block.view.speed);
	block.stills.set(i, still);
	return still;
}

/** What shows of `block` at `now`. */
function shownOf(block: Block, now: number): Shown | null {
	const { view, slots, plays } = block;
	if (slots === null) return null;
	const moment = momentAt(slots, view.startsAt, now);
	if (moment.kind === 'before' || moment.kind === 'after') {
		return {
			view,
			plays,
			moment,
			scene: null,
			slot: null,
			alpha: 0,
			left: 1,
			orderMs: 0,
			orderAt: 0,
			lit: false,
			frozen: false,
			passed: null,
			run: null,
			misses: 0,
			fails: block.fails,
		};
	}
	const slot = slots[moment.i];
	const played = block.boards.get(moment.i);
	const board = played ?? stillOf(block, moment.i);
	if (slot === undefined || board === undefined) return null;
	const order = view.startsAt + msOf(slot.at);
	const start = playStartOf(slot, view.startsAt);
	const end = playEndOf(slot, view.startsAt);
	const exact = ((now - start) * TICKS_PER_SECOND) / 1000;
	const ended = moment.kind === 'payoff' || played?.over === true;
	const passed = !ended
		? null
		: played !== undefined
			? played.outcome().passed
			: (block.verdicts[moment.i] ?? null);
	const scene = sceneOf(board);
	return {
		view,
		plays,
		moment,
		scene,
		slot,
		alpha: played !== undefined && moment.kind === 'play' ? clamp(exact - played.tick) : 0,
		left: moment.kind === 'order' ? 1 : clamp((end - now) / (end - start)),
		orderMs: start - order,
		orderAt: moment.kind === 'order' ? clamp((now - order) / (start - order)) : 1,
		lit: moment.kind === 'play' && fuseLit(end, view.speed, now),
		frozen: frozenAt(end, view.startsAt + msOf(slot.end) - end, now),
		passed,
		run: runOf(scene),
		misses: block.heard.get(moment.i)?.misses ?? 0,
		fails: block.fails,
	};
}

export function createRunner(hooks: RunnerHooks): Runner {
	let block: Block | null = null;
	// The block before, on screen until `until` on the server's clock.
	let ending: { readonly block: Block; readonly until: number } | null = null;
	let open = false;
	// The results, as each play ends, by microgame, and those that went out.
	const results = new Map<number, Result>();
	const sent = new Set<number>();

	/** The block and its slots, where the player plays it. */
	const playing = (): { readonly block: Block; readonly slots: readonly Slot[] } | null =>
		block !== null && block.plays === 'play' && block.slots !== null
			? { block, slots: block.slots }
			: null;

	/** Microgame `i`'s board, made as it comes, where the player plays it. */
	const boardOf = (i: number): AnyBoard | undefined => {
		const current = playing();
		if (current === null) return undefined;
		const { view, boards, verdicts } = current.block;
		const found = boards.get(i);
		const slot = current.slots[i];
		if (found !== undefined || slot === undefined) return found;
		if ((verdicts[i] ?? null) !== null || results.has(i)) return undefined;
		const board = createAnyBoard(slot.id, seedAt(view, i), view.level, view.speed);
		boards.set(i, board);
		return board;
	};

	/** Sounds what happened on `current`'s microgame `i`'s board since the last frame, once each. */
	const hear = (current: Block, i: number, board: AnyBoard): void => {
		const { goal, cleared, streak, missed } = runOf(sceneOf(board));
		const before = current.heard.get(i) ?? NOTHING_HEARD;
		if (cleared > before.cleared) {
			const met = before.cleared < goal && cleared >= goal;
			if (met && !missed) hooks.sound('correct');
			// A perfect, the moment just cleared, sings its note; any other point pops.
			if (streak > 0) hooks.note(streak);
			else if (!met && cleared > goal) hooks.sound('pop');
		}
		const { hurt } = board.state;
		// The first miss before the goal, or another pause after one: a frame may find it over already.
		const again = hurt > before.hurt || (missed && !before.missed);
		// Its time up with the goal not reached is a miss too, where none had cost it yet.
		const late = !again && !missed && board.over && !results.has(i) && !board.outcome().passed;
		if (again || late) {
			const costs = late || (missed && !before.missed);
			if (costs) current.fails = [...current.fails, i];
			hooks.miss(costs);
		}
		const misses = before.misses + (again || late ? 1 : 0);
		current.heard.set(i, { cleared, misses, hurt, missed });
	};

	const flush = (): void => {
		if (!open) return;
		for (const [i, result] of results) {
			if (sent.has(i)) continue;
			sent.add(i);
			hooks.send(result);
		}
	};

	return {
		see(next, plays, own, nextOpen, now) {
			if (block?.view.block !== next.block) {
				const until =
					block === null || block.slots === null || now === null
						? null
						: endsAt(block.slots, block.view.startsAt, next.startsAt, now);
				ending = block === null || until === null ? null : { block, until };
				block = {
					view: next,
					slots: null,
					plays,
					verdicts: [],
					boards: new Map(),
					stills: new Map(),
					heard: new Map(),
					fails: [],
				};
				results.clear();
				sent.clear();
			}
			block.view = next;
			block.slots = slotsOf(next);
			block.plays = plays;
			block.verdicts =
				own !== null && own.block === next.block
					? own.results.map((verdict) => verdict?.ok ?? null)
					: [];
			open = nextOpen;
			flush();
		},

		update(now) {
			const current = playing();
			if (current === null) return;
			const { slots } = current;
			const { view, boards } = current.block;
			const moment = momentAt(slots, view.startsAt, now);
			const index =
				moment.kind === 'before' ? -1 : moment.kind === 'after' ? slots.length : moment.i;
			if (moment.kind === 'order' || moment.kind === 'play') boardOf(index);
			for (const [i, board] of boards) {
				if (i < index || (i === index && moment.kind === 'payoff')) board.finish();
				else if (i === index && moment.kind === 'play') board.advanceTo(moment.tick);
				hear(current.block, i, board);
				if (!board.over || results.has(i)) continue;
				const { passed } = board.outcome();
				results.set(i, { block: view.block, i, log: [...board.log], saw: passed });
			}
			flush();
		},

		input(input) {
			// A tap is the button going down: how long it stays down, and what it does before the play
			// starts, as in its order, is nothing.
			if (input.kind !== 'press') return;
			const current = playing();
			if (current === null) return;
			hooks.sound('tap');
			if (input.serverTime === null) return;
			const moment = momentAt(current.slots, current.block.view.startsAt, input.serverTime);
			if (moment.kind === 'play') boardOf(moment.i)?.tap(moment.tick);
		},

		shown(now) {
			if (ending !== null && now < ending.until) return shownOf(ending.block, now);
			return block === null ? null : shownOf(block, now);
		},

		resend() {
			const verdicts = block?.verdicts ?? [];
			for (const i of sent) {
				const result = results.get(i);
				if (result !== undefined && (verdicts[i] ?? null) === null) hooks.send(result);
			}
			flush();
		},
	};
}
