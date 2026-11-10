// Whether a lost socket ends the stay in the room, and why: by the close's code, and by the `err`
// the server may have said why with just before it.
import { NORMAL_CLOSE, reconnectsAfterClose, reconnectsAfterError } from '@partydita/protocol';
import { describeErrorCode } from '../api/failure';
import type { RoomExit } from './state';

/** A close the socket got. */
export interface SocketClose {
	readonly code: number;
	readonly reason: string;
}

/**
 * Why the stay is over once a socket is lost, or undefined when the room opens again by itself.
 * `close` is the close the socket got, when it didn't go for dead or for a step that took too long,
 * and `said` the code of an `err` without a `cid` that came on it. Either one that says not to come
 * back by itself ends the stay: a close may come without the reason, or not come at all. A normal
 * close, the room's answer to a `room.leave`, ends it as leaving does, though the player didn't
 * leave here, as from another of their sockets, unless an `err` before it said why.
 */
export function exitAfter(
	close: SocketClose | undefined,
	said: string | undefined,
): RoomExit | undefined {
	const closeEnds = close !== undefined && !reconnectsAfterClose(close.code);
	const errEnds = said !== undefined && !reconnectsAfterError(said);
	if (!closeEnds && !errEnds) return undefined;
	const normal = close?.code === NORMAL_CLOSE;
	if (normal && !errEnds) return { why: 'left' };
	// A close's reason is empty when the server gave none, and a normal close's says only that.
	const reason = (closeEnds && !normal ? close.reason : '') || (said ?? '');
	if (reason === 'expired') return { why: 'gone' };
	if (reason === 'maintenance') return { why: 'failed', failure: describeErrorCode('maintenance') };
	return { why: 'closed', reason, ...(close === undefined ? {} : { code: close.code }) };
}
