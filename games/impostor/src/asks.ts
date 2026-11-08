// What the player asks of the game: each action goes out with the step of the snapshot they acted
// on, and how it went is kept for the screen to say. On its way, refused and why, or unanswered,
// with "Try again" sending it again with the same id, which the room never does twice. One that came
// too late says nothing, since the screen has moved on.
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

/** What the screen says of the last action that didn't go through, on the step it was sent on. */
export type AskNote =
	| { readonly kind: 'refused'; readonly text: RefusalText; readonly step: number }
	| { readonly kind: 'unanswered'; readonly step: number };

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
	// The last action that got no answer, while nothing was asked after it.
	let unanswered:
		| {
				readonly kind: AskKind;
				readonly step: number;
				readonly retry: () => Promise<ActionOutcome>;
		  }
		| undefined;

	const set = (next: AsksState): void => {
		state = next;
		for (const run of [...runs]) run(state);
	};

	const settle = (kind: AskKind, step: number, outcome: ActionOutcome): void => {
		const at = state.waiting.indexOf(kind);
		const waiting = at < 0 ? state.waiting : state.waiting.filter((_, i) => i !== at);
		if (outcome.ok) {
			set({ waiting, note: undefined });
		} else if (outcome.why === 'refused') {
			const note = isStale(outcome.code)
				? undefined
				: { kind: 'refused' as const, text: refusalOf(outcome.code), step };
			set({ waiting, note });
		} else {
			unanswered = { kind, step, retry: outcome.retry };
			set({ waiting, note: { kind: 'unanswered', step } });
		}
	};

	const go = async (kind: AskKind, step: number, outcome: Promise<ActionOutcome>) => {
		set({ waiting: [...state.waiting, kind], note: undefined });
		settle(kind, step, await outcome);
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
