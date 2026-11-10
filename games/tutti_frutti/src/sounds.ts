// Tutti Frutti's sounds, at the moments the production client plays them, each brought by the
// room's news: the players' categories, the draw and each round's writing open with the reveal;
// STOP! sounds for everyone as someone calls it; the review opens with the reveal where the time ran
// out, and with nothing after STOP!, which just sounded, and each of its categories flips in; and a
// round's and the game's end play a win for the round's best and the game's winners, and the reveal
// for everyone else. Only what changed since the screen before plays: a screen that comes mid-phase,
// as the first after joining a game that runs, plays nothing, nor does the same phase coming back as
// the room opens again. The draw ticks at each step and pops softly as it lands, the player's own
// category taps as they send it, and each of a phase's last seconds ticks while it waits on the
// player: the writing's last ones, sooner, while their sheet isn't full.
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
import { madeBest } from './best';
import { headerOf } from './header';
import type { Screen } from './screen';

/** Every effect Tutti Frutti plays, fetched as it mounts. */
export const TUTTI_FRUTTI_SOUNDS = [
	'basta',
	'flip',
	'gameWin',
	'pop',
	'reveal',
	'roundWin',
	'tap',
	'tick',
] as const satisfies readonly SoundEffect[];

/** The effects that `now` brings, coming after `before`. None after nothing. */
export function soundsBetween(before: Screen | null, now: Screen): SoundEffect[] {
	const was = before?.game;
	const { game, you } = now;
	if (!was || !game) return [];
	if (was.phase === game.phase) {
		const turned =
			game.phase === 'review' &&
			(game.view.reviewIndex !== was.view.reviewIndex || game.view.round !== was.view.round);
		return turned ? ['flip'] : [];
	}
	switch (game.phase) {
		case 'closing':
			return ['basta'];
		case 'review':
			return was.phase === 'writing' ? ['reveal'] : [];
		case 'round_result':
			return [madeBest(game.view.result, you) ? 'roundWin' : 'reveal'];
		case 'game_over':
			return [game.view.winners.includes(you) ? 'gameWin' : 'reveal'];
		default:
			return ['reveal'];
	}
}

/**
 * Whether the phase on screen still waits on the player: their category, their review of the
 * category or their result until they say they're ready, or, while they write, their sheet, which
 * the writing tells (`sheet`) until it's full or locked. One who watches is waited on for nothing,
 * and someone in the audience only for their sheet: it never says it's ready.
 */
export function waitsOnYou({ game, you, watching, inAudience }: Screen, sheet: boolean): boolean {
	if (!game || watching) return false;
	switch (game.phase) {
		case 'category_write':
		case 'review':
		case 'round_result':
			return !inAudience && !game.view.ready.includes(you);
		case 'writing':
			return sheet;
		default:
			return false;
	}
}

export interface TuttiFruttiSounds extends Sounds {
	/** Give it each screen the game draws: it plays what changed since the one before. */
	hear(screen: Screen): void;
	/**
	 * Give it the screen a few times a second, with whether the player's sheet still waits on them:
	 * each of the phase's last seconds ticks once, on the header's timer.
	 */
	tick(screen: Screen, sheet: boolean): void;
	/** A step of the draw's spin, `landed` on its last. */
	step(landed: boolean): void;
	/** The player asks the room for something, as they send their category. */
	asked(kind: AskKind): void;
}

/** Tutti Frutti's sounds, through the page's `sound`, its countdown on the server's `clock`. */
export function tuttiFruttiSounds(sound: GameSound, clock: ServerClock): TuttiFruttiSounds {
	const sounds = soundsOf(sound, TUTTI_FRUTTI_SOUNDS);
	const tick = ticker(() => sounds.play('tick'));
	let before: Screen | null = null;
	return {
		play: sounds.play,
		hear(screen) {
			for (const effect of soundsBetween(before, screen)) sounds.play(effect);
			before = screen;
		},
		tick(screen, sheet) {
			const timer = screen.game && headerOf(screen.game, screen.deadline);
			tick(
				secondsLeft(timer?.deadline ?? null, clock.now()),
				waitsOnYou(screen, sheet),
				timer?.urgentUnder,
			);
		},
		step: (landed) => sounds.play(landed ? 'pop' : 'tick'),
		asked(kind) {
			if (kind === 'category') sounds.play('tap');
		},
	};
}
