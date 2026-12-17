// A room's invite link: the site's page that opens the client with the room's code.
import { FROM_PARAM, INVITE_SOURCE } from './linkSource';

/**
 * The query parameter a room's code travels in to the client: in an invite link, and back from a
 * sign-in by redirect.
 */
export const ROOM_PARAM = 'room';

/**
 * A room's invite link at `origin`, such as `https://partydita.com/?room=ABCD&lang=es&from=invite`.
 * A shared link's preview names only the room's code, in `lang`: the app's locale, `en` or `es`. It
 * says it's an invite, as the source of the link that brought whoever opens it (`linkSource`).
 */
export function roomLink(origin: string, code: string, lang: string): string {
	const url = new URL('/', origin);
	url.searchParams.set(ROOM_PARAM, code);
	url.searchParams.set('lang', lang);
	url.searchParams.set(FROM_PARAM, INVITE_SOURCE);
	return url.href;
}
