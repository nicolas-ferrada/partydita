// The card that asks a player who came alone whether they play with their family, after a game in a
// public room: once the room is back in its lobby from a game's podium the player had a seat in, and
// the card after a game has closed, at most once a day on the device. Its button invites to the
// player's own room, never the public one, which would put the family with strangers: the room is
// asked for as the card comes, while the player stays, so that the press shares its link at once,
// as a browser asks, and takes the player there. Its close puts it away. It goes as a game starts or
// the stay changes, and shows only where home is the player's own room and the platform invites.
import type {
	Capability,
	InviteOutcome,
	PreferenceStorage,
	RoomConnection,
	RoomSnapshot,
} from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { GAME_OVER_PHASE, type RoomRef } from '@partydita/protocol';
import { followStay } from './followStay';
import { createStore } from './gameHost/store';
import type { InviteNotes } from './invites';
import { isMember } from './roomMembers';
import type { Rooms } from './rooms';
import type { Views } from './views';

/** The preference that keeps the last day the card showed on the device, as `dayOf` writes it. */
export const FAMILY_SHOWN_KEY = 'familyInvite.shown';

/** Where the card stands: a snapshot, replaced whole by the next one. */
export type FamilyState =
	| { readonly kind: 'hidden' }
	/** The card, with the player's own room its button invites to. */
	| { readonly kind: 'shown'; readonly room: RoomRef };

export interface FamilyInvite extends Readable<FamilyState> {
	/**
	 * "Invite your family", called straight from the press, which a browser needs to share or copy:
	 * invites to the player's own room the platform's own way, its note saying how it went, and takes
	 * the player there, in the plaza. Only where the card shows.
	 */
	go(): void;
	/** The card's close: puts it away. */
	close(): void;
}

export interface FamilyInviteOptions {
	readonly rooms: Pick<Rooms, 'subscribe' | 'home' | 'findMine' | 'move'>;
	/** Invites friends to a room by its code, the platform's own way, where it can. */
	readonly invite: ((code: string) => Promise<InviteOutcome>) | undefined;
	/** The note of how an invite went, among the notices. */
	readonly invited: Pick<InviteNotes, 'follow'>;
	/** Where the player looks, which the button takes back to the plaza. */
	readonly views: Pick<Views, 'back'>;
	/** The card after a game, null while closed: this one waits for it. */
	readonly afterGame: Readable<unknown>;
	/** Where the device keeps the day the card last showed. */
	readonly storage: Capability<PreferenceStorage>;
	/** The time now, in milliseconds since the epoch. */
	readonly now: () => number;
}

const HIDDEN: FamilyState = { kind: 'hidden' };

/** A day on the device's own calendar, as `2026-12-24`, for counting the card's shows. */
export function dayOf(ms: number): string {
	const date = new Date(ms);
	const two = (value: number) => String(value).padStart(2, '0');
	return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/**
 * Whether the room went back to its lobby, a public room's, from a game's podium the player had a
 * seat in: `before` showed the game at its podium, `now` shows no game, and the player is one of
 * the room's members with points in its last result. Never after the night's awards, which end with
 * no podium, nor for one who only watched.
 */
export function podiumEnded(before: RoomSnapshot, now: RoomSnapshot): boolean {
	const { view } = now;
	return (
		before.view.game?.phase === GAME_OVER_PHASE &&
		view.game === null &&
		view.public === true &&
		isMember(now) &&
		view.lastResult?.scores[now.you] !== undefined
	);
}

/** Whether the card may stay in `room`, as the stay has it: a public room's lobby, as a member. */
function staysIn(room: RoomSnapshot | undefined): room is RoomSnapshot {
	return (
		room !== undefined && room.view.public === true && isMember(room) && room.view.game === null
	);
}

/**
 * For as long as the page lives. Where home isn't the player's own room, as inside an Activity, or
 * the platform can't invite, never.
 */
export function createFamilyInvite({
	rooms,
	invite,
	invited,
	views,
	afterGame,
	storage,
	now,
}: FamilyInviteOptions): FamilyInvite {
	const card = createStore<FamilyState>(HIDDEN);
	// The day the card last showed on this page, for a device that can't keep it.
	let shownOn: string | undefined;
	// The player's own room, once found for a card that waits for the card after a game to close.
	let found: RoomRef | undefined;
	let stay: RoomConnection | undefined;
	let last: RoomSnapshot | undefined;
	// Each stay, and each end of a podium, gets the next number: what an older look finds is dropped.
	let generation = 0;

	/** Whether the card hasn't shown today, on this page or, where the device keeps it, on another. */
	const due = (): boolean => {
		const today = dayOf(now());
		return shownOn !== today && (!storage.available || storage.get(FAMILY_SHOWN_KEY) !== today);
	};

	/** Shows the card with the room found, once the card after a game is closed, if still due. */
	const see = (): void => {
		if (found === undefined || afterGame.state !== null) return;
		const room = found;
		found = undefined;
		// Another tab may have shown it meanwhile.
		if (!due()) return;
		shownOn = dayOf(now());
		if (storage.available) storage.set(FAMILY_SHOWN_KEY, shownOn);
		card.set({ kind: 'shown', room });
	};

	/** A podium ended: the player's own room is asked for, while they stay, for the card. */
	const begin = (): void => {
		if (invite === undefined || rooms.home !== 'mine' || !due()) return;
		const mine = ++generation;
		void rooms.findMine().then((answer) => {
			// Whatever keeps the room from coming, the server's maintenance too, shows nothing: the
			// player never asked for it, and the next podium may try again.
			if (mine !== generation || !('room' in answer)) return;
			found = answer.room;
			see();
		});
	};

	/** The card goes, and so does a room on its way for it. */
	const drop = (): void => {
		generation += 1;
		found = undefined;
		card.set(HIDDEN);
	};

	if (invite !== undefined && rooms.home === 'mine') {
		followStay(rooms, (state, connection) => {
			if (connection !== stay) {
				stay = connection;
				last = undefined;
				drop();
			}
			const room = state && 'room' in state ? state.room : undefined;
			// A game starting, or the stay ending, takes it away, and a room on its way for it: never
			// mid-game.
			if (!staysIn(room)) drop();
			else if (last !== undefined && podiumEnded(last, room)) begin();
			if (room) last = room;
		});
		afterGame.subscribe(() => see());
	}

	return {
		subscribe: (run) => card.subscribe(run),
		get state() {
			return card.state;
		},
		go() {
			const shown = card.state;
			if (shown.kind !== 'shown' || invite === undefined) return;
			const { room } = shown;
			// First, with nothing before it, as a browser shares or copies only right after a press.
			invited.follow(room.code, invite(room.code));
			card.set(HIDDEN);
			views.back();
			rooms.move(room, 'mine');
		},
		close() {
			card.set(HIDDEN);
		},
	};
}
