// The gestures and quick phrases of the room the player is in: the player's own go out to the room
// and show on their avatar at once, since the room never sends them back, and the others' come from
// the room, each on whoever made it: a gesture played on their avatar, and a phrase in a bubble over
// it, in the 3D plaza that's there, and by their name in the 2D plaza, for a few seconds. A phrase
// is an id, which each screen says in its own player's language. Only for the room's members: the
// audience neither makes nor sees them. A moment the room refuses, as one too many too fast, is
// dropped quietly: how many it takes is the room's to say, never a number copied here. But a gesture
// the shop sells that the player doesn't own, which the room refuses too, is told, to say why.
import type { MessageKey, RoomConnection, Timers } from '@partydita/core';
import type { Plaza } from '@partydita/plaza';
import {
	isPlazaGesture,
	isPlazaPhrase,
	type PlazaGesture,
	type PlazaPhrase,
	type ServerMessage,
} from '@partydita/protocol';
import { isMember } from './roomMembers';
import type { Rooms } from './rooms';

/** How long a phrase shows over whoever said it, in milliseconds: long enough to read it twice. */
export const PHRASE_MS = 4_000;

/** Each gesture's word, in the sheet that makes it. */
export const GESTURE_WORDS = {
	wave: 'moments.gesture.wave',
	clap: 'moments.gesture.clap',
	dance: 'moments.gesture.dance',
	laugh: 'moments.gesture.laugh',
	cheer: 'moments.gesture.cheer',
	bow: 'moments.gesture.bow',
	cumbia: 'moments.gesture.cumbia',
} as const satisfies Record<PlazaGesture, MessageKey>;

/** Each phrase's words, as its bubble shows them and the sheet offers them. */
export const PHRASE_WORDS = {
	hello: 'moments.phrase.hello',
	good_game: 'moments.phrase.good_game',
	one_more: 'moments.phrase.one_more',
	wait_for_me: 'moments.phrase.wait_for_me',
	lets_go: 'moments.phrase.lets_go',
} as const satisfies Record<PlazaPhrase, MessageKey>;

/** Who says what now, by their id in the room. */
export type Said = ReadonlyMap<string, PlazaPhrase>;

/** The room's moments as the screens draw them: replaced whole on each change. */
export interface MomentsState {
	/** Whether the player may make one now: one of the members of a room they're in. */
	readonly open: boolean;
	/** The phrases showing now, the player's own included. */
	readonly said: Said;
}

/**
 * What drawing the moments asks of a plaza. Every gesture the room takes is one the plaza draws: one
 * new on the contract's list doesn't type-check as one until the plaza draws it.
 */
export type MomentPlaza = Pick<Plaza, 'gesture' | 'say'>;

export interface PlazaMoments {
	/** A store's subscribe: calls `run` with the moments now, and whenever that changes. */
	subscribe(run: (state: MomentsState) => void): () => void;
	readonly state: MomentsState;
	/**
	 * Makes a gesture: on the player's own avatar at once, and for the room's others. One the room
	 * refuses as not the player's is told (`onLocked`).
	 */
	gesture(gesture: PlazaGesture): void;
	/** Says a phrase: over the player at once, and for the room's others. */
	phrase(phrase: PlazaPhrase): void;
	/**
	 * Draws the moments in `plaza`, each phrase in the words `words` gives it, those showing now
	 * included, until the returned function lets it go. One plaza at a time: a new one replaces the
	 * one before.
	 */
	attach(plaza: MomentPlaza, words: (phrase: PlazaPhrase) => string): () => void;
}

export interface PlazaMomentsOptions {
	/** The player's stay in a room, followed from its start. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	readonly timers: Timers;
	/**
	 * The room refused one of the player's gestures as one the shop sells that they don't own: what
	 * the player was shown of the shop was out of date.
	 */
	readonly onLocked?: () => void;
}

const CLOSED: MomentsState = { open: false, said: new Map() };

export function createPlazaMoments({ rooms, timers, onLocked }: PlazaMomentsOptions): PlazaMoments {
	let connection: RoomConnection | undefined;
	let unfollow: (() => void) | undefined;
	// The player's own id in the room, while they're one of its members.
	let you: string | undefined;
	let state: MomentsState = CLOSED;
	const runs = new Set<(state: MomentsState) => void>();
	// When each phrase showing goes, by who said it.
	const ending = new Map<string, number>();
	let drawing: { readonly plaza: MomentPlaza; readonly words: (p: PlazaPhrase) => string } | null =
		null;

	const set = (next: MomentsState): void => {
		if (next.open === state.open && next.said === state.said) return;
		state = next;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(state);
	};

	const unsay = (id: string): void => {
		const timer = ending.get(id);
		if (timer !== undefined) timers.clearTimeout(timer);
		ending.delete(id);
		if (!state.said.has(id)) return;
		const said = new Map(state.said);
		said.delete(id);
		drawing?.plaza.say(id, null);
		set({ ...state, said });
	};

	const say = (id: string, phrase: PlazaPhrase): void => {
		const timer = ending.get(id);
		if (timer !== undefined) timers.clearTimeout(timer);
		ending.set(
			id,
			timers.setTimeout(() => unsay(id), PHRASE_MS),
		);
		drawing?.plaza.say(id, drawing.words(phrase));
		set({ ...state, said: new Map(state.said).set(id, phrase) });
	};

	/** Takes every phrase away, as the room changes or the player is no longer one of its members. */
	const quiet = (): void => {
		for (const id of [...ending.keys()]) unsay(id);
	};

	const hear = (message: ServerMessage): void => {
		// The player's own never come back, and are drawn as they're made.
		if (message.t !== 'plaza' || you === undefined || message.id === you) return;
		// An id this app doesn't know, as a newer one's, is ignored.
		if (message.kind === 'gesture' && isPlazaGesture(message.gesture)) {
			drawing?.plaza.gesture(message.id, message.gesture);
		} else if (message.kind === 'phrase' && isPlazaPhrase(message.phrase)) {
			say(message.id, message.phrase);
		}
	};

	const follow = (next: RoomConnection | undefined): void => {
		if (next === connection) return;
		unfollow?.();
		unfollow = undefined;
		connection = next;
		you = undefined;
		quiet();
		set({ ...state, open: false });
		if (!next) return;
		const stopState = next.subscribe((now) => {
			const room = now.phase === 'in' && isMember(now.room) ? now.room : undefined;
			if (room?.you !== you) quiet();
			you = room?.you;
			set({ ...state, open: room !== undefined });
		});
		const stopMessages = next.onMessage(hear);
		unfollow = () => {
			stopState();
			stopMessages();
		};
	};

	rooms.subscribe((rooms) => follow(rooms.kind === 'room' ? rooms.connection : undefined));

	/** Sends a moment of the player's, and says whether it went: the room refuses it quietly. */
	const send = (...[moment, refused]: Parameters<RoomConnection['moment']>): boolean =>
		you !== undefined && connection !== undefined && connection.moment(moment, refused);

	/** A refusal of the player's gesture: one they don't own is told, and the rest are dropped. */
	const gestureRefused = (code: string): void => {
		if (code === 'locked_gesture') onLocked?.();
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: MomentsState): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		gesture(gesture) {
			const me = you;
			if (me === undefined || !send({ kind: 'gesture', gesture }, gestureRefused)) return;
			drawing?.plaza.gesture(me, gesture);
		},
		phrase(phrase) {
			const me = you;
			if (me === undefined || !send({ kind: 'phrase', phrase })) return;
			say(me, phrase);
		},
		attach(plaza, words) {
			const mine = { plaza, words };
			drawing = mine;
			for (const [id, phrase] of state.said) plaza.say(id, words(phrase));
			return () => {
				if (drawing === mine) drawing = null;
			};
		},
	};
}
