// How a call to the server fails, besides an answer off the API's shape (the protocol's
// ProtocolError). No message carries the session, a player's id or their nickname.
import type { Ban, ErrorBody } from '@partydita/protocol';

/**
 * The server answered an error. The status tells the class, and the code what happened: one of the
 * endpoint's own, a generic one (`GENERIC_ERROR_CODES`), a 429's `too_many_*`, or one this app
 * doesn't know.
 */
export class ApiError extends Error {
	override readonly name = 'ApiError';
	readonly status: number;
	readonly code: string;
	/** The pending sign-in's token, which a provider sign-in's `consent_required` carries. */
	declare readonly pending?: string;
	/** The player's suspension, which a way into a room's `banned` carries. */
	declare readonly ban?: Ban;

	constructor(status: number, body: ErrorBody) {
		super(`The server answered ${status} ${body.error}`);
		this.status = status;
		this.code = body.error;
		// Not enumerable, so that whatever copies an error's fields, such as an error report, leaves
		// out the player's token and why their account is suspended.
		for (const key of ['pending', 'ban'] as const) {
			if (body[key] !== undefined) {
				Object.defineProperty(this, key, { value: body[key], enumerable: false });
			}
		}
	}
}

/** The server couldn't be reached, or the connection dropped before its whole answer came. */
export class NetworkError extends Error {
	override readonly name = 'NetworkError';

	constructor() {
		super('The server could not be reached');
	}
}
