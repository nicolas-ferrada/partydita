// A code typed in the room's panel, and the one question before moving: the code is looked for
// while the player stays where they are, and the room it finds takes them there in one step, the
// room they leave told first (rooms.ts). Only where someone else is in the room they'd leave, a
// person here now or anyone in its audience, they're asked first, and "Stay" keeps them. A code
// that isn't one, is the room's own, or finds no room says so under the field, and nothing moves.
// The same question asks before a private room's way to a public room goes (publicWays.ts), which
// inside an Activity names the nickname the player would play under, alone too.
import type { MessageKey } from '@partydita/core';
import { roomCode, type RoomRef } from '@partydita/protocol';
import type { Step } from './maintenance';
import { othersHere, type RoomFailure, type Rooms } from './rooms';

/** Why a code typed in a room took the player nowhere, as the field says it. */
export type CodeNote = RoomFailure | Extract<MessageKey, 'room.here'>;

/** What the question before another way out of the room says, besides asking whether to go. */
export interface Asking {
	/** Someone else is in the room the player would leave: it says they'd leave it. */
	readonly leaving: boolean;
	/**
	 * The way goes to people from other servers inside an Activity: it asks about a public room, and
	 * names the nickname the player would play under, which "Go" confirms.
	 */
	readonly named: boolean;
}

/** Where the move stands: a snapshot, replaced whole by the next one. */
export type MoveState =
	/** Nothing typed was pressed yet, or the last press is done with. */
	| { readonly kind: 'idle' }
	/** The code's room on its way, while the player stays. */
	| { readonly kind: 'finding' }
	/** Why the code took the player nowhere. */
	| { readonly kind: 'failed'; readonly failure: CodeNote }
	/** The question, before moving to `room`. */
	| { readonly kind: 'asking'; readonly room: RoomRef }
	/** The question, before another way out of the room goes: `then`. */
	| ({ readonly kind: 'asking'; readonly then: () => void } & Asking);

export interface RoomMove {
	/** A store's subscribe: calls `run` with the state now and whenever it changes. */
	subscribe(run: (state: MoveState) => void): () => void;
	readonly state: MoveState;
	/**
	 * "Join" in the room's panel, with the code the player typed, in any case: settles once its room
	 * is looked for, and the player moved, is asked first, or is told why not. Never rejects.
	 */
	join(typed: string): Promise<void>;
	/**
	 * The question before another way out of the room goes, as a private room's to a public room,
	 * saying what `asking` says, whose "Go" runs `then`. Only in a room, while no code's room is on
	 * its way nor the question asks.
	 */
	ask(then: () => void, asking: Asking): void;
	/** The question's "Go": moves the player to the room it asks about, or goes its way. */
	go(): void;
	/**
	 * The question's "Stay", a tap outside, Escape or B: the player stays where they are. Says
	 * whether the question was there to close.
	 */
	back(): boolean;
	/** Forgets why the last code took the player nowhere, as the panel it said it in closes. */
	clear(): void;
}

export interface RoomMoveOptions {
	readonly rooms: Pick<Rooms, 'subscribe' | 'state' | 'find' | 'move'>;
	/** The move is on its way: what showed the room left closes. */
	readonly onMove: () => void;
	/** A look for the code met the server's maintenance: its screen's "Try again" runs `step`. */
	readonly onMaintenance: (step: Step) => void;
}

const IDLE: MoveState = { kind: 'idle' };
const FINDING: MoveState = { kind: 'finding' };

/** For as long as the page lives. */
export function createRoomMove({ rooms, onMove, onMaintenance }: RoomMoveOptions): RoomMove {
	let state: MoveState = IDLE;
	const runs = new Set<(state: MoveState) => void>();
	// Each look gets the next number, and so does each change of stay: what an older one finds is
	// dropped, as the player is no longer where they typed it.
	let generation = 0;

	const set = (next: MoveState): void => {
		if (next === state) return;
		state = next;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(state);
	};

	const moveTo = (room: RoomRef): void => {
		set(IDLE);
		onMove();
		rooms.move(room);
	};

	// The stay the player typed in, by its connection: a new one, or none, drops what was on its way.
	let staying = rooms.state.kind === 'room' ? rooms.state.connection : undefined;
	rooms.subscribe((now) => {
		const next = now.kind === 'room' ? now.connection : undefined;
		if (next === staying) return;
		staying = next;
		generation += 1;
		set(IDLE);
	});

	const move: RoomMove = {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: MoveState): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		async join(typed) {
			const from = rooms.state;
			if (from.kind !== 'room' || state.kind === 'finding' || state.kind === 'asking') return;
			const code = roomCode(typed);
			// Not a code at all: it would only spend one of the player's tries.
			if (code === undefined) return set({ kind: 'failed', failure: 'room.badCode' });
			if (code === from.room.code) return set({ kind: 'failed', failure: 'room.here' });
			const mine = ++generation;
			set(FINDING);
			const found = await rooms.find(code);
			if (mine !== generation) return;
			if ('maintenance' in found) {
				set(IDLE);
				// Looked for again only where the player is still where they typed it.
				onMaintenance(() => (mine === generation ? move.join(typed) : undefined));
				return;
			}
			if ('failure' in found) return set({ kind: 'failed', failure: found.failure });
			// The player's suspension shows its own screen, instead of the room.
			if ('suspended' in found) return set(IDLE);
			const stay = from.connection.state;
			if ('room' in stay && othersHere(stay.room)) set({ kind: 'asking', room: found.room });
			else moveTo(found.room);
		},
		ask(then, { leaving, named }) {
			const busy = state.kind === 'finding' || state.kind === 'asking';
			if (rooms.state.kind === 'room' && !busy) set({ kind: 'asking', then, leaving, named });
		},
		go() {
			if (state.kind !== 'asking') return;
			if ('room' in state) return moveTo(state.room);
			const { then } = state;
			set(IDLE);
			then();
		},
		back() {
			if (state.kind !== 'asking') return false;
			set(IDLE);
			return true;
		},
		clear() {
			if (state.kind === 'failed') set(IDLE);
		},
	};
	return move;
}
