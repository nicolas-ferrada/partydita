// A room's invite link: the site's page that opens the client with the room's code.

/**
 * The query parameter a room's code travels in to the client: in an invite link, and back from a
 * sign-in by redirect.
 */
export const ROOM_PARAM = 'room';

/**
 * A room's invite link at `origin`, such as `https://partydita.com/?room=ABCD&lang=es`. A shared
 * link's preview names only the room's code, in `lang`: the app's locale, `en` or `es`.
 */
export function roomLink(origin: string, code: string, lang: string): string {
	const url = new URL('/', origin);
	url.searchParams.set(ROOM_PARAM, code);
	url.searchParams.set('lang', lang);
	return url.href;
}
