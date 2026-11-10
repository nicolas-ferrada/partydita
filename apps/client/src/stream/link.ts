// The OBS link a page may have been opened with, which the entry reads before anything of the app
// starts: an address that carries one opens the stream page alone. The key leaves the address at
// once. The stream page keeps it in the tab too (`keptLink.ts`), so that OBS's own refresh, which
// reloads the address the page has, opens the stream page again.
import { readObsLink, type ObsLinkParts } from '@partydita/protocol';

/** The item the tab keeps the stream page's link in, written as the link's own hash. */
export const KEPT_LINK = 'partydita:obs';

/** The part of the page that holds its address and the tab's storage, as the window does. */
export interface LinkPage {
	readonly location: { readonly search: string; readonly hash: string; readonly pathname: string };
	readonly history: { replaceState(data: null, unused: string, url: string): void };
	/** The tab's session storage. Reaching it may throw, as where the browser blocks storage. */
	readonly sessionStorage: Pick<Storage, 'getItem'>;
}

/**
 * The OBS link the page was opened with, if any, which leaves the address with its query and its
 * hash, as the production client's did. Or, at the page's bare path, as that leaves it, the link
 * the tab kept, as OBS reloads the source. Any other address, an invite's or the Activity's
 * included, reads as none and stays as it is, and so does a tab that can't be read.
 */
export function takeObsLink(page: LinkPage): ObsLinkParts | undefined {
	const { location } = page;
	let parts = readObsLink(location);
	if (parts) page.history.replaceState(null, '', location.pathname);
	else if (!location.search && !location.hash) {
		try {
			parts = readObsLink({ search: '', hash: page.sessionStorage.getItem(KEPT_LINK) ?? '' });
		} catch {
			// The tab can't be read: no link.
		}
	}
	return parts;
}
