// The card that asks a player who came alone whether they play with their family, on the podium of
// a game in a public room they had a seat in, at most once a day on the device: game-kit's end
// draws it after its actions (`FamilyCard`). Its button invites to the player's own room, never the
// public one, which would put the family with strangers: the room is asked for as the podium comes,
// while the player stays, so that the press shares its link at once, as a browser asks, and takes
// the player there. Its close puts it away. It goes with the podium, as the room goes back to its
// lobby or plays again, and as the stay changes, and shows only where home is the player's own room
// and the platform invites.
import type {
	Capability,
	InviteOutcome,
	PreferenceStorage,
	RoomConnection,
	RoomSnapshot,
} from '@partydita/core';
import type { FamilyCard } from '@partydita/game-kit';
import { GAME_OVER_PHASE, type RoomRef } from '@partydita/protocol';
import { followStay } from './followStay';
import { mayLead } from './gameHost/mayLead';
import { createStore } from './gameHost/store';
import type { InviteNotes } from './invites';
import { moveAway } from './moveAway';
import type { Rooms } from './rooms';
import type { Views } from './views';

/** The preference that keeps the last day the card showed on the device, as `dayOf` writes it. */
export const FAMILY_SHOWN_KEY = 'familyInvite.shown';

export interface FamilyInviteOptions {
	readonly rooms: Pick<Rooms, 'subscribe' | 'home' | 'findMine' | 'move'>;
	/** Invites friends to a room by its code, the platform's own way, where it can. */
	readonly invite: ((code: string) => Promise<InviteOutcome>) | undefined;
	/** The note of how an invite went, among the notices. */
	readonly invited: Pick<InviteNotes, 'follow'>;
	/** Where the player looks, which the button takes back to the plaza. */
	readonly views: Pick<Views, 'back'>;
	/** Where the device keeps the day the card last showed. */
	readonly storage: Capability<PreferenceStorage>;
	/** The time now, in milliseconds since the epoch. */
	readonly now: () => number;
}

/** A day on the device's own calendar, as `2026-12-24`, for counting the card's shows. */
export function dayOf(ms: number): string {
	const date = new Date(ms);
	const two = (value: number) => String(value).padStart(2, '0');
	return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/**
 * Whether `room` shows a public room's game at its podium, the player seated in it: one of the
 * room's members who may lead its flow, which in a public room is anyone seated but a bot
 * (`mayLead`), as its "Play again" is theirs. Never at the night's awards, which end with no
 * podium, nor for one who only watches, nor from the room's audience.
 */
export function atPodium(room: RoomSnapshot): boolean {
	const { view } = room;
	return view.public === true && view.game?.phase === GAME_OVER_PHASE && mayLead(room);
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
	storage,
	now,
}: FamilyInviteOptions): FamilyCard {
	const card = createStore(false);
	// The day the card last showed on this page, for a device that can't keep it.
	let shownOn: string | undefined;
	// The player's own room, which the shown card's button invites to.
	let found: RoomRef | undefined;
	let stay: RoomConnection | undefined;
	// Whether the stay's room last showed a podium the card may show on.
	let podium = false;
	// Each stay, and each podium's end, gets the next number: what an older look finds is dropped.
	let generation = 0;

	/** Whether the card hasn't shown today, on this page or, where the device keeps it, on another. */
	const due = (): boolean => {
		const today = dayOf(now());
		return shownOn !== today && (!storage.available || storage.get(FAMILY_SHOWN_KEY) !== today);
	};

	/** A podium came: the player's own room is asked for, while they stay, for the card. */
	const begin = (): void => {
		if (!due()) return;
		const mine = ++generation;
		void rooms.findMine().then((answer) => {
			// Whatever keeps the room from coming, the server's maintenance too, shows nothing: the
			// player never asked for it, and the next podium may try again. Another tab may have shown
			// the card meanwhile.
			if (mine !== generation || !('room' in answer) || !due()) return;
			shownOn = dayOf(now());
			if (storage.available) storage.set(FAMILY_SHOWN_KEY, shownOn);
			found = answer.room;
			card.set(true);
		});
	};

	/** The card goes, and so does a room on its way for it. */
	const drop = (): void => {
		generation += 1;
		found = undefined;
		card.set(false);
	};

	if (invite !== undefined && rooms.home === 'mine') {
		followStay(rooms, (state, connection) => {
			if (connection !== stay) {
				stay = connection;
				podium = false;
				drop();
			}
			const room = state && 'room' in state ? state.room : undefined;
			const now = room !== undefined && atPodium(room);
			// The podium going, as the room goes back to its lobby or plays again, takes it away, and a
			// room on its way for it: never in the lobby, nor mid-game.
			if (now && !podium) begin();
			else if (!now && podium) drop();
			podium = now;
		});
	}

	return {
		subscribe: (run) => card.subscribe(run),
		get state() {
			return card.state;
		},
		go() {
			const room = found;
			if (!card.state || room === undefined || invite === undefined) return;
			// First, with nothing before it, as a browser shares or copies only right after a press.
			invited.follow(room.code, invite(room.code));
			drop();
			moveAway(rooms, views, room, 'mine');
		},
		close() {
			drop();
		},
	};
}
