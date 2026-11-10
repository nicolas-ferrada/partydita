// Where the OBS stream screen goes, asked over HTTP with its link's key, and how often it asks. Only
// the stream page asks, so it's a subpath of its own (`@partydita/protocol/obsTicket`), which the
// client's entry, importing the package's barrel, doesn't carry.
import { nullable, object, parser, ProtocolError, string, type Parse } from './parse';
import type { ApiRequest } from './request';

/** Where a stream screen goes, as its ask answers. */
export type ObsTicket =
	/** Its owner is in no room: it waits, and asks again after `OBS_ASK_WAITING_MS`. */
	| { readonly room: null }
	/**
	 * Its owner is in this room. With a watch ticket, it goes there, its socket opened with the
	 * ticket and no session (`obsSocketPath`). Without one, it keeps showing the room it named. Either
	 * way, it asks again after `OBS_ASK_SHOWING_MS`.
	 */
	| { readonly room: string; readonly ticket?: string };

export const parseObsTicket: Parse<ObsTicket> = parser(
	object((answer): ObsTicket => {
		const room = answer.required('room', nullable(string));
		const ticket = answer.optional('ticket', string);
		if (room !== null) return { room, ...ticket };
		if (ticket.ticket !== undefined) throw new ProtocolError('body.ticket', 'none without a room');
		return { room };
	}),
);

/**
 * - `bad_link`: no such key, or the player made a new one. Nothing asks again.
 * - `too_many_tickets`: too many asks lately.
 */
export const OBS_TICKET_ERROR_CODES = ['bad_link', 'too_many_tickets'] as const;

export type ObsTicketErrorCode = (typeof OBS_TICKET_ERROR_CODES)[number];

/**
 * Where the stream screen goes, asked with its link's key and no session. The key goes in the body,
 * never in an address. `room` is the room it shows now, if any.
 */
export function getObsTicket(
	key: string,
	room?: string,
): ApiRequest<ObsTicket, ObsTicketErrorCode> {
	return {
		method: 'POST',
		path: '/api/obs/ticket',
		session: 'none',
		body: room === undefined ? { key } : { key, room },
		parse: parseObsTicket,
		errors: OBS_TICKET_ERROR_CODES,
	};
}

/** How long a stream screen whose owner is in no room waits to ask again. */
export const OBS_ASK_WAITING_MS = 10_000;

/** How long a stream screen in a room waits to ask again whether its owner still is. */
export const OBS_ASK_SHOWING_MS = 20_000;
