// The room as the connection keeps it for the screens: what a `welcome` gives, and what each
// message after it changes.
import type { RoomView, ServerMessage, Welcome } from '@partydita/protocol';

/** The room now: replaced whole by the next snapshot, never changed in place. */
export interface RoomSnapshot {
	/** The player's own id. */
	readonly you: string;
	/** The `seq` of the last change the room kept that this snapshot holds. */
	readonly seq: number;
	/** The truth a screen draws from. */
	readonly view: RoomView;
	/**
	 * The player's private view of the running game, in the game's own shape, or null. Only ever
	 * drawn on this player's own screen.
	 */
	readonly private: unknown;
	/** The ids of the members here now. */
	readonly online: readonly string[];
	/** This socket is a stream screen. */
	readonly watch?: true;
	/** This socket is in the audience, with the player's points in this room. */
	readonly audience?: { readonly points: number };
}

/** The room as a `welcome` gives it, replacing whatever was kept. */
export function snapshotOf(welcome: Welcome): RoomSnapshot {
	return {
		you: welcome.you,
		seq: welcome.seq,
		view: welcome.view,
		private: welcome.private,
		online: welcome.online,
		...(welcome.watch === undefined ? {} : { watch: welcome.watch }),
		...(welcome.audience === undefined ? {} : { audience: welcome.audience }),
	};
}

/** What a message did to the room. */
export interface Applied {
	/** The room after it: the same object when the message changed nothing. */
	readonly room: RoomSnapshot;
	/** A `state` skipped at least one `seq`: something was missed, so ask for a fresh `welcome`. */
	readonly gap: boolean;
}

/**
 * Applies a message to the room. A `welcome` replaces it. A `state` older than the room, or the
 * same, changes nothing, and one that skips a `seq` still applies, since its view is the truth. A
 * `crowd` updates the view's audience, and an `audience_me` the player's points in it, only while
 * they're in it. Messages that don't change the room, such as the walks, leave it as it is.
 */
export function applyMessage(room: RoomSnapshot, message: ServerMessage): Applied {
	switch (message.t) {
		case 'welcome':
			return applied(snapshotOf(message));
		case 'state':
			if (message.seq <= room.seq) return applied(room);
			return {
				room: { ...room, seq: message.seq, view: message.view },
				gap: message.seq > room.seq + 1,
			};
		case 'fx':
			return applied(message.view === undefined ? room : { ...room, view: message.view });
		case 'private':
			return applied({ ...room, private: message.data });
		case 'presence':
			return applied({ ...room, online: message.online });
		case 'crowd': {
			// It says only who's in the audience, what places there are and who gives them: its top, its
			// last vote, the invitation and the door option stay as the last view said.
			const { count, hands, seats, hostPicks } = message;
			const audience = { ...room.view.audience, count, hands, seats, hostPicks };
			return applied({ ...room, view: { ...room.view, audience } });
		}
		case 'audience_me':
			// Only the audience has points in it: one that comes to a member, as one sent before the
			// player took a seat may, says nothing of them.
			if (room.audience === undefined) return applied(room);
			return applied({ ...room, audience: { points: message.points } });
		default:
			return applied(room);
	}
}

function applied(room: RoomSnapshot): Applied {
	return { room, gap: false };
}
