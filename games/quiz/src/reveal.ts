// What a question's reveal shows, read from its view as the production client reads it: each option
// at its place in the player's own order, as the right answer, the player's wrong one or aside, with
// who at the table picked it; and how the player did, with the points the server gave them. In the
// audience, the player's answer is their own vote, as their screen kept it, never the seat's, and
// it shows no points, since the seat's aren't theirs. The server decides every answer and every
// point: this only reads what it sent.
import type { TileLook } from '@partydita/game-kit';
import type { QuizPhaseViews } from '@partydita/protocol';
import { optionOrder } from './order';

type RevealView = Pick<QuizPhaseViews['reveal'], 'index' | 'players' | 'question' | 'correct'> & {
	readonly result: Pick<QuizPhaseViews['reveal']['result'], 'choices'>;
};

/** Someone in the audience, by the vote their screen kept on the question revealed, or null. */
export interface Member {
	readonly voted: number | null;
}

/** One option at the reveal. */
export interface RevealedOption {
	/** Its place on screen, from 0, which gives it its letter and its color. */
	readonly place: number;
	/** Its index in the server's order. */
	readonly option: number;
	readonly look: Extract<TileLook, 'right' | 'wrong' | 'neutral'>;
	/** Who picked it, of those at the table, in the room's order. */
	readonly pickers: readonly string[];
}

/**
 * The player's answer to the question revealed, as the server holds it, or, for a `member` of the
 * audience, their own vote; null for none.
 */
function answerOf(view: Pick<RevealView, 'result'>, you: string, member?: Member): number | null {
	return member ? member.voted : (view.result.choices[you] ?? null);
}

/**
 * The question's options in the player's own order, each as it stands and with who picked it: the
 * player's wrong one by their own answer, a `member`'s own vote in the audience.
 */
export function revealedOptions(
	view: RevealView,
	you: string,
	member?: Member,
): readonly RevealedOption[] {
	const mine = answerOf(view, you, member);
	const { choices } = view.result;
	return optionOrder(you, view.index, view.question.options.length).map((option, place) => ({
		place,
		option,
		look: option === view.correct ? 'right' : option === mine ? 'wrong' : 'neutral',
		pickers: view.players.filter((id) => choices[id] === option),
	}));
}

/**
 * How the player did: right, with the points the server gave them, or none in the audience; wrong;
 * or no answer.
 */
export type Outcome =
	| { readonly kind: 'right'; readonly points: number | null }
	| { readonly kind: 'wrong' }
	| { readonly kind: 'none' };

/** How the player did on the question revealed, or a `member` of the audience by their own vote. */
export function outcomeOf(
	view: Pick<RevealView, 'correct'> & {
		readonly result: Pick<QuizPhaseViews['reveal']['result'], 'choices' | 'points'>;
	},
	you: string,
	member?: Member,
): Outcome {
	const mine = answerOf(view, you, member);
	if (mine === null) return { kind: 'none' };
	if (mine !== view.correct) return { kind: 'wrong' };
	return { kind: 'right', points: member ? null : (view.result.points[you] ?? 0) };
}
