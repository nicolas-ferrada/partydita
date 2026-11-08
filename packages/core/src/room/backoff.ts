// How long a room connection waits before trying to open again, as the server's API asks.
import { RECONNECT_BACKOFF } from '@partydita/protocol';

/**
 * The wait before the next try, after `failures` tries in a row that never got a `welcome` (0 once
 * a socket in the room dropped). It doubles with each failure up to its most, plus a random part,
 * so that a room's players don't all come back at once. `random` is in [0, 1), as `Math.random`.
 */
export function reconnectDelay(failures: number, random: () => number): number {
	const { firstMs, maxMs, jitterMs } = RECONNECT_BACKOFF;
	return Math.min(firstMs * 2 ** failures, maxMs) + random() * jitterMs;
}
