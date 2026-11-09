// What the room's news brings from one screen of the game to the next, which its sounds, the
// strip's cues and the word's moment follow: a phase that came, as a word's result or the next
// word's turns, and a move that landed on the word. Nothing here decides: it only tells what the
// server's views say changed.
import type { HiddenWordGame, HiddenWordLast } from '@partydita/protocol';

/** Whether `now`'s phase came since `before`: another phase, or the same one of another word. */
export function entered(before: HiddenWordGame, now: HiddenWordGame): boolean {
	return before.phase !== now.phase || before.view.round !== now.view.round;
}

/**
 * The move that landed on the word between `before` and `now`, two screens of its turns, or null:
 * the latest, where several did while the screen was away. A move is told by what it adds, a letter
 * asked, a mistake, or a word risked, rather than by a new turn, since a turn that passes with no
 * move, as one who left is skipped, keeps the move before it, which has played already.
 */
export function moveBetween(before: HiddenWordGame, now: HiddenWordGame): HiddenWordLast | null {
	if (before.phase !== 'turn' || now.phase !== 'turn' || entered(before, now)) return null;
	const was = before.view;
	const { view } = now;
	const moved =
		view.guessed.length > was.guessed.length ||
		view.misses > was.misses ||
		view.wrongWords.length > was.wrongWords.length;
	return moved ? view.last : null;
}

/** Whether a move is a mistake: every one but a letter that's there and the right word. */
export function isMistake(move: HiddenWordLast): boolean {
	switch (move.kind) {
		case 'letter':
			return move.hits === 0;
		case 'guess':
			return !move.right;
		case 'timeout':
			return true;
	}
}
