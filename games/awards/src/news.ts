// What's news on the ceremony's screen, as it draws it: an award's drumroll beating on, its winners
// showing at its reveal, and the night's table coming, each once, only as this screen sees it happen,
// on the views' changes and the server's clock, while the room is live. A screen that comes in after
// a reveal or on the table, and what came while the room opened again, show it with no news, as the
// production client's screen that comes in late. Its sounds, the strip's reactions and the MVP's
// moment follow it.
import type { Award, AwardId, AwardsGame } from '@partydita/protocol';
import { drumrollOf } from './drumroll';
import { enterOf, type Screen } from './screen';

/** The night's MVP's award, the ceremony's last. */
export const MVP: AwardId = 'mvp';

/** What the screen shows of the ceremony at one moment, to tell the next one's news by. */
export interface Seen {
	readonly game: AwardsGame;
	/**
	 * In an award, how far its drumroll went as the screen heard it: how many beats, and whether its
	 * winners showed. Null in the other phases.
	 */
	readonly roll: { readonly beats: number; readonly revealed: boolean } | null;
	/** The room was live. */
	readonly live: boolean;
}

/**
 * What `screen` shows with the server's clock at `now`, or null where there's nothing to tell news
 * by: no phase it can draw, or an award before the clock is known, whose drumroll it can't place.
 */
export function seenOf(
	{ game, live }: Pick<Screen, 'game' | 'live'>,
	now: number | null,
): Seen | null {
	if (game === null) return null;
	if (game.phase !== 'award') return { game, roll: null, live };
	if (now === null) return null;
	const { beats, revealed } = drumrollOf(game.view, now);
	// The first beat is the award showing, never news, even on a clock a little behind the server's.
	return { game, roll: { beats: Math.max(beats, 1), revealed }, live };
}

/** What's news on the screen at one moment. */
export interface News {
	/** The drumroll beat on, once or a few beats at once, before its reveal. */
	readonly beat: boolean;
	/** The award whose winners just showed, at its reveal. */
	readonly revealed: Award | null;
	/** The night's table just came, with its MVPs: the MVP's winners, none in a ceremony without it. */
	readonly table: { readonly mvps: readonly string[] } | null;
}

export const NO_NEWS: News = { beat: false, revealed: null, table: null };

/**
 * What the screen heard by `now`, after `before`: `now`, but where both show the same award, the
 * beats and the reveal it heard stay heard, so that a new estimate moving the clock back never beats
 * or reveals it again.
 */
function heardAfter(before: Seen | null, now: Seen | null): Seen | null {
	if (!before?.roll || !now?.roll || enterOf(before.game) !== enterOf(now.game)) return now;
	return {
		...now,
		roll: {
			beats: Math.max(before.roll.beats, now.roll.beats),
			revealed: before.roll.revealed || now.roll.revealed,
		},
	};
}

/**
 * The news `now` brings, coming after `before`, as the screen heard them. None after nothing, as a
 * first screen that may come after a reveal or on the table, and none unless the room was live then
 * and now. An award shows with no news, whatever of its drumroll went by: only its beats after it
 * and its reveal are.
 */
function newsBetween(before: Seen | null, now: Seen | null): News {
	if (!before?.live || !now?.live) return NO_NEWS;
	if (enterOf(before.game) !== enterOf(now.game)) {
		if (now.game.phase !== 'table') return NO_NEWS;
		const mvp = now.game.view.awards.find(({ id }) => id === MVP);
		return { ...NO_NEWS, table: { mvps: mvp?.winners ?? [] } };
	}
	if (now.game.phase !== 'award' || !before.roll || !now.roll) return NO_NEWS;
	if (now.roll.revealed) {
		return before.roll.revealed ? NO_NEWS : { ...NO_NEWS, revealed: now.game.view.award };
	}
	return now.roll.beats > before.roll.beats ? { ...NO_NEWS, beat: true } : NO_NEWS;
}

/**
 * Follows the screen for its news: give it what the screen shows each time it draws the ceremony or
 * reads the server's clock again, and it says what's news then, once.
 */
export function followNews(): (seen: Seen | null) => News {
	let before: Seen | null = null;
	return (seen) => {
		const heard = heardAfter(before, seen);
		const news = newsBetween(before, heard);
		before = heard;
		return news;
	};
}
