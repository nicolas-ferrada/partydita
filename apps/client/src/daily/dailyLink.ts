// The Daily Trivia the page was opened for: from the "Play" of the day's public page, which opens
// the app with `?daily=1`, or in the Discord server's channel its Daily Trivia arrives in, as the
// first status the server answers once the player may play says, where today's play isn't finished.
// Its screen opens once the player may play, a new guest after "Accept and play", and once per page,
// unless the page was opened with a room's link too, which wins, or a game runs in the player's room
// as it's decided, whose table the player goes to. The address drops `?daily=1` as it's used, so
// that a reload doesn't open it again.
import type { Readable } from '@partydita/game-kit';
import { followStay } from '../followStay';
import type { Menu } from '../menu';
import type { ReadyToPlay } from '../readyToPlay';
import type { AddressPage } from '../roomAddress';
import type { Rooms } from '../rooms';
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
	/** The stay the player is in, if any: a game running in its room keeps the screen closed. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	/** Whether the player may play: signed in, with the current terms. */
	readonly ready: Pick<ReadyToPlay, 'subscribe'>;
	/** Today's status, known only while the player may play. */
	readonly status: Pick<Readable<DailyCard>, 'subscribe'>;
	/** Whether the Daily Trivia's screen is open. */
	readonly screen: Pick<Menu, 'setOpen'>;
	/** The page whose address asks for it, read as this is called. */
	readonly page: AddressPage;
}

/**
 * As the page starts, once, for as long as it lives. Returns whether it has opened the screen by
 * now, which it does once at most.
 */
export function openDailyFromLink({
	room,
	rooms,
	ready,
	status,
	screen,
	page,
}: DailyLinkOptions): () => boolean {
	let opened = false;
	const open = (): void => {
		opened = true;
		screen.setOpen(true);
	};
	if (room) {
		dropDailyFromAddress(page);
		return () => opened;
	}
	const linked = dailyInAddress(page.location.search);
	// Whether a game runs in the player's room, as it last came. A game closes the screen only as it
	// starts or as the player comes into its room, so one the room already had would stay under the
	// screen: it doesn't open over it. Followed before the rest, which may decide as they subscribe.
	let gameRuns = false;
	followStay(rooms, (state) => {
		gameRuns = state !== undefined && 'room' in state && state.room.view.game !== null;
	});
	// Once it was decided, opened or not, nothing opens it on this page again: a later status, as the
	// one asked as the screen closes on a play left halfway or as the room's game ends, would.
	let decided = false;
	ready.subscribe((now) => {
		if (!now || !linked || decided) return;
		decided = true;
		dropDailyFromAddress(page);
		if (!gameRuns) open();
	});
	status.subscribe((card) => {
		if (card.kind === 'unknown' || decided) return;
		decided = true;
		if (opensHere(card) && !gameRuns) open();
	});
	return () => opened;
}
