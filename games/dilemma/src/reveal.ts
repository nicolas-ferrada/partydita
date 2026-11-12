// What a dilemma's reveal shows, as the production client's: each option's share of the picks and how
// many picked it, the faces of who at the table did, the side more picked, which pops, and the one
// fewer did, washed out, the player's own pick, and their line, then whether the game's results come
// next. In the audience, the player's pick is their own vote, as their screen kept it, never the
// seat's, and their line shows no points, since the seat's aren't theirs and the room says a
// member's own elsewhere. Every number is the view's: the server works out the shares, the bigger
// side and what each scored, and the screen never makes them from the counts.
import type { GameTranslate } from '@partydita/game-kit';
import type { DilemmaPair, DilemmaPhaseViews, DilemmaSide } from '@partydita/protocol';
import type { en } from './texts/en';

/** The faces a side shows of who picked it, before how many more: the production client's. */
export const SHOWN_FACES = 8;

/** One option, as its reveal shows it. */
export interface RevealedSide {
	/** Its share of the picks, in whole percent. */
	readonly share: number;
	/** How many picked it, the audience's seat as one. */
	readonly count: number;
	/** Who at the table picked it, in the view's order, as many as show. */
	readonly faces: readonly string[];
	/** How many more at the table picked it than its faces show. */
	readonly more: number;
	/** The player picked it. */
	readonly mine: boolean;
	/** More picked it than the other: it pops. */
	readonly bigger: boolean;
	/** Fewer picked it than the other: it's washed out. */
	readonly smaller: boolean;
}

/**
 * The player's own line: they picked none, or alone, or with all who picked, or with some, and
 * then the points they scored; in the audience, with all, or with `count` at the table, with no
 * points.
 */
export type RevealLine =
	| { readonly said: 'none' }
	| { readonly said: 'alone' }
	| { readonly said: 'unanimous' | 'likeYou'; readonly points: number }
	| { readonly said: 'unanimousVote' }
	| { readonly said: 'likeYouVote'; readonly count: number };

/** Someone in the audience, by the vote their screen kept on the dilemma revealed, or null. */
export interface Member {
	readonly voted: DilemmaSide | null;
}

export interface Revealed {
	readonly sides: DilemmaPair<RevealedSide>;
	/** The player's line, or null for one who watches, who has none. */
	readonly line: RevealLine | null;
	/** The player scored with this dilemma: their line is on a chip in success, and beats. */
	readonly gained: boolean;
	/** It's the game's last dilemma: its results come next, rather than another. */
	readonly last: boolean;
}

/**
 * The reveal of `view`'s dilemma on the screen of `you`, who may be watching it, or a `member` of
 * the audience, by their own vote.
 */
export function revealOf(
	view: DilemmaPhaseViews['reveal'],
	you: string,
	watching: boolean,
	member?: Member,
): Revealed {
	const { result } = view;
	const pick = watching ? null : member ? member.voted : (result.picks[you] ?? null);
	const side = (place: DilemmaSide): RevealedSide => {
		const pickers = view.players.filter((id) => result.picks[id] === place);
		return {
			share: result.shares[place],
			count: result.counts[place],
			faces: pickers.slice(0, SHOWN_FACES),
			more: Math.max(0, pickers.length - SHOWN_FACES),
			mine: pick === place,
			bigger: result.majority === place,
			smaller: result.majority !== null && result.majority !== place,
		};
	};
	const line = watching ? null : member ? lineOfVote(view, pick) : lineOf(view, you, pick);
	return {
		sides: [side(0), side(1)],
		line,
		gained: line !== null && 'points' in line,
		last: view.index + 1 >= view.total,
	};
}

/**
 * The line of one who plays, by the points the view gives them: by the API's scoring, those are
 * how many others picked the same, so none scored is alone, and a side nobody else picked makes it
 * unanimous.
 */
function lineOf(
	{ result }: DilemmaPhaseViews['reveal'],
	you: string,
	pick: DilemmaSide | null,
): RevealLine {
	if (pick === null) return { said: 'none' };
	const points = result.points[you] ?? 0;
	if (points <= 0) return { said: 'alone' };
	const other = pick === 0 ? 1 : 0;
	return { said: result.counts[other] === 0 ? 'unanimous' : 'likeYou', points };
}

/**
 * The line of someone in the audience, by their own vote, which isn't among the view's picks: those
 * at the table who picked the same, the seat included, are all others, and the points the seat
 * scored aren't theirs, so it shows none.
 */
function lineOfVote({ result }: DilemmaPhaseViews['reveal'], vote: DilemmaSide | null): RevealLine {
	if (vote === null) return { said: 'none' };
	const count = result.counts[vote];
	if (count <= 0) return { said: 'alone' };
	const other = vote === 0 ? 1 : 0;
	return result.counts[other] === 0 ? { said: 'unanimousVote' } : { said: 'likeYouVote', count };
}

/** The player's line, in the game's words. */
export function sayLine(t: GameTranslate<typeof en>, line: RevealLine): string {
	switch (line.said) {
		case 'none':
			return t('reveal.none');
		case 'alone':
			return t('reveal.alone');
		case 'unanimous':
			return t('reveal.unanimous', { points: line.points });
		case 'likeYou':
			return line.points === 1
				? t('reveal.likeYouOne', { points: line.points })
				: t('reveal.likeYou', { count: line.points, points: line.points });
		case 'unanimousVote':
			return t('reveal.unanimousVote');
		case 'likeYouVote':
			return line.count === 1
				? t('reveal.likeYouVoteOne')
				: t('reveal.likeYouVote', { count: line.count });
	}
}

/** How many picked an option, in the game's words: nobody and one said apart. */
export function votesOf(t: GameTranslate<typeof en>, count: number): string {
	if (count === 0) return t('reveal.nobody');
	return count === 1 ? t('reveal.pickedOne') : t('reveal.picked', { count });
}
