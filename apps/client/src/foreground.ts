// A page that comes back to the foreground may have slept through the room, its socket dead with
// nothing to say so: the stay checks it at once. Only the page showing again counts: one that only
// lost the focus, as to a window beside it, kept running.
import type { Rooms } from './rooms';

/** The page, which says whether it shows. */
export type Page = EventTarget & { readonly visibilityState: DocumentVisibilityState };

/** For as long as the page lives. Returns the function that stops it. */
export function checkStayOnForeground(page: Page, rooms: Pick<Rooms, 'state'>): () => void {
	const onVisibilityChange = (): void => {
		if (page.visibilityState !== 'visible') return;
		const { state } = rooms;
		if (state.kind === 'room') state.connection.checkNow();
	};
	page.addEventListener('visibilitychange', onVisibilityChange);
	return () => {
		page.removeEventListener('visibilitychange', onVisibilityChange);
	};
}
