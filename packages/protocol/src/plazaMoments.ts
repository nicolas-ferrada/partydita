// The plaza's moments, which the room passes on as it does walks: a gesture, a quick phrase, a kick
// of the ball its members share and a hit on the piñata they break together; and those toys as the
// room has them. None of it is a rule of any game: the room decides nothing in the plaza but the
// piñata's count, and what's only for show, as the ball's roll, each client works out itself.
import { number, object, string, type Reader } from './parse';
import { place, type Place } from './walk';

/**
 * The gestures the room takes, by id. A client ignores one it gets that it doesn't know. The shop
 * may sell some, as `gesture:<id>` (`cosmetics.ts`): the room takes one of those only from a player
 * who owns it, and passes it on to everyone alike.
 */
export const PLAZA_GESTURES = ['wave', 'clap', 'dance', 'laugh', 'cheer', 'bow', 'cumbia'] as const;
export type PlazaGesture = (typeof PLAZA_GESTURES)[number];

/**
 * The quick phrases the room takes, by id, never their text: each client shows one in its own
 * player's language, and ignores one it gets that it doesn't know.
 */
export const PLAZA_PHRASES = ['hello', 'good_game', 'one_more', 'wait_for_me', 'lets_go'] as const;
export type PlazaPhrase = (typeof PLAZA_PHRASES)[number];

/** A kick of the plaza's ball. */
export interface Kick {
	/** Where the ball was as it was kicked: x and z, in the plaza's metres, as a walk's `pos`. */
	readonly ball: Place;
	/** Which way, in whole degrees: 0 toward +x, 90 toward +z, as a walk's heading. */
	readonly dir: number;
	/** How hard, from 0 to 1. */
	readonly power: number;
}

/** A moment the player makes in the plaza: one per press, or per swing at the piñata. */
export type Moment =
	| { readonly kind: 'gesture'; readonly gesture: PlazaGesture }
	| { readonly kind: 'phrase'; readonly phrase: PlazaPhrase }
	| ({ readonly kind: 'kick' } & Kick)
	/** A swing at the piñata. */
	| { readonly kind: 'hit' };

/**
 * A moment the room passed on, with the id of the member who made it. Gestures and phrases come
 * from the others only, never back to the sender. Kicks, hits and a break come to everyone, the
 * player's own included, in the order the room took them.
 */
export type PlazaMessage = { readonly t: 'plaza'; readonly id: string } & (
	| { readonly kind: 'gesture'; readonly gesture: string }
	| { readonly kind: 'phrase'; readonly phrase: string }
	| ({ readonly kind: 'kick' } & Kick)
	/** The piñata has taken `hits` of the `of` that break it: the room's count, to draw as it is. */
	| { readonly kind: 'hit'; readonly hits: number; readonly of: number }
	/** This member's hit broke it, and the next one hangs, whole, at `next`, on the server's clock. */
	| { readonly kind: 'break'; readonly next: number }
);

/** The piñata as the room has it. */
export interface Pinata {
	readonly hits: number;
	/** How many hits break it: it may change from one piñata to the next, never during one. */
	readonly of: number;
	/** It broke, and the next one hangs then, on the server's clock. */
	readonly next?: number;
}

/** The plaza's toys as the room has them, in a member's `welcome`. */
export interface Toys {
	readonly pinata: Pinata;
	/**
	 * The ball's last kick, with when the room got it, on the server's clock. Without it, nobody
	 * kicked lately, and the ball is at its spot.
	 */
	readonly kick?: Kick & { readonly at: number };
}

/**
 * How the room refuses a moment, in an `err` with the moment's `cid`. A moment that went out gets
 * no answer at all.
 * - `bad_moment`: not one the room takes: an unknown kind or id, or a number out of range.
 * - `locked_gesture`: a gesture the shop sells that the player doesn't own.
 * - `rate_limited`: too many of that kind too fast for this player, gestures and phrases together:
 *   drop it, and once the player slows down, the next ones go out.
 * - `not_member`: from the room's audience, or from someone no longer in the room.
 * - `no_pinata`: a hit while no piñata hangs, after a break until its `next`.
 */
export const MOMENT_ERROR_CODES = [
	'bad_moment',
	'locked_gesture',
	'rate_limited',
	'not_member',
	'no_pinata',
] as const;
export type MomentErrorCode = (typeof MOMENT_ERROR_CODES)[number];

/** Whether `id` is a gesture this app knows. */
export function isPlazaGesture(id: string): id is PlazaGesture {
	return (PLAZA_GESTURES as readonly string[]).includes(id);
}

/** Whether `id` is a phrase this app knows. */
export function isPlazaPhrase(id: string): id is PlazaPhrase {
	return (PLAZA_PHRASES as readonly string[]).includes(id);
}

/**
 * The moment to send, in the shape the room takes: a kick's place rounded to the centimetre, its
 * heading turned into a whole degree from 0 to 359 and its power rounded to the hundredth, within
 * 0 and 1. Null when it isn't one: a gesture or a phrase not on its list, or a number that isn't
 * finite. How far the ball may be is the room's to decide: it refuses what it doesn't take.
 */
export function buildMoment(moment: Moment): Moment | null {
	switch (moment.kind) {
		case 'gesture':
			return isPlazaGesture(moment.gesture) ? { kind: 'gesture', gesture: moment.gesture } : null;
		case 'phrase':
			return isPlazaPhrase(moment.phrase) ? { kind: 'phrase', phrase: moment.phrase } : null;
		case 'kick': {
			const { ball, dir, power } = moment;
			const at: Place = [hundredths(ball[0]), hundredths(ball[1])];
			if (![...at, dir, power].every(Number.isFinite)) return null;
			const heading = ((Math.round(dir) % 360) + 360) % 360;
			return {
				kind: 'kick',
				ball: at,
				dir: heading,
				power: Math.min(1, Math.max(0, hundredths(power))),
			};
		}
		case 'hit':
			return { kind: 'hit' };
		default:
			return null;
	}
}

// `+ 0` turns the -0 that a small negative rounds to into 0.
function hundredths(value: number): number {
	return Math.round(value * 100) / 100 + 0;
}

const kickFields = object((kick) => ({
	ball: kick.required('ball', place),
	dir: kick.required('dir', number),
	power: kick.required('power', number),
}));

const made = object((message) => ({
	id: message.required('id', string),
	kind: message.required('kind', string),
}));

/** What each kind of `plaza` message carries besides who made it. */
const KINDS: { readonly [K in PlazaMessage['kind']]: Reader<object> } = {
	gesture: object((m) => ({ gesture: m.required('gesture', string) })),
	phrase: object((m) => ({ phrase: m.required('phrase', string) })),
	kick: kickFields,
	hit: object((m) => ({ hits: m.required('hits', number), of: m.required('of', number) })),
	break: object((m) => ({ next: m.required('next', number) })),
};

/**
 * A `plaza` message, or null for a kind this app doesn't know, which it ignores: the room may add
 * kinds. A gesture's or a phrase's id is kept as it came, for the client to ignore one it doesn't
 * know.
 */
export const plazaMessage: Reader<PlazaMessage | null> = (value, at) => {
	const { id, kind } = made(value, at);
	// Only its own keys: a `constructor` kind mustn't find Object's.
	if (!Object.prototype.hasOwnProperty.call(KINDS, kind)) return null;
	const rest = KINDS[kind as PlazaMessage['kind']](value, at);
	return { t: 'plaza', id, kind, ...rest } as PlazaMessage;
};

const pinata: Reader<Pinata> = object((p) => ({
	hits: p.required('hits', number),
	of: p.required('of', number),
	...p.optional('next', number),
}));

/** The plaza's toys, as a member's `welcome` has them. */
export const toys: Reader<Toys> = object((t) => ({
	pinata: t.required('pinata', pinata),
	...t.optional('kick', (value, at) => ({
		...kickFields(value, at),
		...object((k) => ({ at: k.required('at', number) }))(value, at),
	})),
}));
