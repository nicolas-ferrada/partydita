// The block as this device runs it, on the server's clock: which microgame shows and how, its board
// played from the one button where the player plays, and each result sent as its play ends, in
// order. Whatever the device missed, as while it was away or reloading, it never plays: the room
// fails it. A microgame the room already decided for the player, as the private view says after a
// reconnection, isn't played again. Where the player only watches, each microgame shows still, at
// its start, and nothing goes out.
import type { SoundEffect } from '@partydita/game-kit';
import type { ButtonInput } from '@partydita/game-kit/oneButton';
import type { CambioPrivateView, CambioView } from '@partydita/protocol';
import { momentAt, playEndOf, playStartOf, seedAt, slotsOf, type Moment } from './block';
import { createAnyBoard, type AnyBoard, type Board } from './board';
import type { Plays } from './plays';
import { TICKS_PER_SECOND, type Entry, type MicrogameId, type Slot, type States } from './sim';

/** One microgame's result, as the room takes it: what the player did, and what the screen showed. */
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
	/** Plays an effect at once, as the player presses and as their play ends. */
	sound(effect: SoundEffect): void;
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
	readonly moment: Moment;
	/** The microgame on screen, or null before the first and after the last. */
	readonly scene: Scene | null;
	/** How far between its last step and the next it is, from 0 to 1. */
	readonly alpha: number;
	/** How much of its play's time is left, from 1 to 0. */
	readonly left: number;
	/** How it ended, as this screen knows it, or null while it plays or where it can't know. */
	readonly passed: boolean | null;
}

export interface Runner {
	/** Takes the views as they come, and whether results may go out now (the phase plays). */
	see(view: CambioView, plays: Plays, own: CambioPrivateView, open: boolean): void;
	/** Moves the board on to `now`, on the server's clock, and sends what ended. */
	update(now: number): void;
	/** Takes an input of the one button. */
	input(input: ButtonInput): void;
	/** What shows at `now`, on the server's clock, or null where nothing plays. */
	shown(now: number): Shown | null;
	/** Sends again every result the room hasn't answered yet, as the room comes back. */
	resend(): void;
}

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

function sceneOf<Id extends MicrogameId>(board: Board<Id>): Scene {
	// A board's id names its state's type: the union can't say so of a generic one.
	return { id: board.id, state: board.state, before: board.before } as Scene;
}

export function createRunner(hooks: RunnerHooks): Runner {
	let view: CambioView | null = null;
	let slots: readonly Slot[] | null = null;
	let plays: Plays = 'watch';
	let open = false;
	let verdicts: readonly (boolean | null)[] = [];
	let held = false;
	// The block's boards, by microgame: those the player plays, and those that only show.
	const boards = new Map<number, AnyBoard>();
	const stills = new Map<number, AnyBoard>();
	// The results, as each play ends, by microgame, and those that went out.
	const results = new Map<number, Result>();
	const sent = new Set<number>();

	const verdictOf = (i: number): boolean | null => verdicts[i] ?? null;
	const playing = (): boolean => plays === 'play' && slots !== null && view !== null;

	/** Microgame `i`'s board, made as it comes, where the player plays it. */
	const boardOf = (i: number): AnyBoard | undefined => {
		const found = boards.get(i);
		if (found !== undefined || view === null || slots === null) return found;
		const slot = slots[i];
		if (slot === undefined || verdictOf(i) !== null || results.has(i)) return undefined;
		const board = createAnyBoard(slot.id, seedAt(view, i), view.level, view.speed);
		boards.set(i, board);
		return board;
	};

	/** Microgame `i`'s scene at its start, for a screen that doesn't play it. */
	const stillOf = (i: number): AnyBoard | undefined => {
		const found = stills.get(i);
		if (found !== undefined || view === null || slots === null) return found;
		const slot = slots[i];
		if (slot === undefined) return undefined;
		const board = createAnyBoard(slot.id, seedAt(view, i), view.level, view.speed);
		stills.set(i, board);
		return board;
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
		see(next, nextPlays, own, nextOpen) {
			if (view?.block !== next.block) {
				boards.clear();
				stills.clear();
				results.clear();
				sent.clear();
			}
			view = next;
			slots = slotsOf(next);
			plays = nextPlays;
			open = nextOpen;
			verdicts =
				own !== null && own.block === next.block
					? own.results.map((verdict) => verdict?.ok ?? null)
					: [];
			flush();
		},

		update(now) {
			if (!playing() || view === null || slots === null) return;
			const moment = momentAt(slots, view.startsAt, now);
			const current =
				moment.kind === 'before' ? -1 : moment.kind === 'after' ? slots.length : moment.i;
			if (moment.kind === 'order' || moment.kind === 'play') boardOf(current);
			for (const [i, board] of boards) {
				if (i < current || (i === current && moment.kind === 'payoff')) board.finish();
				else if (i === current && moment.kind === 'play') {
					board.start(held);
					board.advanceTo(moment.tick);
				}
				if (!board.over || results.has(i)) continue;
				const { passed } = board.outcome();
				results.set(i, { block: view.block, i, log: [...board.log], saw: passed });
				hooks.sound(passed ? 'correct' : 'wrong');
			}
			flush();
		},

		input(input) {
			if (input.kind === 'swipe') return;
			const wasHeld = held;
			held = input.kind === 'press';
			if (!playing() || view === null || slots === null) return;
			if (input.kind === 'press') hooks.sound('tap');
			if (input.serverTime === null) return;
			const moment = momentAt(slots, view.startsAt, input.serverTime);
			if (moment.kind !== 'order' && moment.kind !== 'play') return;
			const board = boardOf(moment.i);
			if (board === undefined) return;
			const kind = input.kind === 'press' ? 'down' : 'up';
			// Through the order, the button's state goes in as the play starts; once it has, as soon as
			// it can.
			if (moment.kind === 'order') {
				if (board.started) board.input(kind, 0);
				return;
			}
			board.start(wasHeld);
			board.input(kind, moment.tick);
		},

		shown(now) {
			if (view === null || slots === null) return null;
			const moment = momentAt(slots, view.startsAt, now);
			if (moment.kind === 'before' || moment.kind === 'after') {
				return { moment, scene: null, alpha: 0, left: 1, passed: null };
			}
			const slot = slots[moment.i];
			const played = boards.get(moment.i);
			const board = played ?? stillOf(moment.i);
			if (slot === undefined || board === undefined) return null;
			const start = playStartOf(slot, view.startsAt);
			const end = playEndOf(slot, view.startsAt);
			const exact = ((now - start) * TICKS_PER_SECOND) / 1000;
			const ended = moment.kind === 'payoff' || played?.over === true;
			const passed = !ended
				? null
				: played !== undefined
					? played.outcome().passed
					: verdictOf(moment.i);
			return {
				moment,
				scene: sceneOf(board),
				alpha: played !== undefined && moment.kind === 'play' ? clamp(exact - played.tick) : 0,
				left: moment.kind === 'order' ? 1 : clamp((end - now) / (end - start)),
				passed,
			};
		},

		resend() {
			for (const i of sent) {
				const result = results.get(i);
				if (result !== undefined && verdictOf(i) === null) hooks.send(result);
			}
			flush();
		},
	};
}
