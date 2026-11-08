// Whether the entry shows, where a player with no session signs in.
import type { Platform, SessionState } from '@partydita/core';

/**
 * Whether the entry shows: the platform signs a player in on one, and there's no session. A session
 * kept on the device counts from the first screen on, so the entry never shows before the plaza
 * for a player who's in, and comes back once their session is forgotten.
 */
export function showsEntry(identity: Platform['identity'], session: SessionState): boolean {
	return identity.available && identity.entry.available && session === null;
}
