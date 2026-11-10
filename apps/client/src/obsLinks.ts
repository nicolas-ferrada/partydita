// Where the player's OBS link leads OBS: the stream page, at the site's public origin.
import { obsLink } from '@partydita/protocol';
import { siteOrigin } from './siteLinks';

/** The player's OBS link, for its key, in `lang`: the language on screen, which the stream page speaks. */
export type ObsLinker = (key: string, lang: string) => string;

/**
 * Builds OBS links at the site's public origin: OBS opens them outside the app, and the page's own
 * origin may be a proxy's, such as Discord's, which serves nothing outside it. At the page's own
 * origin where the build has no valid site origin, as on a local dev server.
 */
export function obsLinker(site: string | undefined, pageOrigin: string): ObsLinker {
	const origin = siteOrigin(site) ?? pageOrigin;
	return (key, lang) => obsLink(origin, key, lang);
}
