// The end of the Daily Trivia the page opened by itself, from its link or in its Discord channel:
// once the player closes its screen with today's play finished, a player alone at home, the room the
// page started them in, isn't left there. In their own room, where they'd have started in a public
// room but for the Daily Trivia, they go to one in their language, as the start would have taken
// them, with nothing said, and stay where they are where none comes. In the Activity's room, which
// keeps its call's, the offer of a public room shows at once, and nothing moves them. Decided once
// per page, at the first such close: a later one, as after Leave took the player from the public
// room to their own, leaves them where they are.
import type { RoomConnection, RoomConnectionState } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { followStay } from '../followStay';
import type { Menu } from '../menu';
import { aloneInRoom, type PublicOffer } from '../publicOffer';
import type { Rooms } from '../rooms';
import { isFinished, type DailyCard } from './dailyStatus';

export interface DailyEndOptions {
	readonly rooms: Pick<Rooms, 'subscribe' | 'state' | 'home' | 'findPublic' | 'move'>;
	/** Whether the Daily Trivia's screen is open. */
	readonly screen: Pick<Menu, 'subscribe'>;
	/** Today's status, read as the screen closes. */
	readonly status: Pick<Readable<DailyCard>, 'state'>;
	/** Whether the page opened the Daily Trivia's screen by itself (`openDailyFromLink`). */
	readonly opened: () => boolean;
	/**
	 * Whether a player who arrives alone starts in a public room, the Daily Trivia aside, asked as
	 * the screen closes: never in streamer mode.
	 */
	readonly startsPublic: () => boolean;
	/** The offer of a public room inside an Activity. */
	readonly offer: Pick<PublicOffer, 'showNow'>;
}

/** For as long as the page lives. */
export function followDailyEnd({
	rooms,
	screen,
	status,
	opened,
	startsPublic,
	offer,
}: DailyEndOptions): void {
	// The stay the player is in, and where it stands.
	let stay: RoomConnection | undefined;
	let stayState: RoomConnectionState | undefined;
	followStay(rooms, (state, connection) => {
		stay = connection;
		stayState = state;
	});

	/** A public room, for a player still alone in the stay `from`, and not streaming, once it comes. */
	const goPublic = async (from: RoomConnection): Promise<void> => {
		const found = await rooms.findPublic();
		// Someone may have come in, a game started, the player gone elsewhere, or turned streamer mode
		// on, while it looked.
		if ('room' in found && stay === from && aloneInRoom(stayState) && startsPublic()) {
			rooms.move(found.room, 'public');
		}
	};

	let open = false;
	let decided = false;
	screen.subscribe((now) => {
		const closed = open && !now;
		open = now;
		if (!closed || decided || !opened()) return;
		const card = status.state;
		if (card.kind !== 'today' || !isFinished(card.status)) return;
		decided = true;
		const { state } = rooms;
		// At home only: never in a room a code or a link took the player to.
		if (state.kind !== 'room' || state.way !== rooms.home) return;
		if (rooms.home === 'activity') offer.showNow();
		else if (startsPublic() && aloneInRoom(stayState)) void goPublic(state.connection);
	});
}
