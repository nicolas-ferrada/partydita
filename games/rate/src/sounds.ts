// Rate's sounds, at the moments the production client plays them, each brought by the room's news:
// each round's writing opens with the reveal, and each but flips in as it comes up to be guessed; as
// its number shows, right plays for a hit, an exact guess or the author the table read, and the
// vote's sound for everyone else, one who watches included; a round's result plays its win for
// those who made its best, and the game's end its own for its winners, and everyone else hears the
// reveal. Only what changed since the screen before plays: a screen that comes mid-phase, as the
// first after joining a game that runs, plays nothing, nor does the same phase coming back as the
// room opens again. Send and each guess tap as they're pressed, and each of a phase's last seconds
// ticks while it waits on the player: the writing's, sooner, until their but is in.
import {
	secondsLeft,
	soundsOf,
	ticker,
	type GameSound,
	type ServerClock,
	type SoundEffect,
	type Sounds,
} from '@partydita/game-kit';
import { madeBest } from './best';
import { headerOf } from './header';
import { hitFor } from './hit';
import { entered } from './news';
import { ratingPartOf } from './rating';
import { revealedOf } from './reveal';
import type { Screen } from './screen';
import { writesOf } from './writing';

/** Every effect Rate plays, fetched as it mounts. */
export const RATE_SOUNDS = [
	'correct',
	'flip',
	'gameWin',
	'reveal',
	'roundWin',
	'tap',
	'tick',
	'vote',
] as const satisfies readonly SoundEffect[];

/** The effects that `now` brings, coming after `before`. None after nothing. */
export function soundsBetween(before: Screen | null, now: Screen): SoundEffect[] {
	const was = before?.game;
	const { game, you } = now;
	if (!was || !game || !entered(was, game)) return [];
	switch (game.phase) {
		case 'writing':
			return ['reveal'];
		case 'rating':
			return ['flip'];
		case 'reveal': {
			const but = revealedOf(game.view);
			return [but !== null && hitFor(but, you) ? 'correct' : 'vote'];
		}
		case 'round_result':
			return [madeBest(game.view.result, you) ? 'roundWin' : 'reveal'];
		case 'game_over':
			return [game.view.winners.includes(you) ? 'gameWin' : 'reveal'];
	}
}

/**
 * Whether the phase on screen still waits on the player: their but, while they write; their guess,
 * while they may guess the but on screen; and their Ready, at the round's result. One who watches is
 * waited on for nothing, and neither is someone in the audience, whose seat plays with their vote or
 * without it.
 */
export function waitsOnYou(screen: Screen): boolean {
	const { game, you, watching, inAudience } = screen;
	if (!game || watching || inAudience) return false;
	switch (game.phase) {
		case 'writing':
			return writesOf(screen) === true && !game.view.ready.includes(you);
		case 'rating':
			return ratingPartOf(screen) === 'guess' && !game.view.raters.includes(you);
		case 'round_result':
			return !game.view.ready.includes(you);
		default:
			return false;
	}
}

export interface RateSounds extends Sounds {
	/** Give it each screen the game draws: it plays what changed since the one before. */
	hear(screen: Screen): void;
	/** Give it the screen a few times a second: each of the phase's last seconds ticks once. */
	tick(screen: Screen): void;
}

/** Rate's sounds, through the page's `sound`, its countdown on the server's `clock`. */
export function rateSounds(sound: GameSound, clock: ServerClock): RateSounds {
	const sounds = soundsOf(sound, RATE_SOUNDS);
	const tick = ticker(() => sounds.play('tick'));
	let before: Screen | null = null;
	return {
		play: sounds.play,
		hear(screen) {
			for (const effect of soundsBetween(before, screen)) sounds.play(effect);
			before = screen;
		},
		tick(screen) {
			// On the header's timer: the writing's ends as its time runs out, and turns urgent sooner.
			const timer = screen.game && headerOf(screen.game, screen.deadline);
			tick(
				secondsLeft(timer?.deadline ?? null, clock.now()),
				waitsOnYou(screen),
				timer?.urgentUnder,
			);
		},
	};
}
