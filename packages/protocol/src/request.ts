// One call to an endpoint, described for the app's API client to send: nothing here sends it.
import type { Parse } from './parse';

/**
 * Whether an endpoint takes the session in `Authorization: Bearer`: always, when the device has
 * one, or never. The session never goes in a URL.
 */
export type SessionUse = 'required' | 'optional' | 'none';

/**
 * A call to one endpoint: what to send, how to check what a success answers, and the error codes
 * it answers besides the generic ones.
 */
export interface ApiRequest<Response, Code extends string> {
	readonly method: 'GET' | 'POST';
	/** From the origin, under `/api/`. */
	readonly path: string;
	readonly session: SessionUse;
	/** The JSON body, for an endpoint that takes one. */
	readonly body?: object;
	/**
	 * Checks a success's body, and throws a ProtocolError when it's off-shape. An endpoint that
	 * answers 204 has no body, and its parser takes none.
	 */
	readonly parse: Parse<Response>;
	readonly errors: readonly Code[];
}

/** The parser of a 204 No Content, which has no body to check. */
export const noContent: Parse<void> = () => undefined;
