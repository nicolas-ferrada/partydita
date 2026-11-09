// What a question's reveal shows, read from its view as the production client reads it: each option
// at its place in the player's own order, as the right answer, the player's wrong one or aside, with
// who at the table picked it; how the player did, with the points the server gave them; and where
// everyone stood before the question, which the ranking slides from. The server decides every
// answer and every point: this only reads what it sent.
import type { TileLook } from '@partydita/game-kit';
import type { QuizPhaseViews } from '@partydita/protocol';
import { displayOrder } from './order';

type RevealView = Pick<QuizPhaseViews['reveal'], 'index' | 'players' | 'question' | 'correct'> & {
	readonly result: Pick<QuizPhaseViews['reveal']['result'], 'choices'>;
};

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

/** The player's answer to the question revealed, as the server holds it, or null for none. */
function answerOf(view: Pick<RevealView, 'result'>, you: string): number | null {
	return view.result.choices[you] ?? null;
}

/** The question's options in the player's own order, each as it stands and with who picked it. */
export function revealedOptions(view: RevealView, you: string): readonly RevealedOption[] {
	const mine = answerOf(view, you);
	const { choices } = view.result;
	return displayOrder(you, view.index, view.question.options.length).map((option, place) => ({
		place,
		option,
		look: option === view.correct ? 'right' : option === mine ? 'wrong' : 'neutral',
		pickers: view.players.filter((id) => choices[id] === option),
	}));
}

/** How the player did: right, with the points the server gave them; wrong; or no answer. */
export type Outcome =
	| { readonly kind: 'right'; readonly points: number }
	| { readonly kind: 'wrong' }
	| { readonly kind: 'none' };

/** How the player did on the question revealed. */
export function outcomeOf(
	view: Pick<RevealView, 'correct'> & {
		readonly result: Pick<QuizPhaseViews['reveal']['result'], 'choices' | 'points'>;
	},
	you: string,
): Outcome {
	const mine = answerOf(view, you);
	if (mine === null) return { kind: 'none' };
	return mine === view.correct
		? { kind: 'right', points: view.result.points[you] ?? 0 }
		: { kind: 'wrong' };
}

/** Each player's total before the question: the server's total, less what the question gave them. */
export function totalsBefore(
	view: Pick<QuizPhaseViews['reveal'], 'players' | 'scores'> & {
		readonly result: Pick<QuizPhaseViews['reveal']['result'], 'points'>;
	},
): Readonly<Record<string, number>> {
	return Object.fromEntries(
		view.players.map((id) => [id, (view.scores[id] ?? 0) - (view.result.points[id] ?? 0)]),
	);
}
