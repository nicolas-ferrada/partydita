// When Trivia asks for the screen's height (`claimHeight`), which on a phone shrinks the strip to
// its band, so that a question and its four options fit under it: from the first question to the
// game's end, through every question and its reveal, as one ask, so that the strip doesn't shrink
// and grow back every few seconds; it lets go at the podium.
import type { QuizGame } from '@partydita/protocol';

/** Whether the game on screen needs the height: through the questions and their reveals. */
export function needsHeight(game: QuizGame | null): boolean {
	return game?.phase === 'question' || game?.phase === 'reveal';
}

export interface HeightAsk {
	/** Give it each game the screen draws: it asks as the height is needed, and lets go as it isn't. */
	follow(game: QuizGame | null): void;
	/** Lets the ask go, as the screen goes. */
	letGo(): void;
}

/** The screen's ask for the height, made through `claim`, which returns how to let it go. */
export function askHeight(claim: () => () => void): HeightAsk {
	let held: (() => void) | undefined;
	const letGo = (): void => {
		held?.();
		held = undefined;
	};
	return {
		follow(game) {
			if (!needsHeight(game)) letGo();
			else held ??= claim();
		},
		letGo,
	};
}
