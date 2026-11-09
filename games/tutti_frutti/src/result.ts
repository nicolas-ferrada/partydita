// What the round's result counts on screen, as the production client does: where each one stood
// before the round, which the ranking slides from, what the round gave each, how many of those the
// result waits for are ready, the round's highlights by their category's name, and the player's own
// answers, each with what it scored. The server counts every point and moves on by itself; this
// only reads what it sent, and who's here.
import type { GameSeat } from '@partydita/game-kit';
import type {
	TuttiFruttiReviewCategory,
	TuttiFruttiRoundResult,
	TuttiFruttiView,
} from '@partydita/protocol';

/** A record's own value for `key`: never Object's, for an id such as `constructor`. */
const own = <Value>(record: Readonly<Record<string, Value>>, key: string): Value | undefined =>
	Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined;

/** Each of `ids`' total before the round: the server's total, less what the round gave them. */
export function totalsBefore(
	ids: readonly string[],
	view: Pick<TuttiFruttiView, 'scores'>,
	result: Pick<TuttiFruttiRoundResult, 'points'>,
): Readonly<Record<string, number>> {
	return Object.fromEntries(
		ids.map((id) => [id, (own(view.scores, id) ?? 0) - (own(result.points, id) ?? 0)]),
	);
}

/**
 * What the round gave `id`, none included, as the production client shows a "+0", or null for one
 * the result doesn't name, as one who sat down after it.
 */
export function gainedOf(
	result: Pick<TuttiFruttiRoundResult, 'points'>,
	id: string,
): number | null {
	return own(result.points, id) ?? null;
}

/** "Ready · 2/4": of those the result waits for, how many said they're ready. */
export interface ReadyCount {
	readonly ready: number;
	readonly total: number;
}

/**
 * The result, as each step of the review, waits for the people at the table who are here, never a
 * bot, and moves on once they're all ready. One who's away isn't waited for, unless they said they
 * were ready before they went, so that the count never reads "3/2".
 */
export function readyOf(
	view: Pick<TuttiFruttiView, 'players' | 'ready'>,
	seatOf: (id: string) => GameSeat | undefined,
): ReadyCount {
	const people = view.players.filter((id) => seatOf(id)?.bot === false);
	const ready = people.filter((id) => view.ready.includes(id));
	const here = people.filter((id) => seatOf(id)?.away === false || view.ready.includes(id));
	return { ready: ready.length, total: here.length };
}

/** An answer nobody else gave right in its category, as the round's result names it. */
export interface Highlight {
	readonly playerId: string;
	/** Its category's name, in the room's words. */
	readonly category: string;
	readonly text: string;
	/** What it scored, as the server counted it. */
	readonly points: number;
}

/** The round's highlights, each with its category's name; one the view doesn't name is left out. */
export function highlightsOf(
	view: {
		readonly categories: readonly Pick<TuttiFruttiView['categories'][number], 'id' | 'name'>[];
		readonly review: readonly Pick<TuttiFruttiReviewCategory, 'id' | 'name'>[];
	},
	result: Pick<TuttiFruttiRoundResult, 'highlights'>,
): readonly Highlight[] {
	return result.highlights.flatMap(({ playerId, categoryId, text, points }) => {
		const named = [...view.categories, ...view.review].find(({ id }) => id === categoryId);
		return named ? [{ playerId, category: named.name, text, points }] : [];
	});
}

/** The player's answer in one of the round's categories, as "Your round" lists it. */
export interface RoundAnswer {
	/** The category's id. */
	readonly id: string;
	/** The category's name, in the room's words. */
	readonly name: string;
	/** A category a player or the host wrote, rather than one of the deck's, which stands out. */
	readonly written: boolean;
	/** What the player wrote, as their group or their wrong letter says it, or null for none sent. */
	readonly text: string | null;
	/** A word not allowed: the server never sends its text. */
	readonly blocked: boolean;
	/** It scored nothing: rejected in the review, the wrong letter, or a word not allowed. */
	readonly struck: boolean;
	/** What it scored, before any STOP! penalty, as the server counted it. */
	readonly points: number;
}

/** The player's answers, one per category in the round's order, with what each scored. */
export function yourRoundOf(
	review: readonly TuttiFruttiReviewCategory[],
	result: Pick<TuttiFruttiRoundResult, 'byCategory'>,
	you: string,
): readonly RoundAnswer[] {
	const scored = own(result.byCategory, you) ?? {};
	return review.map((category) => {
		const group = category.groups.find(({ authors }) => authors.includes(you));
		const wrong = category.wrongLetter.find(({ playerId }) => playerId === you);
		const blocked = category.blocked.includes(you);
		return {
			id: category.id,
			name: category.name,
			written: category.id.startsWith('player_') || category.id.startsWith('custom_'),
			text: blocked ? null : (group?.text ?? wrong?.text ?? null),
			blocked,
			struck: blocked || wrong !== undefined || group?.valid === false,
			points: own(scored, category.id) ?? 0,
		};
	});
}
