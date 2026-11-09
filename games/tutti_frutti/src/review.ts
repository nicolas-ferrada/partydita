// The review, as the production client reads it: the category under review and its place among
// those that get a step, who's ready out of the people who play, who objects to a group and who may,
// and the player's objections as they tap them, shown at once and giving way to the view once the
// room has answered. What a group is worth, the objections that count and how many void it are the
// server's: they're read as they come, never counted here.
import type { GameSeat } from '@partydita/game-kit';
import {
	normalizeTuttiFruttiText,
	type TuttiFruttiGroup,
	type TuttiFruttiReviewCategory,
	type TuttiFruttiView,
} from '@partydita/protocol';

/** The category under review, and its place among the categories that get a step. */
export interface ReviewStep {
	readonly category: TuttiFruttiReviewCategory;
	/** From 1. */
	readonly position: number;
	readonly count: number;
}

export function stepOf(view: {
	readonly review: readonly TuttiFruttiReviewCategory[];
	readonly reviewIndex: number;
}): ReviewStep | null {
	const category = view.review[view.reviewIndex];
	if (category === undefined) return null;
	const votable = view.review.filter(({ votable }) => votable);
	return { category, position: votable.indexOf(category) + 1, count: votable.length };
}

/**
 * "Ready · x/y": the people who are done with the category, out of the seated people who are in and
 * any done who stepped away. Bots never vote, and the review never waits for them.
 */
export function readyOf(
	view: Pick<TuttiFruttiView, 'players' | 'ready'>,
	seatOf: (id: string) => GameSeat | undefined,
): { readonly ready: number; readonly total: number } {
	const person = (id: string): boolean => seatOf(id)?.bot !== true;
	const ready = view.ready.filter(person);
	return {
		ready: ready.length,
		total: view.players.filter(
			(id) => person(id) && (seatOf(id)?.away !== true || ready.includes(id)),
		).length,
	};
}

/** Where a group stands now, as the server counts it. */
export interface Standing {
	/** What each author scores if it stands, or null where the view doesn't say. */
	readonly worth: number | null;
	readonly voided: boolean;
	/**
	 * The objections that count, out of how many void it, once anyone objects; null where nobody
	 * who may object is here, so nothing voids it.
	 */
	readonly tally: { readonly against: number; readonly need: number } | null;
}

export function standingOf(group: TuttiFruttiGroup): Standing {
	const { against, need } = group;
	return {
		worth: group.worth ?? null,
		voided: group.voided === true,
		tally:
			group.objectors.length > 0 && against !== undefined && need !== undefined && need !== null
				? { against, need }
				: null,
	};
}

/** Who objects to a group, in the room's order, then anyone no longer seated. */
export function objectorsOf(
	group: Pick<TuttiFruttiGroup, 'objectors'>,
	players: readonly string[],
): readonly string[] {
	return [
		...players.filter((id) => group.objectors.includes(id)),
		...group.objectors.filter((id) => !players.includes(id)),
	];
}

/** Whether the player may object to a group: one who plays, to an answer that isn't theirs. */
export function canObject(
	group: Pick<TuttiFruttiGroup, 'authors'>,
	you: string,
	watching: boolean,
): boolean {
	return !watching && !group.authors.includes(you);
}

/**
 * The article an answer starts with the letter through: the view's article leading it, as the server
 * compares answers, or its first word.
 */
export function articleOf(text: string, articles: readonly string[]): string {
	const full = normalizeTuttiFruttiText(text);
	return articles.find((word) => full.startsWith(`${word} `)) ?? full.split(' ')[0] ?? '';
}

/**
 * The player's taps on the groups of a category, `on` its round and its place in the review, each
 * group's last: what the screen shows while any objection is on its way.
 */
export interface Marks {
	readonly on: string;
	readonly groups: ReadonlyMap<number, boolean>;
}

/** Where a category of the review is: its round and its place, which a tap is kept for. */
export function reviewAt(view: Pick<TuttiFruttiView, 'round' | 'reviewIndex'>): string {
	return `${view.round}:${view.reviewIndex}`;
}

/**
 * The marks after the player taps `group` of the category `on`, to object or not. Once nothing is on
 * its way, the earlier taps are over and the marks start again.
 */
export function marked(
	marks: Marks | null,
	on: string,
	group: number,
	objecting: boolean,
	waiting: boolean,
): Marks {
	const kept = waiting && marks?.on === on ? marks.groups : new Map<number, boolean>();
	return { on, groups: new Map(kept).set(group, objecting) };
}

/**
 * Whether the screen shows the player objecting to `group` of the category `on`: their last tap at
 * once, while an objection is on its way, and otherwise the view's truth. So one the room refused or
 * didn't answer goes back, and one it took shows as the view brought it.
 */
export function objectingOf(
	group: Pick<TuttiFruttiGroup, 'id' | 'objectors'>,
	you: string,
	marks: Marks | null,
	on: string,
	waiting: boolean,
): boolean {
	const mark = waiting && marks?.on === on ? marks.groups.get(group.id) : undefined;
	return mark ?? group.objectors.includes(you);
}
