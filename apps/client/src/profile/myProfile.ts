// Loading the player's own profile, as "Your profile" shows it: what the server says, never as a
// rejection. A session_revoked says the account no longer exists: the session forgets it, and the
// screen closes, as the account screen's do.
import { describeFailure, type Session } from '@partydita/core';
import { getMyProfile, MY_PROFILE_ERROR_CODES, type MyProfile } from '@partydita/protocol';
import type { Failed } from '../account';

/** What loading the profile came to. */
export type ProfileLoaded = { readonly kind: 'loaded'; readonly profile: MyProfile } | Failed;

/** Loads the player's own profile with their session. */
export async function loadMyProfile(session: Pick<Session, 'send'>): Promise<ProfileLoaded> {
	try {
		return { kind: 'loaded', profile: await session.send(getMyProfile()) };
	} catch (error) {
		const failure = describeFailure(error, MY_PROFILE_ERROR_CODES);
		return failure.kind === 'own' ? { kind: 'signedOut' } : failure;
	}
}
