// How long a room's socket waits for each thing, as the server's API asks of its clients.

/**
 * How often the socket sends a heartbeat. A device that slept fires the timer late: beat once more
 * before deciding the socket is dead.
 */
export const HEARTBEAT_INTERVAL_MS = 25_000;

/**
 * How long a heartbeat's answer may take. After a heartbeat, any message counts. After an action
 * that timed out, only the heartbeat's own answer does, since others' news can keep arriving while
 * this socket's uploads are stuck. With no answer, the socket is dead: close it and reconnect.
 */
export const HEARTBEAT_ANSWER_MS = 8_000;

/**
 * How long each step of opening the room may take: getting the ticket, opening the socket, and the
 * first message. A step past it is a failed attempt.
 */
export const OPENING_STEP_MS = 10_000;

/**
 * The wait before each reconnection: `firstMs` × 2ⁿ, at most `maxMs`, plus a random `jitterMs` at
 * most, so a room's players don't all come back at once. It starts again after a `welcome`.
 */
export const RECONNECT_BACKOFF = { firstMs: 250, maxMs: 4_000, jitterMs: 200 } as const;

/** How long an action may wait for its answer before it fails, and the socket is checked. */
export const ACTION_TIMEOUT_MS = 8_000;

/**
 * The overdue nudge: once a phase's deadline is `afterMs` past with no new `state`, send
 * `room.advance`, and again every `afterMs` while it's still overdue. Each wait adds a random
 * `jitterMs` at most, so a room's players don't all send it at once.
 */
export const OVERDUE_NUDGE = { afterMs: 3_000, jitterMs: 1_000 } as const;
