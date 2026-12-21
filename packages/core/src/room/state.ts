// Where a room connection stands, as the screens read it, and why a stay in a room is over.
import type { Ban, RoomRef } from '@partydita/protocol';
import type { Failure } from '../api/failure';
import type { RoomSnapshot } from './snapshot';

/** Why the stay in the room is over. */
export type RoomExit =
	/** The player left. */
	| { readonly why: 'left' }
	/**
	 * The room is gone: its code finds no room, or another one, or the server closed the room as
	 * expired. Go home.
	 */
	| { readonly why: 'gone' }
	/** There's no session to ask for a ticket with: the player signs in again. */
	| { readonly why: 'signed_out' }
	/**
	 * Getting into the room failed in a way only the player may try again, shown as any failed call
	 * is: the maintenance screen (the server's maintenance closes the socket this way too), a wait
	 * for too many tries, or something unexpected.
	 */
	| { readonly why: 'failed'; readonly failure: Failure }
	/**
	 * The player's account is suspended, as the ticket's answer said: the suspended screen shows instead
	 * of the room, and nothing asks for a ticket again.
	 */
	| { readonly why: 'banned'; readonly ban: Ban }
	/**
	 * The server closed the socket, or said it would, with a code that says not to come back by
	 * itself (`CLOSE_CODES`): its reason, else the code of the `err` that said why, and the close's
	 * code when a close came. Some offer a way back, such as "Play here" after `replaced`.
	 */
	| { readonly why: 'closed'; readonly reason: string; readonly code?: number }
	/**
	 * A public room moved the player, with its other people, to a fuller one, `room`, where they're
	 * a member already: the stay goes on there, never back here.
	 */
	| { readonly why: 'moved'; readonly room: RoomRef };

/** A snapshot of where the connection stands, replaced whole by the next one. */
export type RoomConnectionState =
	/** Opening the room, the first time or after `retry`, and trying again while that fails. */
	| { readonly phase: 'connecting' }
	/**
	 * At the door of a room where someone streams: the player isn't in yet, and comes in by sending
	 * `join` once they said yes to its notice.
	 */
	| { readonly phase: 'door'; readonly streamers: readonly string[] }
	/** In the room, as it is now. */
	| { readonly phase: 'in'; readonly room: RoomSnapshot }
	/** The socket dropped, and the room opens again by itself: the room as it last was. */
	| { readonly phase: 'reconnecting'; readonly room: RoomSnapshot }
	/** The stay is over, and nothing opens the room again but `retry`. */
	| { readonly phase: 'out'; readonly exit: RoomExit };
