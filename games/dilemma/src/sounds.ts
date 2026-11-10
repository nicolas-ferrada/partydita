// Dilemma's sounds, at the moments the production client plays them, each brought by the room's
// news: nothing as a dilemma opens, the reveal's beat being the sound; at the reveal, right for those
// on the side the view says more picked, wrong for one alone on theirs against two or more, and the
// reveal for everyone else, one who watches included, someone in the audience by their own vote,
// never the seat's; and the game's end plays a win for its
// winners and the reveal for everyone else. Only what changed since the screen before plays: a
// screen that comes mid-phase, as the first after joining a game that runs, plays nothing, nor does
// the same phase coming back as the room opens again. The player's pick taps as they make it or
// change it, and each of the pick's last seconds ticks while it waits on them.
import {
	secondsLeft,
	soundsOf,
	ticker,
	type GameSound,
	type ServerClock,
	type SoundEffect,
	type Sounds,
} from '@partydita/game-kit';
import type { DilemmaSide } from '@partydita/protocol';
import type { AskKind } from './asks';
import { headerOf } from './header';
import { entered, fareOf, fareOfVote } from './news';
import type { Screen } from './screen';
import { NO_VOTES, votedOn, type VotesState } from './vote';

/** Every effect Dilemma plays, fetched as it mounts. */
export const DILEMMA_SOUNDS = [
	'correct',
	'gameWin',
	'reveal',
	'tap',
	'tick',
	'wrong',
] as const satisfies readonly SoundEffect[];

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
	if (!was || !game || !entered(was, game)) return [];
	switch (game.phase) {
		case 'choose':
			return [];
		case 'reveal': {
			const { result, index } = game.view;
			const fare = watching
				? 'neither'
				: inAudience
					? fareOfVote(result, votedOn(votes, index))
					: fareOf(result, you);
			return [fare === 'bigger' ? 'correct' : fare === 'alone' ? 'wrong' : 'reveal'];
		}
		case 'game_over':
			return [game.view.winners.includes(you) ? 'gameWin' : 'reveal'];
	}
}

/**
 * Whether the pick still waits on the player: it shows, they play this dilemma rather than watch
 * it, and they haven't picked, neither as the screen shows (`shown`), nor as the server holds it,
 * nor as the view counts it.
 */
export function waitsOnYou(
	{ game, you, watching, pick }: Screen,
	shown: DilemmaSide | null,
): boolean {
	return (
		game?.phase === 'choose' &&
		!watching &&
		shown === null &&
		pick === null &&
		!game.view.picked.includes(you)
	);
}

export interface DilemmaSounds extends Sounds {
	/**
	 * Give it each screen the game draws, with the vote kept as theirs in the audience: it plays what
	 * changed since the one before.
	 */
	hear(screen: Screen, votes?: VotesState): void;
	/**
	 * Give it the screen a few times a second, with the side it shows as the player's: each of the
	 * pick's last seconds ticks once, on the header's timer.
	 */
	tick(screen: Screen, shown: DilemmaSide | null): void;
	/** The player asks the room for something, as they pick a side. */
	asked(kind: AskKind): void;
}

/** Dilemma's sounds, through the page's `sound`, its countdown on the server's `clock`. */
export function dilemmaSounds(sound: GameSound, clock: ServerClock): DilemmaSounds {
	const sounds = soundsOf(sound, DILEMMA_SOUNDS);
	const tick = ticker(() => sounds.play('tick'));
	let before: Screen | null = null;
	return {
		play: sounds.play,
		hear(screen, votes = NO_VOTES) {
			for (const effect of soundsBetween(before, screen, votes)) sounds.play(effect);
			before = screen;
		},
		tick(screen, shown) {
			const timer = screen.game && headerOf(screen.game, screen.deadline);
			tick(
				secondsLeft(timer?.deadline ?? null, clock.now()),
				waitsOnYou(screen, shown),
				timer?.urgentUnder,
			);
		},
		asked(kind) {
			if (kind === 'pick') sounds.play('tap');
		},
	};
}
