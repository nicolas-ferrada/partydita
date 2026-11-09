// The player's but in the round's writing, and what goes when, as the API's contract asks and the
// production client sends it. What the field holds goes as a draft once the player stops typing for
// the contract's pause, an emptied field too, so that an old draft never plays as their but; Send
// writes it; and as the writing's time runs out on the server's clock, what the field holds is
// written once more, by itself, where it isn't the but the room has. While the room opens again
// nothing goes, and back, the draft goes again where the room may not have it, and so does the last
// write where the time ran out meanwhile. What the room holds comes into the field only where it's
// empty and the player never typed in it this round. A press of "Another idea" asks once, until its
// answer comes. Nothing it holds is ever logged.
import {
	READ_EVERY_MS,
	type ActionOutcome,
	type ServerClock,
	type Timers,
} from '@partydita/game-kit';
import { RATE_DRAFT } from '@partydita/protocol';

/** The round's writing as the but follows it, from each snapshot. */
export interface ButRound {
	readonly round: number;
	/** When the writing's time runs out, on the server's clock. */
	readonly writeEndsAt: number;
	/** The room is live: while it opens again, nothing goes. */
	readonly live: boolean;
	/** The player writes this round: they have a seat and a number. */
	readonly writes: boolean;
	/** The player's but as the room holds it, as the server cleaned it, or null. */
	readonly held: string | null;
}

/** The last but written this round, trimmed, and whether it went by itself as the time ran out. */
export interface Wrote {
	readonly text: string;
	readonly byItself: boolean;
}

/** A snapshot, replaced whole by the next one. */
export interface ButState {
	/** The round the field is for, or null before it sees one. */
	readonly round: number | null;
	/** What the field holds, as the player typed it. */
	readonly text: string;
	/** What this screen last wrote that the room took this round, trimmed, or null. */
	readonly taken: string | null;
	readonly wrote: Wrote | null;
	/** Another idea is asked for, and its answer hasn't come. */
	readonly asking: boolean;
}

export interface But {
	/** A store's subscribe: calls `run` with the state now and on every change. */
	subscribe(run: (state: ButState) => void): () => void;
	readonly state: ButState;
	/** The round's writing now, on every snapshot. Another round starts the field over. */
	see(round: ButRound): void;
	/** What the field holds now, on every change, as the player types or takes an idea. */
	type(text: string): void;
	/** Send, or Enter: writes what the field holds. */
	send(): void;
	/** "Another idea". */
	idea(): void;
	/** The screen goes: nothing more is timed. */
	stop(): void;
}

export interface ButOptions {
	/** Writes the but of `round`, and settles with how it went, or with null where nothing went. */
	readonly write: (round: number, text: string) => Promise<ActionOutcome | null>;
	/** Sends the draft of `round`, and settles with how it went. */
	readonly draft: (round: number, text: string) => Promise<ActionOutcome>;
	/** Asks for another idea in `round`, and settles with how it went, or with null where nothing went. */
	readonly idea: (round: number) => Promise<ActionOutcome | null>;
	readonly clock: ServerClock;
	readonly timers: Timers;
}

export function createBut({ write, draft, idea, clock, timers }: ButOptions): But {
	let at: ButRound | undefined;
	let state: ButState = { round: null, text: '', taken: null, wrote: null, asking: false };
	const runs = new Set<(state: ButState) => void>();
	// The player typed in the field this round, which what the room holds never goes over.
	let touched = false;
	// What the room holds as the player's draft: '' for none, or undefined where it may not have the
	// last one sent, which goes again.
	let drafted: string | undefined = '';
	// Each write has its number, and only the latest one's answer says what the room took.
	let writes = 0;
	// The writing's time ran out on this screen, and whether what the field held went then.
	let ended = false;
	let last = false;
	let pause: number | undefined;
	let end: number | undefined;

	const set = (change: Partial<ButState>): void => {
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

	/** The field's words are the but the room has: as this screen wrote it, or as the room keeps it. */
	const isTaken = (words: string): boolean => words === state.taken || words === at?.held;

	const sendDraft = (): void => {
		cancelPause();
		if (!at?.writes || !at.live) return;
		const { text } = state;
		if (text === drafted || isTaken(text.trim())) return;
		drafted = text;
		const { round } = at;
		void draft(round, text).then((outcome) => {
			// One that may not have reached the room goes again with the next change, or as it's back.
			if (!outcome.ok && at?.round === round && drafted === text) drafted = undefined;
		});
	};

	const writeField = (byItself: boolean): void => {
		if (!at?.writes || !at.live) return;
		const text = state.text.trim();
		if (text === '') return;
		const { round } = at;
		const id = ++writes;
		set({ wrote: { text, byItself } });
		void write(round, text).then((outcome) => {
			if (outcome?.ok === true && id === writes && at?.round === round) set({ taken: text });
		});
	};

	// The last write goes once, as the time runs out, or as the room comes back after it did.
	const writeLast = (): void => {
		if (!ended || last || !at?.writes || !at.live) return;
		last = true;
		if (!isTaken(state.text.trim())) writeField(true);
	};

	// The clock's estimate of the server's time moves as its pings answer, after a join or a
	// reconnect, and a wait counted once would write late or early: the clock is read again as often
	// as a countdown reads it, so that the last write goes as the header's timer reaches 0.
	const watchEnd = (): void => {
		cancelEnd();
		if (!at?.writes || ended) return;
		const now = clock.now();
		if (now !== null && at.writeEndsAt <= now) {
			ended = true;
			return writeLast();
		}
		const left = now === null ? READ_EVERY_MS : at.writeEndsAt - now;
		end = timers.setTimeout(watchEnd, Math.min(left, READ_EVERY_MS));
	};

	const start = (next: ButRound): void => {
		cancelPause();
		cancelEnd();
		at = next;
		touched = false;
		drafted = '';
		ended = false;
		last = false;
		set({ round: next.round, text: next.held ?? '', taken: null, wrote: null, asking: false });
	};

	// Only into a field that holds nothing and the player never typed in.
	const refill = (): void => {
		if (at?.held == null || touched || state.text !== '') return;
		set({ text: at.held });
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (now: ButState): void => run(now);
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
			const other = at === undefined || at.round !== next.round;
			const back = !other && at?.live === false && next.live;
			if (other) start(next);
			at = next;
			if (!other) refill();
			watchEnd();
			if (!back) return;
			// The room may have lost what went out with the socket, and what was typed meanwhile.
			sendDraft();
			writeLast();
		},
		type(text) {
			if (at === undefined || text === state.text) return;
			touched = true;
			set({ text });
			cancelPause();
			// Held while the room opens again: it goes as the room comes back.
			if (at.writes && at.live) pause = timers.setTimeout(sendDraft, RATE_DRAFT.pauseMs);
		},
		send() {
			writeField(false);
		},
		idea() {
			if (!at?.writes || !at.live || state.asking) return;
			const { round } = at;
			set({ asking: true });
			void idea(round).then(() => {
				if (at?.round === round) set({ asking: false });
			});
		},
		stop() {
			cancelPause();
			cancelEnd();
		},
	};
}
