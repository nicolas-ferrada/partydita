// The player's work in a turn, a phrase, a drawing or a description, and what goes when, as the
// API's contract asks: what's on screen goes as a draft once it stays the same for the contract's
// pause, after each stroke or each change to the words; "Listo" delivers it; and as the turn's time
// runs out on the server's clock, what's on screen goes once more as a draft, by itself, even after
// "Listo", since the room may have lost the earlier one. Only what the player made on this screen
// goes: one who came back mid-turn with nothing on it sends nothing over what the room holds. While
// the room opens again nothing goes, and back, the draft goes again, and so does the last one where
// the time ran out meanwhile. The work goes as it travels: the words, or the drawing's base64.
import {
	READ_EVERY_MS,
	type ActionOutcome,
	type ServerClock,
	type Timers,
} from '@partydita/game-kit';
import { DOODLE_DRAFT } from '@partydita/protocol';

/** The turn as the work follows it, from each snapshot. */
export interface WorkTurn {
	readonly turn: number;
	/** When the turn's time runs out, on the server's clock: earlier once most delivered. */
	readonly endsAt: number;
	/** The room is live: while it opens again, nothing goes. */
	readonly live: boolean;
	/** The player works this turn: seated, with their own part of it. */
	readonly works: boolean;
}

/** A snapshot, replaced whole by the next one. */
export interface WorkState {
	/** The turn the work is for, or null before it sees one. */
	readonly turn: number | null;
	/** The work on screen, as it travels. */
	readonly wire: string;
	/** What this screen delivered that the room took this turn, or null. */
	readonly delivered: string | null;
	/** The turn's time ran out on this screen: the work is what it is. */
	readonly ended: boolean;
}

export interface Work {
	/** A store's subscribe: calls `run` with the state now and on every change. */
	subscribe(run: (state: WorkState) => void): () => void;
	readonly state: WorkState;
	/** The turn now, on every snapshot. Another turn starts the work over. */
	see(turn: WorkTurn): void;
	/** The work on screen now, on every change: a stroke, an undo, a word. */
	change(wire: string): void;
	/** "Listo": delivers the work on screen. */
	deliver(): void;
	/** The screen goes: nothing more is timed. */
	stop(): void;
}

export interface WorkOptions {
	/** Sends the draft of `turn`, and settles with how it went. */
	readonly draft: (turn: number, wire: string) => Promise<ActionOutcome>;
	/** Delivers the work of `turn`, and settles with how it went, or with null where nothing went. */
	readonly done: (turn: number, wire: string) => Promise<ActionOutcome | null>;
	readonly clock: ServerClock;
	readonly timers: Timers;
}

export function createWork({ draft, done, clock, timers }: WorkOptions): Work {
	let at: WorkTurn | undefined;
	let state: WorkState = { turn: null, wire: '', delivered: null, ended: false };
	const runs = new Set<(state: WorkState) => void>();
	// The player made something on this screen this turn.
	let touched = false;
	// What the room holds as the draft: undefined where it may not have the last one sent.
	let drafted: string | undefined;
	// Each delivery has its number, and only the latest one's answer says what the room took.
	let deliveries = 0;
	// The last draft went as the time ran out.
	let last = false;
	let pause: number | undefined;
	let end: number | undefined;

	const set = (change: Partial<WorkState>): void => {
		state = { ...state, ...change };
		for (const run of [...runs]) run(state);
	};

	const cancelPause = (): void => {
		if (pause !== undefined) timers.clearTimeout(pause);
		pause = undefined;
	};
	const cancelEnd = (): void => {
		if (end !== undefined) timers.clearTimeout(end);
		end = undefined;
	};

	const goes = (): boolean => touched && at?.works === true && at.live;

	const sendDraft = (): void => {
		cancelPause();
		if (!goes() || !at) return;
		const { wire } = state;
		if (wire === drafted) return;
		drafted = wire;
		const { turn } = at;
		void draft(turn, wire).then((outcome) => {
			// One that may not have reached the room goes again with the next change, or as it's back.
			if (!outcome.ok && at?.turn === turn && drafted === wire) drafted = undefined;
		});
	};

	// The last draft goes once, as the time runs out, or as the room comes back after it did.
	const sendLast = (): void => {
		if (!state.ended || last || !goes() || !at) return;
		last = true;
		cancelPause();
		drafted = state.wire;
		void draft(at.turn, state.wire);
	};

	// The clock's estimate of the server's time moves as its pings answer, after a join or a
	// reconnect, and a wait counted once would send late or early: the clock is read again as often
	// as a countdown reads it, so that the last draft goes as the header's timer reaches 0.
	const watchEnd = (): void => {
		cancelEnd();
		if (!at?.works || state.ended) return;
		const now = clock.now();
		if (now !== null && at.endsAt <= now) {
			set({ ended: true });
			return sendLast();
		}
		const left = now === null ? READ_EVERY_MS : at.endsAt - now;
		end = timers.setTimeout(watchEnd, Math.min(left, READ_EVERY_MS));
	};

	const start = (next: WorkTurn): void => {
		cancelPause();
		cancelEnd();
		touched = false;
		drafted = undefined;
		last = false;
		set({ turn: next.turn, wire: '', delivered: null, ended: false });
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (now: WorkState): void => run(now);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		see(next) {
			const other = at === undefined || at.turn !== next.turn;
			const back = !other && at?.live === false && next.live;
			if (other) start(next);
			at = next;
			watchEnd();
			if (!back) return;
			// The room may have lost what went out with the socket, and what was made meanwhile.
			drafted = undefined;
			last = false;
			if (state.ended) sendLast();
			else sendDraft();
		},
		change(wire) {
			if (at === undefined || state.ended || wire === state.wire) return;
			touched = true;
			set({ wire });
			cancelPause();
			// Held while the room opens again: it goes as the room comes back.
			if (goes()) pause = timers.setTimeout(sendDraft, DOODLE_DRAFT.pauseMs);
		},
		deliver() {
			if (!at?.works || !at.live || state.ended) return;
			const { turn } = at;
			const { wire } = state;
			const id = ++deliveries;
			cancelPause();
			drafted = wire;
			void done(turn, wire).then((outcome) => {
				if (outcome?.ok === true && id === deliveries && at?.turn === turn) {
					set({ delivered: wire });
				}
			});
		},
		stop() {
			cancelPause();
			cancelEnd();
		},
	};
}
