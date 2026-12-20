// A suspended account, as every way into a room answers it while the suspension lasts: until when,
// and why.
import { nullable, number, string, type Fields, type Reader } from './parse';

/**
 * The code every way into a room answers, with a 403, while the player's account is suspended, past
 * any of its limits: creating a room (the player's own or a public one), the Activity's room, and
 * every room ticket. Joining by code still finds a room, whose ticket it then refuses. Show it
 * instead of the room, never as a passing error, and never retry it: it doesn't change before
 * `until`. A socket already open isn't closed by it.
 */
export const BANNED = 'banned';

/** Why an account is suspended: its nickname, its photo, a drawing, how it behaved, or else. */
export const BAN_REASONS = ['name', 'avatar', 'drawing', 'behavior', 'other'] as const;

export type BanReason = (typeof BAN_REASONS)[number];

/** A suspension, as `banned` says it. A person on the team reviewed it. */
export interface Ban {
	/** When it ends, in milliseconds since the epoch, or null where it never does. */
	readonly until: number | null;
	readonly reason: BanReason;
}

/** A reason this app doesn't know yet reads as `other`, so that a new one still says something. */
const banReason: Reader<BanReason> = (value, at) => {
	const reason = string(value, at);
	return (BAN_REASONS as readonly string[]).includes(reason) ? (reason as BanReason) : 'other';
};

/** A suspension's fields, read from a `banned` error's body, beside its `error`. */
export function banFields(fields: Fields): Ban {
	return {
		until: fields.required('until', nullable(number)),
		reason: fields.required('reason', banReason),
	};
}
