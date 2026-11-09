// What Tutti Frutti asks of the strip over it. As someone calls STOP!, they stand out while the
// writing closes, throwing their arms up, and the rest of the table is surprised. In the review,
// each objector points at who wrote the answer they object to, and looks suspicious as they object
// anew; a new category lowers every arm. The table is glad for those who made the round's best and
// for the game's winners. Nothing it shows is secret: who wrote which category stays so until the
// end, and the strip never says it. The screen says all of it in 2D too.
import type { StripCues, StripReaction } from '@partydita/game-kit';
import type { TuttiFruttiGame, TuttiFruttiReviewCategory } from '@partydita/protocol';
import { bestAtTable } from './best';

/** What holds at the table until the game moves on. */
export interface TableCues {
	/** Who points at whom, by who points. */
	readonly pointing: Readonly<Record<string, string>>;
	/** Who stands out, or null. */
	readonly turn: string | null;
}

/** A reaction that a moment of the game brings. */
export interface Moment {
	readonly ids: readonly string[];
	readonly reaction: StripReaction;
}

/** The answer each objector aims at in the category under review, by its group's id, by objector. */
export type Aims = Readonly<Record<string, number>>;

const NOBODY: Readonly<Record<string, string>> = {};
const NONE: TableCues = { pointing: NOBODY, turn: null };

type Review = Extract<TuttiFruttiGame, { phase: 'review' }>;

/** The category under review in `game`, or undefined outside the review. */
const underReview = (game: TuttiFruttiGame | null): TuttiFruttiReviewCategory | undefined =>
	game?.phase === 'review' ? game.view.review[game.view.reviewIndex] : undefined;

/** Whether `before` showed the same category of the review as `now`. */
const sameStep = (before: TuttiFruttiGame | null, now: Review): boolean =>
	before?.phase === 'review' &&
	before.view.round === now.view.round &&
	before.view.reviewIndex === now.view.reviewIndex;

/** Those of `ids` at the table, in the room's order: never the audience's seat, where no one sits. */
const atTable = (game: TuttiFruttiGame, ids: readonly string[]): string[] =>
	game.view.players.filter((id) => ids.includes(id));

/** The groups `id` objects to in `category`, by their ids, in the category's order. */
const objectedBy = (category: TuttiFruttiReviewCategory | undefined, id: string): number[] =>
	category?.groups.filter(({ objectors }) => objectors.includes(id)).map((group) => group.id) ?? [];

/**
 * The answer each objector at the table aims at in `now`, coming after `before`, where they aimed at
 * `was`: the one this screen last saw them object to, while they still do, and otherwise the first
 * they object to. Each category starts again.
 */
export function aimsBetween(
	before: TuttiFruttiGame | null,
	now: TuttiFruttiGame | null,
	was: Aims,
): Aims {
	const category = underReview(now);
	if (now?.phase !== 'review' || category === undefined) return {};
	const seen = sameStep(before, now);
	const earlier = seen ? underReview(before) : undefined;
	const aims: Record<string, number> = {};
	for (const id of now.view.players) {
		const objected = objectedBy(category, id);
		const had = objectedBy(earlier, id);
		const fresh = seen ? objected.filter((group) => !had.includes(group)) : [];
		const kept = seen && was[id] !== undefined && objected.includes(was[id]) ? was[id] : undefined;
		const aim = fresh[fresh.length - 1] ?? kept ?? objected[0];
		if (aim !== undefined) aims[id] = aim;
	}
	return aims;
}

/** What holds at the table while the screen shows `game`, where the objectors aim at `aims`. */
export function tableCuesOf(game: TuttiFruttiGame | null, aims: Aims): TableCues {
	if (game?.phase === 'closing') return { pointing: NOBODY, turn: game.view.bastaBy };
	const category = underReview(game);
	if (!game || category === undefined) return NONE;
	const pointing: Record<string, string> = {};
	for (const [id, aim] of Object.entries(aims)) {
		const authors = category.groups.find((group) => group.id === aim)?.authors ?? [];
		// The first who wrote it, in the room's order, at the table.
		const author = game.view.players.find((other) => other !== id && authors.includes(other));
		if (author !== undefined) pointing[id] = author;
	}
	return { pointing, turn: null };
}

/** One reaction for `ids`, or none when there's nobody. */
const moment = (ids: readonly string[], reaction: StripReaction): Moment[] =>
	ids.length > 0 ? [{ ids, reaction }] : [];

/**
 * The reactions that `now` brings, coming after `before`. None after nothing: a first screen, or
 * one this app can't read, may come mid-phase, as on joining a game that runs, and its moment
 * has passed.
 */
export function momentsBetween(
	before: TuttiFruttiGame | null,
	now: TuttiFruttiGame | null,
): readonly Moment[] {
	if (!before || !now) return [];
	const entered = before.phase !== now.phase || before.view.round !== now.view.round;
	switch (now.phase) {
		case 'closing': {
			if (!entered) return [];
			const { bastaBy, players } = now.view;
			return [
				...moment(atTable(now, [bastaBy]), 'joy'),
				...moment(
					players.filter((id) => id !== bastaBy),
					'surprise',
				),
			];
		}
		case 'review': {
			// Each one who objects to an answer anew, and not one who takes an objection back.
			if (!sameStep(before, now)) return [];
			const category = underReview(now);
			const earlier = underReview(before);
			const anew = now.view.players.filter((id) =>
				objectedBy(category, id).some((group) => !objectedBy(earlier, id).includes(group)),
			);
			return moment(anew, 'suspicion');
		}
		case 'round_result':
			return entered ? moment(bestAtTable(now.view.players, now.view.result), 'joy') : [];
		case 'game_over':
			return entered ? moment(atTable(now, now.view.winners), 'joy') : [];
		default:
			return [];
	}
}

/**
 * Follows the game on screen on the strip: give it each `game` the screen draws, and the strip
 * shows what holds, and each moment once, as it comes.
 */
export function cueStrip(strip: StripCues): (game: TuttiFruttiGame | null) => void {
	let before: TuttiFruttiGame | null = null;
	let aims: Aims = {};
	return (game) => {
		aims = aimsBetween(before, game, aims);
		const { pointing, turn } = tableCuesOf(game, aims);
		strip.point(pointing);
		strip.turn(turn);
		for (const { ids, reaction } of momentsBetween(before, game)) strip.react(ids, reaction);
		before = game;
	};
}
