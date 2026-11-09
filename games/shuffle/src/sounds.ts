// The Zapping's sounds between rounds, at the moments the production client plays them, each brought
// by the room's news: the standings play a round's win for those first in the round just played, a
// shared first place included, and the podium the game's win for the match's winners; everyone else,
// one who watches included, hears the reveal. Only what changed since the screen before plays: a
// screen that comes mid-phase, as the first after joining a match that runs, plays nothing, nor does
// the same phase coming back as the room opens again. The spin plays its wheel's as it turns
// (`wheel.ts`). A round's own sounds are its game's.
import { soundsOf, type GameSound, type SoundEffect, type Sounds } from '@partydita/game-kit';
import { enterOf } from './banner';
import type { Screen } from './screen';
import { lastRoundOf, placeIn } from './standings';

/** Every effect the Zapping plays, fetched as it mounts. */
export const SHUFFLE_SOUNDS = [
	'gameWin',
	'pop',
	'reveal',
	'roundWin',
] as const satisfies readonly SoundEffect[];

/** The effects that `now` brings, coming after `before`. None after nothing. */
export function soundsBetween(before: Screen | null, now: Screen): SoundEffect[] {
	const was = before?.game;
	const { game, you } = now;
	if (!was || !game || enterOf(was) === enterOf(game)) return [];
	switch (game.phase) {
		case 'standings':
			return [placeIn(lastRoundOf(game.view), you) === 1 ? 'roundWin' : 'reveal'];
		case 'game_over':
			return [game.view.winners.includes(you) ? 'gameWin' : 'reveal'];
		default:
			return [];
	}
}

export interface ShuffleSounds extends Sounds {
	/** Give it each screen the game draws: it plays what changed since the one before. */
	hear(screen: Screen): void;
}

/** The Zapping's sounds, through the page's `sound`. */
export function shuffleSounds(sound: GameSound): ShuffleSounds {
	const sounds = soundsOf(sound, SHUFFLE_SOUNDS);
	let before: Screen | null = null;
	return {
		play: sounds.play,
		hear(screen) {
			for (const effect of soundsBetween(before, screen)) sounds.play(effect);
			before = screen;
		},
	};
}
