// "Your profile" on its way, from the press that opens it to what it shows: one wait, whose one
// shape stands for its code and the profile alike, laid out as the profile will be as far as the
// session knows the player, so that what comes fades in once, where its shape stood.
import type { PublicUser } from '@partydita/protocol';
import { guestSignIns } from '../linkedAccounts';
import { communityLine } from './communityLine';

/**
 * Whether "Your profile" waits: while its code comes, and then, while its frame's shape still
 * stands for what it shows, until it says that what it shows is there (`coming`: the profile, or
 * why it didn't come), which it hasn't yet as it mounts. Once it showed, a wait of its own, as
 * after "Try again", has its own shapes.
 */
export function profileWaits(
	code: boolean,
	covered: boolean,
	coming: boolean | undefined,
): boolean {
	return !code || (covered && coming !== false);
}

/** "Your profile"'s shape, laid out as the profile will be. */
export interface ProfileShapeOf {
	/**
	 * A guest's: what playing as a guest means, before "Edit your account" and the community's row;
	 * an account's community's row comes first.
	 */
	readonly guest: boolean;
	/** How many ways to sign in a guest's notice offers, under what it says. */
	readonly signIns: number;
	/** Whether the community's row has a line under its title, as from the silver rank up. */
	readonly communityHint: boolean;
}

/**
 * "Your profile"'s shape for `player`, as their session has them, where the platform can take the
 * page to a provider and back to sign in (`signIn`), or not. Their rank is their session's level's,
 * as the profile's will be. What only the profile says isn't in it: whether the player is a founder,
 * and the lines while the server still makes founders.
 */
export function profileShape(
	player: Pick<PublicUser, 'kind' | 'level'>,
	signIn: boolean,
): ProfileShapeOf {
	const guest = player.kind === 'guest';
	return {
		guest,
		signIns: guest ? guestSignIns(signIn).length : 0,
		communityHint:
			communityLine({ founder: false, level: { level: player.level } }).hint !== undefined,
	};
}
