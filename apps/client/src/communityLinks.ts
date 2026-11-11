// The community's two public ways in, each kept here alone: the invite into the community's Discord
// server, and Discord's link that adds the app to the player's own server, built from the build's
// Discord app. And how a press on either opens it: outside the app through the platform, where a
// plain link can't, as from Discord's Activity, or in a new tab, as a plain link does.
import type { Platform } from '@partydita/core';

/** The community's Discord server, by its public invite. */
export const COMMUNITY_INVITE = 'https://discord.gg/sc925g9A8V';

/** Opens an absolute URL outside the app. */
export type OpenLink = (url: string) => void;

export interface CommunityLinks {
	/** The invite into the community's Discord server. */
	readonly invite: string;
	/**
	 * Discord's link that adds the app to the player's own server, where the build knows its Discord
	 * app: none otherwise.
	 */
	readonly install: string | undefined;
	/** Opens either through the platform, where a plain link can't: none where it opens by itself. */
	readonly open: OpenLink | undefined;
}

/** The community's links, for the Discord app `clientId` names, opened as `links` opens a page. */
export function communityLinks(
	links: Platform['externalLinks'],
	clientId: string | undefined,
): CommunityLinks {
	return {
		invite: COMMUNITY_INVITE,
		install: installLink(clientId),
		open: links.available ? (url) => links.open(url) : undefined,
	};
}

/**
 * Discord's install link for the app `clientId` names, with the install settings Discord's own
 * page for the app gives it, or none where the build has no id, or one that isn't Discord's.
 */
export function installLink(clientId: string | undefined): string | undefined {
	const id = clientId?.trim() ?? '';
	if (!/^\d+$/.test(id)) return undefined;
	const link = new URL('https://discord.com/oauth2/authorize');
	link.searchParams.set('client_id', id);
	return link.href;
}

/**
 * A press on a link to `url`: through the platform, where it opens links, straight from the press,
 * and otherwise the link's own, in a new tab.
 */
export function followLink(event: Event, url: string, open: OpenLink | undefined): void {
	if (!open) return;
	event.preventDefault();
	open(url);
}
