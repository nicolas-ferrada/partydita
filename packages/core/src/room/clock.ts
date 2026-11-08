// The server's clock as a room connection estimates it: from a few pings after each `welcome`, so
// that every countdown runs on the server's time, not the device's.
import type { PongMessage } from '@partydita/protocol';

/** How many pings estimate the clock after each `welcome`: enough for a median to drop a slow one. */
export const CLOCK_PINGS = 5;

/** The server's clock, as the screens and games read it. */
export interface ServerClock {
	/** The server's time now, in milliseconds since the epoch, or null before the first `welcome`. */
	now(): number | null;
}

export interface ServerClockOptions {
	/** A clock in milliseconds that never goes back, such as `performance.now()`. */
	readonly now: () => number;
	/** Makes each ping's id. */
	readonly newCid: () => string;
	/** Sends a ping with its id on the socket, and says whether it could. */
	readonly ping: (cid: string) => boolean;
	/** The estimate changed, as a `welcome` or a `pong` can change it. */
	readonly changed: () => void;
}

export interface EstimatedClock extends ServerClock {
	/** A `welcome` came, with the server's time: the estimate starts over from it. */
	welcomed(serverTime: number): void;
	/** A `pong` came. */
	heard(pong: PongMessage): void;
}

/** The middle value, or the mean of the two middle ones. */
export function median(values: readonly number[]): number {
	const sorted = [...values].sort((a, b) => a - b);
	const middle = Math.floor(sorted.length / 2);
	const upper = sorted[middle] ?? Number.NaN;
	return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? Number.NaN) + upper) / 2;
}

/**
 * Each `pong` estimates how far the server's clock is from `now`, as if its time was read halfway
 * through the round trip, and the estimate is the median of this `welcome`'s. Until the first
 * comes back, the `welcome`'s own time stands in, late by however long it took to arrive.
 */
export function createServerClock({
	now,
	newCid,
	ping,
	changed,
}: ServerClockOptions): EstimatedClock {
	// The server's time minus `now`.
	let offset: number | undefined;
	let estimates: number[] = [];
	// One ping at a time, so that none waits behind another and skews its round trip.
	let out: { readonly cid: string; readonly at: number } | undefined;

	const next = (): void => {
		const cid = newCid();
		out = { cid, at: now() };
		if (!ping(cid)) out = undefined;
	};

	const estimate = (value: number): void => {
		if (value === offset) return;
		offset = value;
		changed();
	};

	return {
		now() {
			return offset === undefined ? null : now() + offset;
		},
		welcomed(serverTime) {
			estimates = [];
			estimate(serverTime - now());
			next();
		},
		heard(pong) {
			if (out?.cid !== pong.cid) return;
			estimates.push(pong.now - (out.at + now()) / 2);
			out = undefined;
			estimate(median(estimates));
			if (estimates.length < CLOCK_PINGS) next();
		},
	};
}
