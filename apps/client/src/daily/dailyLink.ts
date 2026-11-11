// The Daily Trivia the page was opened for, from the "Play" of the day's public page, which opens
// the app with `?daily=1`: its screen opens once the player may play, a new guest after "Accept and
// play", unless the page was opened with a room's link too, which wins. The address drops it as it's
// used, so that a reload doesn't open it again.
import type { Menu } from '../menu';
import type { ReadyToPlay } from '../readyToPlay';
import type { AddressPage } from '../roomAddress';

/** The page's query parameter that asks for the Daily Trivia, `?daily=1`. */
export const DAILY_PARAM = 'daily';

/** Whether a page's query, such as `?daily=1`, with or without its `?`, asks for the Daily Trivia. */
export function dailyInAddress(search: string): boolean {
	return new URLSearchParams(search).get(DAILY_PARAM) === '1';
}

/**
 * Takes the Daily Trivia's parameter out of the page's address, in place, keeping the rest of it:
 * the browser's history gets no new entry. An address without it is left alone.
 */
export function dropDailyFromAddress(page: AddressPage): void {
	const { location, history } = page;
	const params = new URLSearchParams(location.search);
	if (!params.has(DAILY_PARAM)) return;
	params.delete(DAILY_PARAM);
	const query = params.toString();
	try {
		history.replaceState(
			history.state,
			'',
			`${location.pathname}${query === '' ? '' : `?${query}`}${location.hash}`,
		);
	} catch {
		// Nothing to do: a browser may refuse it, as Safari does past a number of calls. The screen
		// still opens once on this page.
	}
}

export interface DailyLinkOptions {
	/** Whether the page was opened with a room's link, which wins. */
	readonly room: boolean;
	/** Whether the player may play: signed in, with the current terms. */
	readonly ready: Pick<ReadyToPlay, 'subscribe'>;
	/** Whether the Daily Trivia's screen is open. */
	readonly screen: Pick<Menu, 'setOpen'>;
	/** The page whose address asks for it, read as this is called. */
	readonly page: AddressPage;
}

/** As the page starts, once, for as long as it lives. */
export function openDailyFromLink({ room, ready, screen, page }: DailyLinkOptions): void {
	if (!dailyInAddress(page.location.search)) return;
	if (room) {
		dropDailyFromAddress(page);
		return;
	}
	let opened = false;
	ready.subscribe((now) => {
		if (!now || opened) return;
		opened = true;
		dropDailyFromAddress(page);
		screen.setOpen(true);
	});
}
