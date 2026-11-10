// The calls before a room's socket opens: a ticket for it, and whether the room's code still finds
// it. Each gets the contract's wait, and each failure says whether another try may work.
import { findRoomByCode, getRoomTicket, OPENING_STEP_MS, type RoomRef } from '@partydita/protocol';
import { ApiError } from '../api/errors';
import { describeFailure } from '../api/failure';
import type { Session } from '../session/session';
import type { Timers } from '../timers';
import type { RoomExit } from './state';

/** As much of the session as getting into a room takes. */
export type RoomSession = Pick<Session, 'state' | 'send' | 'renewBeforeTicket'>;

/** How asking for a ticket went. */
export type TicketOutcome =
	| { readonly ticket: string }
	/** A failed try: another one may work, after the backoff. */
	| { readonly retry: true }
	/** A failure no timer may try again: the stay is over. */
	| { readonly exit: RoomExit };

/** What a call that took longer than its step settles with. */
export const TIMED_OUT = Symbol('timed out');

/**
 * Asks for a ticket to the room's socket, renewing the session first when its `exp` is near, all
 * within one step's wait.
 */
export async function askTicket(
	session: RoomSession,
	roomId: string,
	timers: Timers,
): Promise<TicketOutcome> {
	try {
		const ticket = await withinStep(timers, async () => {
			if (!(await session.renewBeforeTicket())) return undefined;
			return (await session.send(getRoomTicket(roomId))).ticket;
		});
		if (ticket === TIMED_OUT) return { retry: true };
		return ticket === undefined ? { exit: { why: 'signed_out' } } : { ticket };
	} catch (error) {
		return afterFailure(session, error);
	}
}

/**
 * Whether the room is gone: its code finds no room, or finds another. Anything else that keeps the
 * code from answering, within one step's wait, says nothing, and the try goes on.
 */
export async function roomGone(
	session: RoomSession,
	room: RoomRef,
	timers: Timers,
): Promise<boolean> {
	try {
		const found = await withinStep(timers, () => session.send(findRoomByCode(room.code)));
		return found !== TIMED_OUT && found.roomId !== room.roomId;
	} catch (error) {
		return error instanceof ApiError && error.code === 'room_not_found';
	}
}

function afterFailure(session: RoomSession, error: unknown): TicketOutcome {
	// The session was forgotten on the way, as when it was dead or its account no longer exists.
	if (session.state === null) return { exit: { why: 'signed_out' } };
	if (error instanceof ApiError) {
		if (error.status >= 500 && error.code !== 'maintenance') return { retry: true };
		return { exit: { why: 'failed', failure: describeFailure(error) } };
	}
	// No connection, or an answer off the API's shape, such as a proxy's error page.
	return { retry: true };
}

/** What `run` settles with, or TIMED_OUT once it took a step's wait, after which it's ignored. */
export function withinStep<T>(
	timers: Timers,
	run: () => Promise<T>,
): Promise<T | typeof TIMED_OUT> {
	return new Promise((resolve, reject) => {
		const timer = timers.setTimeout(() => resolve(TIMED_OUT), OPENING_STEP_MS);
		run().then(
			(value) => {
				timers.clearTimeout(timer);
				resolve(value);
			},
			(error: unknown) => {
				timers.clearTimeout(timer);
				reject(error);
			},
		);
	});
}
