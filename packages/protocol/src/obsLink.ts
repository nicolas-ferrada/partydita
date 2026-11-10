// The OBS link, built from its key as the API documents it.

/** The name OBS gives the source a dragged link makes. */
const LAYER_NAME = 'Partydita';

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
