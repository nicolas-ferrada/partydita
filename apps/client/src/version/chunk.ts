// Fetches a chunk of the app's own code, and where it doesn't come, says why as far as the page can
// tell. A deploy replaces the files the page fetches its chunks from, and every build names its
// entry anew, its number being in it, and with it each chunk that imports from it: a page older
// than the deploy can't fetch one it hadn't yet, however often it tries, and only leaving its
// version for the new one helps. Otherwise, the device couldn't connect, and fetching it again may.
import type { VersionWatch } from './watch';

/** What fetching a chunk came to. */
export type FetchedChunk<Module> =
	/** It came. */
	| { readonly kind: 'came'; readonly module: Module }
	/** It didn't, and a newer build is out: the platform's relaunch gets it. */
	| { readonly kind: 'outdated' }
	/** It didn't, and no newer build is out: fetching it again may get it. */
	| { readonly kind: 'offline' };

/**
 * Fetches the chunk with `load`, the dynamic import that names it. Where it fails, asks the version
 * watch for a check at once, and says what it came to only once that check answers.
 */
export async function fetchChunk<Module>(
	load: () => Promise<Module>,
	version: Pick<VersionWatch, 'checkNow'>,
): Promise<FetchedChunk<Module>> {
	try {
		return { kind: 'came', module: await load() };
	} catch {
		return { kind: (await version.checkNow()) ? 'outdated' : 'offline' };
	}
}
