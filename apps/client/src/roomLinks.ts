// Where a room's invite link leads the friends it's sent to: the site, at its public origin.
import { roomLink } from '@partydita/protocol';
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
