// What a failed call shows the player, the same on every screen: the maintenance screen, or a text
// where the action was. An endpoint's own codes are its caller's to show. And the suspension a way
// into a room met, which shows a screen of its own instead of the room.
import { isErrorCode, type Ban } from '@partydita/protocol';
import type { MessageKey } from '../i18n/messages';
import { ApiError, NetworkError } from './errors';

/** The prefix of a 429's code, one per kind of request there were too many of. */
const TOO_MANY = 'too_many_';

/** An endpoint's own codes that its caller shows: all but its `too_many_*`, which wait the same. */
export type OwnCode<Code extends string> = Exclude<Code, `${typeof TOO_MANY}${string}`>;

/** The texts a failure shows where the action was. */
type NoteText = Extract<MessageKey, 'failure.unexpected' | 'failure.offline' | 'failure.wait'>;

/** What a failed call shows. */
export type Failure<Own extends string = never> =
	/** The server is in maintenance: the maintenance screen, whose "Try again" repeats the step. */
	| { readonly kind: 'maintenance' }
	/**
	 * A text where the action was, and whether it offers "Try again". A wait for too many requests
	 * doesn't: the player waits a moment and acts again.
	 */
	| { readonly kind: 'note'; readonly text: NoteText; readonly retry: boolean }
	/** One of the endpoint's own codes, which only its caller knows how to show. */
	| { readonly kind: 'own'; readonly code: Own };

const MAINTENANCE: Failure = { kind: 'maintenance' };
const WAIT: Failure = { kind: 'note', text: 'failure.wait', retry: false };
const UNEXPECTED: Failure = { kind: 'note', text: 'failure.unexpected', retry: true };
const OFFLINE: Failure = { kind: 'note', text: 'failure.offline', retry: true };

/**
 * What a call's failure shows. `own` lists the endpoint's codes (`ApiRequest.errors`), which it
 * leaves to the caller, but for their `too_many_*`.
 * - `503 maintenance`: the maintenance screen.
 * - Any `too_many_*`: a wait.
 * - No connection (a NetworkError): a text that says so.
 * - Anything else is unexpected: `internal`, another generic code (a bug in the app, or
 *   `unauthorized` once the session couldn't be renewed), a code this app doesn't know, an answer
 *   off the API's shape (a ProtocolError), or anything else thrown.
 */
export function describeFailure<Code extends string = never>(
	error: unknown,
	own: readonly Code[] = [],
): Failure<OwnCode<Code>> {
	if (error instanceof ApiError) return describeErrorCode(error.code, own);
	if (error instanceof NetworkError) return OFFLINE;
	return UNEXPECTED;
}

/**
 * What an error code shows, as `describeFailure` tells it, for a code that arrives without a call:
 * a sign-in by redirect brings its code back in the page's address.
 */
export function describeErrorCode<Code extends string = never>(
	code: string,
	own: readonly Code[] = [],
): Failure<OwnCode<Code>> {
	if (code === 'maintenance') return MAINTENANCE;
	if (code.startsWith(TOO_MANY)) return WAIT;
	if (isErrorCode(own, code)) return { kind: 'own', code: code as OwnCode<Code> };
	return UNEXPECTED;
}

/**
 * The player's suspension, where a way into a room or its ticket met it (`banned`): the suspended
 * screen shows instead of the room, never as a passing failure, and nothing asks again, since it
 * doesn't change before it ends. Undefined for any other failure.
 */
export function suspensionOf(error: unknown): Ban | undefined {
	return error instanceof ApiError ? error.ban : undefined;
}
