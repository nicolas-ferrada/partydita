// The player's pick, as the production client takes it: a press on a half, or a key of a physical
// keyboard by the half's place, 1, A and the arrows up and left for the first and 2, B and the
// arrows down and right for the second, picks it for the dilemma on screen, and the side already
// theirs again sends nothing. The pick shows at once, until the room says otherwise: one it refused
// or didn't answer shows the one it holds, as a newer private view does. Nothing here is logged.
import { pageKeys, shownChoice, type ChoiceTap } from '@partydita/game-kit';
import {
	dilemmaPick,
	type Action,
	type DilemmaPhaseViews,
	type DilemmaSide,
} from '@partydita/protocol';
import type { Attachment } from 'svelte/attachments';
import type { AskNote } from './asks';
import type { HalfLook } from './duel';

/** Each key that picks, by `KeyboardEvent.key`, whatever the case, and the side it picks. */
const KEYS: ReadonlyMap<string, DilemmaSide> = new Map([
	['1', 0],
	['a', 0],
	['A', 0],
	['ArrowUp', 0],
	['ArrowLeft', 0],
	['2', 1],
	['b', 1],
	['B', 1],
	['ArrowDown', 1],
	['ArrowRight', 1],
]);

/**
 * The side a key picks, by the half's place, or null for any other key. The numeric keypad's 1 and
 * 2 are "1" and "2" with Num Lock on.
 */
export function keyedSide(key: string): DilemmaSide | null {
	return KEYS.get(key) ?? null;
}

/**
 * The pick a press on `side` sends, for the view's dilemma, or null where it sends nothing: the
 * player may not pick now, as one who watches or while the room opens again, or `side` is already
 * shown as theirs.
 */
export function pickOf(
	view: Pick<DilemmaPhaseViews['choose'], 'index'>,
	side: DilemmaSide,
	now: {
		/** The side the screen shows as the player's. */
		readonly shown: DilemmaSide | null;
		/** The player may pick now. */
		readonly open: boolean;
	},
): Action<string> | null {
	if (!now.open || now.shown === side) return null;
	return dilemmaPick(view, side);
}

/**
 * The side the screen shows as the player's: their last tap while its ask is on its way, and the
 * one the server holds once the room refused it or didn't answer, a newer private view came, or the
 * dilemma is another.
 */
export function shownPick(
	tap: ChoiceTap<DilemmaSide> | null,
	now: {
		/** The dilemma on screen. */
		readonly index: number;
		/** The player's private view now. */
		readonly heard: unknown;
		/** What the room said of the player's last action that didn't go through. */
		readonly said: AskNote | undefined;
		/** The side the server holds as theirs, from their private view, or null. */
		readonly server: DilemmaSide | null;
	},
): DilemmaSide | null {
	return shownChoice(tap, {
		question: now.index,
		heard: now.heard,
		failed: now.said?.ask === 'pick',
		server: now.server,
	});
}

/**
 * How the half of `side` looks as it's picked, by the side `shown` as the player's: the other side
 * stays open, since a press on it changes the pick, where a faded control's words would come short
 * of 4.5:1.
 */
export function pickLook(
	side: DilemmaSide,
	shown: DilemmaSide | null,
	watching: boolean,
): HalfLook {
	if (watching) return 'off';
	return shown === side ? 'mine' : 'open';
}

/**
 * An attachment for the pick's element: while it's attached, the keys that pick go to `pick`, as
 * game-kit's page keys hand them over, and the page doesn't scroll with them. One who isn't
 * `playing` leaves every key to the page.
 */
export function pickKeys(
	pick: (side: DilemmaSide) => void,
	playing: () => boolean,
): Attachment<HTMLElement> {
	return pageKeys((event) => {
		const side = keyedSide(event.key);
		if (side === null || !playing()) return false;
		pick(side);
		return true;
	});
}
