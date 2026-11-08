// What the player asks of the game: each action goes out with the step of the snapshot they acted
// on, and how it went is kept for the screen to say. On its way, refused and why, or unanswered,
// with "Try again" sending it again with the same id, which the room never does twice. One that came
// too late says nothing, since the screen has moved on. Only the latest of each kind says how it
// went: one the player replaced, as a vote they changed, only stops waiting, so that "Try again"
// never puts back a choice they've moved on from.
import type { ActionOutcome, GameContext } from '@partydita/game-kit';
import type { Action } from '@partydita/protocol';
import { isStale, refusalOf, type RefusalText } from './refusals';

/** What an action asks for, as the screen tells them apart. */
export type AskKind =
	| 'ack'
	| 'clue'
	| 'mark'
	| 'ready'
	| 'vote'
	| 'guess'
	| 'skip'
	| 'startVote'
	| 'next'
	| 'finish'
	| 'end';

/**
 * What the screen says of the last action that didn't go through, of the kind it `ask`ed, on the step
 * it was sent on.
 */
export type AskNote =
	| {
			readonly kind: 'refused';
			readonly ask: AskKind;
			readonly text: RefusalText;
			readonly step: number;
	  }
	| { readonly kind: 'unanswered'; readonly ask: AskKind; readonly step: number };

/** A snapshot, replaced whole by the next one. */
export interface AsksState {
	/** What's on its way, oldest first. */
	readonly waiting: readonly AskKind[];
	readonly note: AskNote | undefined;
}

export interface Asks {
	/** A store's subscribe: calls `run` with the state now and on every change. */
	subscribe(run: (state: AsksState) => void): () => void;
	readonly state: AsksState;
	/** Sends `action` on `step`, and settles once it's answered or failed. */
	send(kind: AskKind, action: Action<string>, step: number): Promise<void>;
	/** Sends the last unanswered action again, if it's still the last one asked. */
	retry(): void;
}

export function createAsks(act: GameContext['act']): Asks {
	let state: AsksState = { waiting: [], note: undefined };
	const runs = new Set<(state: AsksState) => void>();
	// What's on its way, each by its own number, oldest first.
	let pending: readonly { readonly id: number; readonly kind: AskKind }[] = [];
	// The number of the latest action of each kind: only it says how it went.
	const latest = new Map<AskKind, number>();
	let count = 0;
	// The last action that got no answer, while its note shows.
	let unanswered:
		| {
				readonly kind: AskKind;
				readonly step: number;
				readonly retry: () => Promise<ActionOutcome>;
		  }
		| undefined;

	const set = (note: AskNote | undefined): void => {
		state = { waiting: pending.map(({ kind }) => kind), note };
		for (const run of [...runs]) run(state);
	};

	const settle = (id: number, kind: AskKind, step: number, outcome: ActionOutcome): void => {
		pending = pending.filter((sent) => sent.id !== id);
		if (latest.get(kind) !== id) {
			set(state.note);
		} else if (outcome.ok || (outcome.why === 'refused' && isStale(outcome.code))) {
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

	const go = async (kind: AskKind, step: number, outcome: Promise<ActionOutcome>) => {
		const id = ++count;
		latest.set(kind, id);
		pending = [...pending, { id, kind }];
		set(undefined);
		settle(id, kind, step, await outcome);
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (now: AsksState): void => run(now);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		send(kind, action, step) {
			unanswered = undefined;
			return go(kind, step, act(action, { atStep: step }));
		},
		retry() {
			const last = unanswered;
			unanswered = undefined;
			if (last) void go(last.kind, last.step, last.retry());
		},
	};
}
