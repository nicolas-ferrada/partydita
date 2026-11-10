// The key of a player's OBS link over HTTP, which the link to their stream screen carries.
import { object, parser, string, type Parse } from './parse';
import type { ApiRequest } from './request';

/** The key of a player's OBS link (`obsLink`): the same until the player asks for a new one. */
export interface ObsKey {
	readonly key: string;
}

export const parseObsKey: Parse<ObsKey> = parser(
	object((link) => ({ key: link.required('key', string) })),
);

export interface ObsKeyRequest {
	/**
	 * The room the player is in now, if any. The link follows its owner's room by itself, and points
	 * there only if it points nowhere.
	 */
	readonly room?: string;
	/** A new key, so that the source made with the old one stops working. */
	readonly reset?: true;
}

/**
 * - `no_profile`: the account no longer exists.
 * - `too_many_changes`: too many new keys lately. Wait a moment.
 */
export const OBS_KEY_ERROR_CODES = ['no_profile', 'too_many_changes'] as const;

export type ObsKeyErrorCode = (typeof OBS_KEY_ERROR_CODES)[number];

/** The key of the player's OBS link, or a new one with `reset`. */
export function getObsKey({ room, reset }: ObsKeyRequest = {}): ApiRequest<
	ObsKey,
	ObsKeyErrorCode
> {
	return {
		method: 'POST',
		path: '/api/obs/link',
		session: 'required',
		body: { ...(room === undefined ? {} : { room }), ...(reset ? { reset } : {}) },
		parse: parseObsKey,
		errors: OBS_KEY_ERROR_CODES,
	};
}
