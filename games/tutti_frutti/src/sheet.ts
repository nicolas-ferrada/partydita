// The player's sheet in a round's writing: what each category's field holds, and when it goes to the
// server, as the API's contract asks, the whole sheet each time and never at each key: once the
// player stops typing for a moment, as a field loses the focus, before STOP! and with it, and once
// more as the writing locks, as someone calls STOP! or its time runs out on the server's clock. While the room
// opens again nothing goes, and back, the sheet goes again where it differs from what the server
// has. What the server has comes into the fields the player left empty and never typed in, never
// over what they wrote; where no private view says it, as in the audience, what the device kept of
// the round fills the sheet as the round comes, and goes once more. The last save says whether it
// went: sent, too late, or maybe not, which the player can send again. Nothing it holds is ever
// logged.
import {
	isStale,
	READ_EVERY_MS,
	type ActionOutcome,
	type ServerClock,
	type Timers,
} from '@partydita/game-kit';

/** How long the player stops typing before the sheet goes, as the production client waits. */
export const SAVE_PAUSE_MS = 1_500;

/** Answers by category id, an empty one for a category with none. */
export type Answers = Readonly<Record<string, string>>;

/** The round's writing as the sheet follows it, from each snapshot. */
export interface SheetRound {
	readonly round: number;
	/** The round's categories, by id, in their order on the sheet. */
	readonly categories: readonly string[];
	/** The writing is open: as someone calls STOP!, it closes, and the sheet locks. */
	readonly open: boolean;
	/** When the writing's time runs out, on the server's clock: the sheet locks then. */
	readonly writeEndsAt: number;
	/** The room is live: while it opens again, nothing goes. */
	readonly live: boolean;
	/** The answers the server has, as the player's private view says, or null. */
	readonly saved: Answers | null;
	/**
	 * The answers this device kept of the round, where no private view says what the server has,
	 * as in the audience: they fill the sheet as the round comes, unless the server says, and go
	 * once more, since the server may not have had the last of them.
	 */
	readonly kept?: Answers | null;
}

/**
 * How the last save went, once the sheet locked: on its way, or waiting for the room to come back;
 * sent; too late; or maybe not, unanswered or refused, which the player can send again.
 */
export type Delivery = 'sending' | 'sent' | 'late' | 'unsure';

/** A snapshot, replaced whole by the next one. */
export interface SheetState {
	/** The round the sheet is for, or null before it sees one. */
	readonly round: number | null;
	/** What each category's field holds, as the player typed it. */
	readonly texts: Answers;
	/** The writing is over for the player: nothing more is typed or sent but the last save. */
	readonly locked: boolean;
	/** How the last save went, or null before the sheet locks. */
	readonly delivery: Delivery | null;
}

export interface Sheet {
	/** A store's subscribe: calls `run` with the state now and on every change. */
	subscribe(run: (state: SheetState) => void): () => void;
	readonly state: SheetState;
	/** The round's writing now, on every snapshot. Another round starts the sheet over. */
	see(round: SheetRound): void;
	/** What the field of the category `id` holds now, on every change. */
	type(id: string, text: string): void;
	/** A field lost the focus. */
	leave(): void;
	/**
	 * The player calls STOP!. A refused one saves nothing, so what changed since the last save goes
	 * first: the server then says which field holds a word that isn't allowed.
	 */
	basta(): void;
	/** Sends the last save again, where it may not have gone through. */
	retry(): void;
	/** The screen goes: nothing more is timed. */
	stop(): void;
}

export interface SheetOptions {
	/** Saves the answers of `round`, and settles with how it went. */
	readonly save: (round: number, answers: Answers) => Promise<ActionOutcome>;
	/** Calls STOP! with the answers of `round`. */
	readonly basta: (round: number, answers: Answers) => void;
	readonly clock: ServerClock;
	readonly timers: Timers;
}

export function createSheet({ save, basta, clock, timers }: SheetOptions): Sheet {
	let at: SheetRound | undefined;
	let state: SheetState = { round: null, texts: {}, locked: false, delivery: null };
	const runs = new Set<(state: SheetState) => void>();
	// The fields the player typed in this round, which what the server has never goes over.
	let touched = new Set<string>();
	// The sheet the server has, or that's on its way, as a key, or undefined where it may have none.
	let sent: string | undefined;
	let pause: number | undefined;
	let end: number | undefined;
	// Each last save has its number, and only the latest says how it went, with how to send it
	// again where it got no answer. Undefined while it waits for the room to come back.
	let count = 0;
	let final: { readonly id: number; readonly again?: () => Promise<ActionOutcome> } | undefined;

	const set = (change: Partial<SheetState>): void => {
		state = { ...state, ...change };
		for (const run of [...runs]) run(state);
	};

	/** The sheet as it goes out: every category, trimmed, an empty one for a field with nothing. */
	const answersOf = (texts: Answers): Answers =>
		Object.fromEntries((at?.categories ?? []).map((id) => [id, (texts[id] ?? '').trim()]));
	const keyOf = (texts: Answers): string => JSON.stringify(Object.values(answersOf(texts)));

	const cancelPause = (): void => {
		if (pause !== undefined) timers.clearTimeout(pause);
		pause = undefined;
	};
	const cancelEnd = (): void => {
		if (end !== undefined) timers.clearTimeout(end);
		end = undefined;
	};

	const draft = (): void => {
		cancelPause();
		if (!at?.live || state.locked) return;
		const key = keyOf(state.texts);
		if (key === sent) return;
		sent = key;
		const { round } = at;
		void save(round, answersOf(state.texts)).then((outcome) => {
			// One that didn't go through goes again with the next change, blur or lock.
			if (!outcome.ok && at?.round === round && sent === key) sent = undefined;
		});
	};

	const heard = (id: number, outcome: ActionOutcome): void => {
		if (final?.id !== id) return;
		if (outcome.ok) set({ delivery: 'sent' });
		else if (outcome.why === 'refused') {
			const late = outcome.code === 'too_late' || isStale(outcome.code);
			set({ delivery: late ? 'late' : 'unsure' });
		} else {
			final = { id, again: outcome.retry };
			set({ delivery: 'unsure' });
		}
	};

	const sendFinal = (): void => {
		if (!at?.live) {
			final = undefined;
			return;
		}
		const id = ++count;
		final = { id };
		set({ delivery: 'sending' });
		void save(at.round, answersOf(state.texts)).then((outcome) => heard(id, outcome));
	};

	// The last save again: with the same id where it got no answer, which the room never does twice.
	const resend = (): void => {
		const again = final?.again;
		if (again === undefined) return sendFinal();
		const id = ++count;
		final = { id };
		set({ delivery: 'sending' });
		void again().then((outcome) => heard(id, outcome));
	};

	const lock = (): void => {
		if (at === undefined || state.locked) return;
		cancelPause();
		cancelEnd();
		set({ locked: true, delivery: 'sending' });
		sendFinal();
	};

	const start = (next: SheetRound): void => {
		cancelPause();
		cancelEnd();
		at = next;
		touched = new Set();
		final = undefined;
		const from = next.saved ?? next.kept ?? {};
		const texts = Object.fromEntries(next.categories.map((id) => [id, from[id] ?? '']));
		// What the device kept, the server may lack: it goes once, unless it's empty.
		const unsure = next.saved === null && Object.values(texts).some((text) => text !== '');
		sent = unsure ? undefined : keyOf(texts);
		set({ round: next.round, texts, locked: false, delivery: null });
	};

	// Only into a field that holds nothing and the player never typed in.
	const refill = (saved: Answers | null): void => {
		if (saved === null || at === undefined || state.locked) return;
		const texts = { ...state.texts };
		let filled = false;
		for (const id of at.categories) {
			const theirs = saved[id] ?? '';
			if (theirs === '' || texts[id] !== '' || touched.has(id)) continue;
			texts[id] = theirs;
			filled = true;
		}
		if (filled) set({ texts });
	};

	// Locks as the writing's time runs out on the server's clock. The clock's estimate of the server's
	// time moves as its pings answer, after a join or a reconnect, and a wait counted once would lock
	// late or early: the clock is read again as often as a countdown reads it, so that the sheet locks
	// as the header's timer reaches 0.
	const watchEnd = (): void => {
		cancelEnd();
		if (at === undefined || state.locked) return;
		const now = clock.now();
		if (now !== null && at.writeEndsAt <= now) return lock();
		const left = now === null ? READ_EVERY_MS : at.writeEndsAt - now;
		end = timers.setTimeout(watchEnd, Math.min(left, READ_EVERY_MS));
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (now: SheetState): void => run(now);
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
			if (!other) refill(next.saved);
			watchEnd();
			if (!next.open) lock();
			if (other && sent === undefined) draft();
			if (!back) return;
			// The server may have lost what went out with the socket: what it has now says.
			if (!state.locked) {
				sent = next.saved === null ? undefined : keyOf(next.saved);
				draft();
			} else if (state.delivery === 'unsure' || (state.delivery === 'sending' && !final)) {
				resend();
			}
		},
		type(id, text) {
			if (at === undefined || state.locked || !at.categories.includes(id)) return;
			if (state.texts[id] === text) return;
			touched.add(id);
			set({ texts: { ...state.texts, [id]: text } });
			cancelPause();
			// Held while the room opens again: it goes as the room comes back.
			if (!at.live || keyOf(state.texts) === sent) return;
			pause = timers.setTimeout(draft, SAVE_PAUSE_MS);
		},
		leave() {
			draft();
		},
		basta() {
			if (!at?.live || state.locked) return;
			draft();
			basta(at.round, answersOf(state.texts));
		},
		retry() {
			if (at?.live && state.delivery === 'unsure') resend();
		},
		stop() {
			cancelPause();
			cancelEnd();
		},
	};
}
