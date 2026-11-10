// The stream page's link, kept in the tab's session storage, which each OBS source has of its own
// and keeps across its reloads: OBS's own refresh reloads the address the page has, which no longer
// holds the link, and the entry takes it from the tab then (`link.ts`).
import type { ObsLinkParts } from '@partydita/protocol';
import { KEPT_LINK } from './link';

/** The link as the tab keeps it. */
export interface KeptLink {
	/** Whether the tab keeps it. Where it can't, it's in memory alone, and a reload loses it. */
	readonly kept: boolean;
	/** Lets go of it in the tab, as once it no longer works. */
	forget(): void;
}

/**
 * Keeps `link` in the tab, written as the link's hash. Every access to the storage may throw, as
 * where the browser blocks it: it fails quietly, and says nothing of the key.
 */
export function keepLink(
	storage: () => Pick<Storage, 'setItem' | 'removeItem'>,
	{ key, lang }: ObsLinkParts,
): KeptLink {
	let kept = false;
	try {
		const hash = new URLSearchParams({ obs: key, ...(lang === undefined ? {} : { lang }) });
		storage().setItem(KEPT_LINK, hash.toString());
		kept = true;
	} catch {
		// The tab can't keep it: the link stays in memory alone.
	}
	return {
		kept,
		forget() {
			try {
				storage().removeItem(KEPT_LINK);
			} catch {
				// Nothing kept, or nothing to reach: nothing to forget.
			}
		},
	};
}
