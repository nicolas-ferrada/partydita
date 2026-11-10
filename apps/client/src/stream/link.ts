// The OBS link a page may have been opened with, which the entry reads before anything of the app
// starts: an address that carries one opens the stream page alone. The key leaves the address at
// once, and stays in memory and in the tab, so that OBS's own refresh, which reloads the address
// the page has, opens the stream page again.
import { readObsLink, type ObsLinkParts } from '@partydita/protocol';

/** The tab's session storage: its own for each OBS source, and kept across its reloads. */
type TabStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** The part of the page that holds its address and the tab's storage. */
export interface LinkPage {
	readonly location: { readonly search: string; readonly hash: string; readonly pathname: string };
	readonly history: { replaceState(data: null, unused: string, url: string): void };
	/** The tab's session storage. Reaching it may throw, as where the browser blocks storage. */
	readonly storage: () => TabStorage;
}

/** The OBS link the stream page shows, and where it's kept. */
export interface TakenLink {
	readonly parts: ObsLinkParts;
	/**
	 * Whether the tab keeps it, so that a reload of the page opens the stream page again. Where it
	 * can't, it's in memory alone.
	 */
	readonly kept: boolean;
	/** Lets go of it in the tab, as once it no longer works. */
	forget(): void;
}

/** The item the tab keeps the link in, as the link's own hash writes it. */
const KEPT = 'partydita:obs';

/**
 * The OBS link the page was opened with, which leaves the address with its query and its hash, as
 * the production client's did, and which the tab keeps where it can. Or, at the page's bare path,
 * as that leaves it, the link the tab kept, as OBS reloads the source. Any other address, an
 * invite's or the Activity's included, reads as none and stays as it is. Nothing of the key is
 * ever said where the tab can't store it: the page goes on with it in memory.
 */
export function takeObsLink(page: LinkPage): TakenLink | undefined {
	const { location } = page;
	let parts = readObsLink(location);
	let kept = false;
	try {
		if (parts !== undefined) {
			page.history.replaceState(null, '', location.pathname);
			const { key, lang } = parts;
			const hash = new URLSearchParams({ obs: key, ...(lang === undefined ? {} : { lang }) });
			page.storage().setItem(KEPT, hash.toString());
			kept = true;
		} else if (location.search === '' && location.hash === '') {
			parts = readObsLink({ search: '', hash: page.storage().getItem(KEPT) ?? '' });
			kept = parts !== undefined;
		}
	} catch {
		// The tab can't keep it: the link stays in memory alone.
	}
	return (
		parts && {
			parts,
			kept,
			forget() {
				try {
					page.storage().removeItem(KEPT);
				} catch {
					// Nothing kept, or nothing to reach: nothing to forget.
				}
			},
		}
	);
}
