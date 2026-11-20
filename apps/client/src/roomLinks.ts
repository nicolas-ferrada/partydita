// Where a room's invite link leads the friends it's sent to: the site, at its public origin. And
// how they're invited, with that link and the line that says what it is, or with the link alone,
// copied, where the platform invites by it.
import type { Capability, Invite, InviteOutcome } from '@partydita/core';
import { roomLink } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { siteOrigin } from './siteLinks';

/** A room's invite link, for its code, with its preview in `lang`, the app's locale. */
export type RoomLinker = (code: string, lang: string) => string;

/**
 * Builds rooms' invite links at the site's public origin: the page's own origin may be a proxy's,
 * such as Discord's, which serves nothing outside the app. At the page's own origin where the build
 * has no valid site origin, as on a local dev server.
 */
export function roomLinker(site: string | undefined, pageOrigin: string): RoomLinker {
	const origin = siteOrigin(site) ?? pageOrigin;
	return (code, lang) => roomLink(origin, code, lang);
}

/** The ways to bring friends to a room, by its code, in the language on screen at the time. */
export interface RoomInvites {
	/** The room's link, which its QR code carries: the one an invite sends. */
	readonly linkTo: (code: string) => string;
	/**
	 * Invites friends the platform's own way, with the room's line and its link, where the
	 * platform can. Called straight from the press, which a browser needs to share or copy.
	 */
	readonly invite: ((code: string) => Promise<InviteOutcome>) | undefined;
	/**
	 * Copies the room's link alone, and settles with whether it did, where the platform invites by
	 * that link. Called straight from the press, as the invite is.
	 */
	readonly copyLink: ((code: string) => Promise<boolean>) | undefined;
}

/** The ways to bring friends to a room, through the platform's invite and with `link`'s links. */
export function roomInvites(
	invite: Capability<Invite>,
	link: RoomLinker,
	i18n: Pick<I18n, 'locale' | 't'>,
): RoomInvites {
	const linkTo = (code: string) => link(code, i18n.locale);
	const linkCopy = invite.available ? invite.linkCopy : invite;
	return {
		linkTo,
		invite: invite.available
			? (code) =>
					invite.toRoom({
						code,
						link: linkTo(code),
						message: i18n.t('room.inviteMessage', { code }),
					})
			: undefined,
		copyLink: linkCopy.available ? (code) => linkCopy.copy(linkTo(code)) : undefined,
	};
}
