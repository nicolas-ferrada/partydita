// A public room's table, where only those sitting at it play its next game: the player sits at it as
// their screen does, at the table by Play, the plaza's chip or a tap on the table, and stands up as
// they go back to the plaza, and the room is told (`room.sit`). The entry's "Play", which sits them
// at the table once it's ready, sits them in the room as soon as it has them, so that the room's
// answer comes while the table gets ready rather than after. The room's view says who is at it
// (`atTable`), and the screen what the player chose: where they differ, the room is told the
// screen's, once for each choice on a socket, so that a room that answers otherwise isn't asked
// again and again. A socket opened again tells it again, since going away stands the player up: back,
// the room has them in the plaza while their screen still shows the table. Nothing is told in a
// private room, where everyone plays, nor from the room's audience, which never sits.
import type { RoomConnection, RoomSnapshot } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { sitAtTable } from '@partydita/protocol';
import { followStay } from './followStay';
import { isMember } from './roomMembers';
import type { Rooms } from './rooms';
import type { Views } from './views';

/** Whether the room's view has the player at its table, as only a public room's has anyone. */
export function atTable(room: RoomSnapshot): boolean {
	return room.view.players.some((player) => player.id === room.you && player.atTable === true);
}

/**
 * For as long as the page lives, `entering` saying whether the entry's "Play" is on its way to the
 * table. Returns the function that stops it.
 */
export function sitAsShown(
	rooms: Pick<Rooms, 'subscribe'>,
	views: Pick<Views, 'subscribe' | 'state'>,
	entering?: Pick<Readable<boolean>, 'subscribe' | 'state'>,
): () => void {
	let stay: RoomConnection | undefined;
	// What this socket last asked the room, until the room's view says it.
	let asked: boolean | undefined;
	// An ask on its way, whose answer looks again.
	let sending = false;

	/** The stay's public room, while the player is in it as one of its members. */
	const publicRoom = (): RoomSnapshot | undefined => {
		const now = stay?.state;
		if (now?.phase !== 'in' || !isMember(now.room)) return undefined;
		return now.room.view.public === true ? now.room : undefined;
	};

	const look = (): void => {
		const room = publicRoom();
		if (sending || stay === undefined || room === undefined) return;
		const { view } = views.state;
		const seated = (view.kind === 'table' && !view.audience) || entering?.state === true;
		if (atTable(room) === seated) {
			asked = undefined;
			return;
		}
		if (asked === seated) return;
		asked = seated;
		sending = true;
		const asking = stay;
		void asking.act(sitAtTable(seated)).then(() => {
			if (asking !== stay) return;
			sending = false;
			look();
		});
	};

	const stopStay = followStay(rooms, (state, connection) => {
		if (connection !== stay) {
			stay = connection;
			sending = false;
			asked = undefined;
		}
		// Out of the room, the room forgets the ask with the socket, and the next one asks again.
		if (state?.phase !== 'in') asked = undefined;
		look();
	});
	const stopViews = views.subscribe(look);
	// Later: the entry's "Play" ends its way as it opens the table, which then says the same.
	const stopEntering = entering?.subscribe(() => queueMicrotask(look));
	return () => {
		stopStay();
		stopViews();
		stopEntering?.();
		stay = undefined;
	};
}
