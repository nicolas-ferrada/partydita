// The room's code in the page's address: the room a link opens the app with, and the room the
// player is in, so that a reload comes back to it.
import { readLoginReturn, ROOM_PARAM, roomCode, type OAuthStart } from '@partydita/protocol';

/**
 * A provider's sign-in start that comes back to the room `code` names, the one the player is in or
 * waits to get into: the provider takes the whole page away, and the address with it. One that
 * names a room already keeps its own.
 */
export function startWithRoom(start: OAuthStart, code: string | undefined): OAuthStart {
	return code === undefined || start.room !== undefined ? start : { ...start, room: code };
}

/**
 * The room's code that the page's query carries, such as `?room=abcd`, in capitals. Anything that
 * isn't a code's letters is ignored.
 */
export function roomInAddress(search: string): string | undefined {
	const { room } = readLoginReturn(search);
	return room === undefined ? undefined : roomCode(room);
}

/** The part of the page's window whose address carries the room. */
export interface AddressPage {
	readonly location: Pick<Location, 'pathname' | 'search' | 'hash'>;
	readonly history: Pick<History, 'state' | 'replaceState'>;
}

/**
 * Puts a room's code in the page's address, or takes it out for none, keeping the rest of it, in
 * place: the browser's history gets no new entry. An address that says so already is left alone.
 */
export function showRoomInAddress(page: AddressPage, code: string | undefined): void {
	const { location, history } = page;
	const params = new URLSearchParams(location.search);
	if ((params.get(ROOM_PARAM) ?? undefined) === code) return;
	if (code === undefined) params.delete(ROOM_PARAM);
	else params.set(ROOM_PARAM, code);
	const query = params.toString();
	try {
		history.replaceState(
			history.state,
			'',
			`${location.pathname}${query === '' ? '' : `?${query}`}${location.hash}`,
		);
	} catch {
		// Nothing to do: a browser may refuse it, as Safari does past a number of calls. The address
		// only helps a reload, and the stay goes on.
	}
}
