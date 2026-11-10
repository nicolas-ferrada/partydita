// The OBS link, which opens a player's stream screen in OBS: built from its key, and read back from
// the address it opened.

/** The name OBS gives the source a dragged link makes. */
const LAYER_NAME = 'Partydita';

/** A key as the API gives it: 22 base64url characters. */
const OBS_KEY = /^[A-Za-z0-9_-]{22}$/;

/** What an OBS link carries. */
export interface ObsLinkParts {
	/** The key, which the stream screen asks with (`getObsTicket`). */
	readonly key: string;
	/** The streamer's language, as the link names it, for the screen's texts. */
	readonly lang?: string;
}

/**
 * The OBS link at `origin`, such as
 * `https://partydita.com/?layer-name=Partydita#obs=<key>&lang=es`: the shape the API documents,
 * so that every source already in OBS keeps working. The key goes after the `#`, which never
 * travels in a request. `lang` is the streamer's language, `en` or `es`, since OBS's browser has
 * none.
 */
export function obsLink(origin: string, key: string, lang: string): string {
	const url = new URL('/', origin);
	url.searchParams.set('layer-name', LAYER_NAME);
	url.hash = new URLSearchParams({ obs: key, lang }).toString();
	return url.href;
}

/**
 * The key and the language an address opened from an OBS link carries: from its hash, as the link
 * puts them, else from its query (`?obs=`), which the production client read too, so that no
 * source made either way stops working. Where both have one, the hash's counts. A key off the
 * API's shape, or none, reads as no link.
 */
export function readObsLink(address: {
	readonly search: string;
	readonly hash: string;
}): ObsLinkParts | undefined {
	const hash = new URLSearchParams(address.hash.replace(/^#/, ''));
	const query = new URLSearchParams(address.search);
	// An empty parameter counts as a missing one.
	const read = (name: string): string | undefined => hash.get(name) || query.get(name) || undefined;
	const key = read('obs');
	if (key === undefined || !OBS_KEY.test(key)) return undefined;
	const lang = read('lang');
	return lang === undefined ? { key } : { key, lang };
}
