// Hears from any call to the server's API that this app is out of date.
import { ApiError, type ApiClient } from '@partydita/core';
import type { ConsentErrorCode } from '@partydita/protocol';

// The code the server answers when the consent version this app sends isn't the current one: the
// server has moved on, and the app is older than it.
const OUTDATED = 'consent_outdated' satisfies ConsentErrorCode;

/** Whether a call's failure says this app is out of date. */
export function saysOutdated(error: unknown): boolean {
	return error instanceof ApiError && error.code === OUTDATED;
}

/**
 * The API client, which calls `onOutdated` whenever a call's answer says this app is out of date.
 * The call still fails as it would, for its caller to handle.
 */
export function hearOutdated(api: ApiClient, onOutdated: () => void): ApiClient {
	return {
		async send(request, session) {
			try {
				return await api.send(request, session);
			} catch (error) {
				if (saysOutdated(error)) onOutdated();
				throw error;
			}
		},
	};
}
