// Trivia's options as the room's lobby holds them, the pace they match, a change to them as an
// action, and the categories as the production client's chips pick them. What the host changes goes
// to the room built from the options the room holds, since one left out would take its default. A
// pace sets every option, so the options the room holds alone say which pace they match, or
// "Custom". No category listed means all of them, so every one shows on, turning the last one on
// sends none, and the last one on can't go.
import { matchingPace, sameOption, type LobbySnapshot, type Pace } from '@partydita/game-kit';
import {
	QUIZ_CATEGORIES,
	QUIZ_PRESET_MINUTES,
	QUIZ_PRESETS,
	readQuizOptions,
	selectQuiz,
	type Action,
	type GameId,
	type QuizCategoryId,
	type QuizOptions,
	type SelectGameErrorCode,
} from '@partydita/protocol';

/** The id the room names Trivia by. */
export const QUIZ: GameId = 'quiz';

/** About how long each pace plays, in minutes. */
export const PACE_MINUTES: Readonly<Record<Pace, number>> = QUIZ_PRESET_MINUTES;

/**
 * Trivia's options as the room holds them: none while it holds another game, or none at all, and
 * none when they're off the API's shape.
 */
export function quizOptionsOf(lobby: LobbySnapshot): QuizOptions | undefined {
	const { selected } = lobby;
	if (selected?.id !== QUIZ) return undefined;
	try {
		return readQuizOptions(selected.options);
	} catch {
		return undefined;
	}
}

/** Whether the room holds Trivia with every option `change` names as it names it. */
export function holdsQuiz(lobby: LobbySnapshot, change: Partial<QuizOptions>): boolean {
	const held = quizOptionsOf(lobby);
	return (
		held !== undefined &&
		Object.entries(change).every(([key, value]) =>
			sameOption(held[key as keyof QuizOptions], value),
		)
	);
}

/**
 * Picks Trivia with `change` over the options the room holds, or alone while it holds none. Null
 * when an option is out of the range the server takes.
 */
export function changeQuiz(
	lobby: LobbySnapshot,
	change: Partial<QuizOptions>,
): Action<SelectGameErrorCode> | null {
	return selectQuiz({ ...quizOptionsOf(lobby), ...change });
}

/** Picks Trivia at `pace`: every option, as the pace sets them all. */
export function setPace(lobby: LobbySnapshot, pace: Pace): Action<SelectGameErrorCode> | null {
	return changeQuiz(lobby, QUIZ_PRESETS[pace]);
}

/** The pace every option of which the room holds, or null for "Custom". */
export function paceOf(options: QuizOptions): Pace | null {
	return matchingPace(QUIZ_PRESETS, options);
}

/**
 * The categories on, of those the room holds, in the bank's order: every one where it holds none,
 * which means all of them. One this app doesn't know, as a newer server's, has no chip.
 */
export function chosenCategories(held: readonly string[]): readonly QuizCategoryId[] {
	return held.length === 0 ? QUIZ_CATEGORIES : QUIZ_CATEGORIES.filter((id) => held.includes(id));
}

/** Whether `id` is the last category on, which can't go. */
export function keepsCategory(held: readonly string[], id: QuizCategoryId): boolean {
	const chosen = chosenCategories(held);
	return chosen.length === 1 && chosen[0] === id;
}

/**
 * The categories to send with `id` on, or off, over those the room holds, in the bank's order, and
 * none where every one is on, so that a pace still matches. A press says which, rather than flip it,
 * so that it lands right on whatever the room holds by its turn. The last one on stays.
 */
export function withCategory(
	held: readonly string[],
	id: QuizCategoryId,
	on: boolean,
): readonly QuizCategoryId[] {
	const chosen = chosenCategories(held);
	const next = QUIZ_CATEGORIES.filter((each) => (each === id ? on : chosen.includes(each)));
	const kept = next.length === 0 ? chosen : next;
	return kept.length === QUIZ_CATEGORIES.length ? [] : kept;
}
