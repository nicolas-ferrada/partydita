// The body of every error the server answers, and the error codes any endpoint may answer.
import { banFields, BANNED, type Ban } from './ban';
import { object, parser, string, type Parse } from './parse';

/**
 * Codes any endpoint may answer on top of its own. The HTTP status tells the class, and the code
 * what happened. Players never see a code: the app maps each to its own text.
 * - `bad_json` (400), `not_found` (404) and `too_large` (413): a bug in the app.
 * - `unauthorized` (401): no session, a malformed one or one past its `exp`. Renew it and retry
 *   once. Some endpoints answer it with a meaning of their own, and list it as theirs.
 * - `internal` (500): an unexpected failure. Try again later.
 * - `maintenance` (503): the server is in maintenance. Offer "Try again", never retry in a loop.
 *
 * A 429 says there were too many requests of a kind for now: wait a moment, never retry in a
 * loop. Its `too_many_*` code is the endpoint's own.
 */
export const GENERIC_ERROR_CODES = [
	'bad_json',
	'unauthorized',
	'not_found',
	'too_large',
	'internal',
	'maintenance',
] as const;

export type GenericErrorCode = (typeof GENERIC_ERROR_CODES)[number];

/** What a failed request's body says. */
export interface ErrorBody {
	/** The error code: a string, since the server may answer codes this app doesn't know. */
	readonly error: string;
	/**
	 * The pending sign-in's token, with a provider sign-in's `consent_required`: short-lived, kept
	 * in memory only, and sent back to accept the terms.
	 */
	readonly pending?: string;
	/** The suspension, with a way into a room's `banned` (`BANNED`). */
	readonly ban?: Ban;
}

export const parseErrorBody: Parse<ErrorBody> = parser(
	object((body) => {
		const error = body.required('error', string);
		return {
			error,
			...body.optional('pending', string),
			...(error === BANNED ? { ban: banFields(body) } : {}),
		};
	}),
);

/** Whether a code is one of a list's, such as an endpoint's, narrowing it to that list's type. */
export function isErrorCode<C extends string>(codes: readonly C[], code: string): code is C {
	return (codes as readonly string[]).includes(code);
}
