// Trivia's sounds, at the moments the production client plays them, each brought by the room's news:
// a question's reveal plays right or wrong as the player answered it, in the audience as they voted,
// never as the seat did, and the reveal where they gave no answer or watched it; and the game's end
// plays a win for its winners and the reveal for everyone else. A question coming or opening plays
// nothing. Only what changed since the screen before plays: a screen that comes mid-phase, as the
// first after joining a game that runs, plays nothing, nor does the same screen coming back as the
// room opens again. The player's answer taps as they pick it, and each of answering's last seconds
// ticks while the question still waits on them.
import {
	secondsLeft,
	soundsOf,
	ticker,
	type GameSound,
	type ServerClock,
	type SoundEffect,
	type Sounds,
} from '@partydita/game-kit';
import type { AskKind } from './asks';
import { countdownOf, enterOf } from './header';
import type { Screen } from './screen';
import { NO_VOTES, votedOn, type VotesState } from './vote';

/** Every effect Trivia plays, fetched as it mounts. */
export const QUIZ_SOUNDS = [
	'correct',
	'gameWin',
	'reveal',
	'tap',
	'tick',
	'wrong',
] as const satisfies readonly SoundEffect[];

/**
 * Whether the question on screen still waits on the player: they play it, and neither their pick,
 * which the question tells (`answering`) until they make it, nor the room counts their answer yet.
 */
export function waitsOnYou({ game, you, watching }: Screen, answering: boolean): boolean {
	return game?.phase === 'question' && !watching && answering && !game.view.answered.includes(you);
}

/**
 * The effects that `now` brings, coming after `before`, in the audience by the vote the screen
 * keeps as theirs (`votes`). None after nothing.
 */
export function soundsBetween(
	before: Screen | null,
	now: Screen,
	votes: VotesState = NO_VOTES,
): SoundEffect[] {
	const was = before?.game;
	const { game, you, watching, inAudience } = now;
	if (!was || !game || enterOf(was) === enterOf(game)) return [];
	switch (game.phase) {
		case 'question':
			return [];
		case 'reveal': {
			// The answer the room revealed for the player, or their own vote: one who watches has none.
			const choice = watching
				? null
				: inAudience
					? votedOn(votes, game.view.index)
					: (game.view.result.choices[you] ?? null);
			if (choice === null) return ['reveal'];
			return [choice === game.view.correct ? 'correct' : 'wrong'];
		}
		case 'game_over':
			return [game.view.winners.includes(you) ? 'gameWin' : 'reveal'];
	}
}

export interface QuizSounds extends Sounds {
	/**
	 * Give it each screen the game draws, with the vote kept as theirs in the audience: it plays what
	 * changed since the one before.
	 */
	hear(screen: Screen, votes?: VotesState): void;
	/**
	 * Give it the screen a few times a second, with whether the question still waits on the
	 * player's pick: each of answering's last seconds ticks once, on the header's timer.
	 */
	tick(screen: Screen, answering: boolean): void;
	/** The player asks the room for something, as they answer. */
	asked(kind: AskKind): void;
}

/** Trivia's sounds, through the page's `sound`, its countdown on the server's `clock`. */
export function quizSounds(sound: GameSound, clock: ServerClock): QuizSounds {
	const sounds = soundsOf(sound, QUIZ_SOUNDS);
	const tick = ticker(() => sounds.play('tick'));
	let before: Screen | null = null;
	return {
		play: sounds.play,
		hear(screen, votes = NO_VOTES) {
			for (const effect of soundsBetween(before, screen, votes)) sounds.play(effect);
			before = screen;
		},
		tick(screen, answering) {
			const now = clock.now();
			const timer = screen.game && countdownOf(screen.game, screen.deadline, now);
			tick(
				secondsLeft(timer?.deadline ?? null, now),
				waitsOnYou(screen, answering),
				timer?.urgentUnder,
			);
		},
		asked(kind) {
			if (kind === 'answer') sounds.play('tap');
		},
	};
}
