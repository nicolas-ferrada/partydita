// What "Your profile"'s way to the community says, as the production client's: "Join the
// community", or, from the silver rank up and for a founder, that their rank shows on the
// community's Discord server, with the line that says how, a founder's naming their badge too. The
// ranks are the API's, only shown.
import type { MessageKey } from '@partydita/core';
import { RANKS, rankOf, type MyProfile } from '@partydita/protocol';

export interface CommunityLine {
	readonly label: Extract<MessageKey, 'community.join' | 'community.rank'>;
	readonly hint?: Extract<MessageKey, 'community.rankHint' | 'community.founderHint'>;
}

type Ranked = Pick<MyProfile, 'founder'> & { readonly level: Pick<MyProfile['level'], 'level'> };

/** The link's words and the line under them, for the profile as the server sent it, once it's there. */
export function communityLine(profile: Ranked | undefined): CommunityLine {
	if (profile?.founder === true) return { label: 'community.rank', hint: 'community.founderHint' };
	if (profile === undefined || rankOf(profile.level.level) === RANKS[0].rank) {
		return { label: 'community.join' };
	}
	return { label: 'community.rank', hint: 'community.rankHint' };
}
