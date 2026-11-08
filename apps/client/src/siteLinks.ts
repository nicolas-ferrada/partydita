// How the app opens the site's pages, such as the terms, where a link from the page can't.
import type { Platform } from '@partydita/core';

/** Opens one of the site's pages, by its path and query, such as `/terms?lang=es`. */
export type OpenPage = (page: string) => void;

/**
 * Opens the site's pages outside the app, through the platform, at the site's public origin: the
 * page's own origin there may be a proxy's, such as Discord's, which serves nothing outside the
 * app. Undefined where a plain link opens them by itself, and where the build has no valid site
 * origin, which leaves the plain link.
 */
export function pageOpener(
	links: Platform['externalLinks'],
	site: string | undefined,
): OpenPage | undefined {
	if (!links.available || !site) return undefined;
	let origin: string;
	try {
		origin = new URL(site).origin;
	} catch {
		return undefined;
	}
	return (page) => links.open(new URL(page, origin).href);
}
