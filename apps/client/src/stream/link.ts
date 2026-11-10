// The OBS link a page may have been opened with, which the entry reads before anything of the app
// starts: an address that carries one opens the stream page alone. The key leaves the address at
// once, and stays in memory only.
import { readObsLink, type ObsLinkParts } from '@partydita/protocol';

/** The part of the page that holds its address. */
export interface PageAddress {
	readonly location: { readonly search: string; readonly hash: string; readonly pathname: string };
	readonly history: { replaceState(data: null, unused: string, url: string): void };
}

/**
 * The OBS link the page was opened with, if any, which leaves the address with its query and its
 * hash, as the production client's did, so that nothing on the page keeps the key. Any other
 * address reads as none, and stays as it is.
 */
export function takeObsLink(page: PageAddress): ObsLinkParts | undefined {
	const link = readObsLink(page.location);
	if (link !== undefined) page.history.replaceState(null, '', page.location.pathname);
	return link;
}
