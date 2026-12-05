// The Daily Trivia the page was opened for: from the "Play" of the day's public page, which opens
// the app with `?daily=1`, or in the Discord server's channel its Daily Trivia arrives in, as the
// first status the server answers once the player may play says, where today's play isn't finished.
// Its screen opens once the player may play, a new guest after "Accept and play", and once per page,
// unless the page was opened with a room's link too, which wins. The address drops `?daily=1` as
// it's used, so that a reload doesn't open it again.
import type { Readable } from '@partydita/game-kit';
import type { Menu } from '../menu';
import type { ReadyToPlay } from '../readyToPlay';
import type { AddressPage } from '../roomAddress';
import { isFinished, type DailyCard } from './dailyStatus';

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

/**
 * Whether today's status opens the Daily Trivia by itself: the server says it was asked from the
 * Discord server's channel its Daily Trivia arrives in (`here`), and today's play isn't finished.
 */
export function opensHere(card: DailyCard): boolean {
	return card.kind === 'today' && card.status.here === true && !isFinished(card.status);
}

export interface DailyLinkOptions {
	/** Whether the page was opened with a room's link, which wins. */
	readonly room: boolean;
	/** Whether the player may play: signed in, with the current terms. */
	readonly ready: Pick<ReadyToPlay, 'subscribe'>;
	/** Today's status, known only while the player may play. */
	readonly status: Pick<Readable<DailyCard>, 'subscribe'>;
	/** Whether the Daily Trivia's screen is open. */
	readonly screen: Pick<Menu, 'setOpen'>;
	/** The page whose address asks for it, read as this is called. */
	readonly page: AddressPage;
}

/** As the page starts, once, for as long as it lives. */
export function openDailyFromLink({ room, ready, status, screen, page }: DailyLinkOptions): void {
	if (room) {
		dropDailyFromAddress(page);
		return;
	}
	const linked = dailyInAddress(page.location.search);
	// Once it opened, or the first status said it doesn't open here, nothing opens it on this page
	// again: a later status, as the one asked as the screen closes on a play left halfway, would.
	let decided = false;
	ready.subscribe((now) => {
		if (!now || !linked || decided) return;
		decided = true;
		dropDailyFromAddress(page);
		screen.setOpen(true);
	});
	status.subscribe((card) => {
		if (card.kind === 'unknown' || decided) return;
		decided = true;
		if (opensHere(card)) screen.setOpen(true);
	});
}
