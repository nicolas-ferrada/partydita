// What the player asks of a game: each action goes out with the step of the snapshot they acted on,
// and how it went is kept for the screen to say. On its way, refused and why, in the game's own
// words for its code, or unanswered, with "Try again" sending it again with the same id, which the
// room never does twice. A press its moment has passed by says nothing, in every game, to players
// and the audience alike, since the screen has moved on, and neither does one the game keeps quiet,
// whose why the screen already shows. Only the latest of each kind says how it went: one the player
// replaced, as a vote they changed, only stops waiting, so that "Try again" never puts back a choice
// they've moved on from. An action its round already guards, which must land across the phase's
// moves, can go without the step.
import type { ActionOutcome } from '@partydita/core';
import { STALE_ERROR_CODES, type Action } from '@partydita/protocol';
import type { GameContext } from './context';

/**
 * What the screen says of the last action that didn't go through, of the kind it `ask`ed, on the step
 * it was sent on: the game's own text for why it was refused, or that it got no answer.
 */
export type AskNote<Kind extends string, Text> =
	| {
			readonly kind: 'refused';
			readonly ask: Kind;
			readonly text: Text;
			readonly step: number;
	  }
	| { readonly kind: 'unanswered'; readonly ask: Kind; readonly step: number };

/** A snapshot, replaced whole by the next one. */
export interface AsksState<Kind extends string, Text> {
	/** What's on its way, oldest first. */
	readonly waiting: readonly Kind[];
	readonly note: AskNote<Kind, Text> | undefined;
}

/** How an action goes. */
export interface AskOptions {
	/**
	 * Whether it carries the step, as every action does unless the game says otherwise: one its round
	 * already guards, which must land even as the phase moves on, goes without it.
	 */
	readonly atStep?: boolean;
}

export interface Asks<Kind extends string, Text> {
	/** A store's subscribe: calls `run` with the state now and on every change. */
	subscribe(run: (state: AsksState<Kind, Text>) => void): () => void;
	readonly state: AsksState<Kind, Text>;
	/**
	 * Sends `action` on `step`, which what's said of how it went names, and settles with how it went
	 * once it's answered or failed, for a game that follows it itself.
	 */
	send(
		kind: Kind,
		action: Action<string>,
		step: number,
		options?: AskOptions,
	): Promise<ActionOutcome>;
	/** Sends the last unanswered action again, if it's still the last one asked. */
	retry(): void;
}

/** Whether a refusal's code says only that the action came too late, which the player isn't told. */
export function isStale(code: string): boolean {
	return (STALE_ERROR_CODES as readonly string[]).includes(code);
}

/**
 * The codes of a press its moment has passed by, which say nothing in every game, as the production
 * client's: the round, turn or question it was for is over (`STALE_ERROR_CODES`), its time ran out
 * or the vote closed (`too_late`), or the phase on screen no longer takes it (`wrong_phase`).
 */
const LATE_CODES: readonly string[] = [...STALE_ERROR_CODES, 'too_late', 'wrong_phase'];

/** Whether a refusal's code says only that the press came after its moment, as `LATE_CODES`. */
export function isLate(code: string): boolean {
	return LATE_CODES.includes(code);
}

/**
 * The asks of a game's screen, over its context's `act`. A refusal says why in the game's own text
 * for its code, `refusalOf`'s, except a late one (`isLate`) and one of the game's `quiet` codes,
 * which say nothing: the screen already shows why, as a turn that moved on.
 */
export function createAsks<Kind extends string, Text>(
	act: GameContext['act'],
	refusalOf: (code: string) => Text,
	{ quiet = [] }: { readonly quiet?: readonly string[] } = {},
): Asks<Kind, Text> {
	let state: AsksState<Kind, Text> = { waiting: [], note: undefined };
	const runs = new Set<(state: AsksState<Kind, Text>) => void>();
	// What's on its way, each by its own number, oldest first.
	let pending: readonly { readonly id: number; readonly kind: Kind }[] = [];
	// The number of the latest action of each kind: only it says how it went.
	const latest = new Map<Kind, number>();
	let count = 0;
	// The last action that got no answer, while its note shows.
	let unanswered:
		| {
				readonly kind: Kind;
				readonly step: number;
				readonly retry: () => Promise<ActionOutcome>;
		  }
		| undefined;

	const set = (note: AskNote<Kind, Text> | undefined): void => {
		state = { waiting: pending.map(({ kind }) => kind), note };
		for (const run of [...runs]) run(state);
	};

	const settle = (id: number, kind: Kind, step: number, outcome: ActionOutcome): void => {
		pending = pending.filter((sent) => sent.id !== id);
		if (latest.get(kind) !== id) {
			set(state.note);
		} else if (
			outcome.ok ||
			(outcome.why === 'refused' && (isLate(outcome.code) || quiet.includes(outcome.code)))
		) {
			// What was said of its kind is over; what was said of another kind stays.
			const over = state.note?.ask === kind;
			if (over) unanswered = undefined;
			set(over ? undefined : state.note);
		} else if (outcome.why === 'refused') {
			unanswered = undefined;
			set({ kind: 'refused', ask: kind, text: refusalOf(outcome.code), step });
		} else {
			unanswered = { kind, step, retry: outcome.retry };
			set({ kind: 'unanswered', ask: kind, step });
		}
	};

	const go = async (
		kind: Kind,
		step: number,
		outcome: Promise<ActionOutcome>,
	): Promise<ActionOutcome> => {
		const id = ++count;
		latest.set(kind, id);
		pending = [...pending, { id, kind }];
		set(undefined);
		const how = await outcome;
		settle(id, kind, step, how);
		return how;
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (now: AsksState<Kind, Text>): void => run(now);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		send(kind, action, step, { atStep = true } = {}) {
			unanswered = undefined;
			return go(kind, step, act(action, atStep ? { atStep: step } : {}));
		},
		retry() {
			const last = unanswered;
			unanswered = undefined;
			if (last) void go(last.kind, last.step, last.retry());
		},
	};
}
