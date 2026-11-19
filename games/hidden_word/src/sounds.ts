// Hidden Word's sounds, at the moments the production client plays them, each brought by the room's
// news: a move that lands plays right for a letter that's there and wrong for any mistake, for
// everyone, unless the turn it passes to is the player's, which plays its own sound over it; a new
// word opens with the reveal; a word's result plays a loss for everyone where the balloon popped,
// and otherwise a win for whoever got the word and the reveal for the rest; and the game's end plays
// a win for its winners and the reveal for everyone else. Only what changed since the screen before
// plays: a screen that comes mid-phase, as the first after joining a game that runs, plays nothing,
// nor does the same screen coming back as the room opens again. The turn's own sound plays too as
// the call that the turn is the player's comes where the news alone doesn't tell it, on the game's
// first turn, as the room says the game started here. What the player presses taps as they press
// it, and each of their turn's last seconds ticks.
import {
	secondsLeft,
	soundsOf,
	ticker,
	type GameSound,
	type ServerClock,
	type SoundEffect,
	type Sounds,
} from '@partydita/game-kit';
import { entered, isMistake, moveBetween } from './news';
import type { Screen } from './screen';
import type { Called } from './turnCall';

/** Every effect Hidden Word plays, fetched as it mounts. */
export const HIDDEN_WORD_SOUNDS = [
	'correct',
	'gameWin',
	'lose',
	'reveal',
	'roundWin',
	'tap',
	'tick',
	'wrong',
	'yourTurn',
] as const satisfies readonly SoundEffect[];

/** Whether the turn on screen is the player's own, who plays this word rather than watch it. */
export function waitsOnYou({ game, you, watching }: Screen): boolean {
	return game?.phase === 'turn' && game.view.turnOf === you && !watching;
}

/** The effects that `now` brings, coming after `before`. None after nothing. */
export function soundsBetween(before: Screen | null, now: Screen): SoundEffect[] {
	const was = before?.game;
	const { game, you } = now;
	if (!was || !game) return [];
	const came = entered(was, game);
	switch (game.phase) {
		case 'word_result': {
			if (!came) return [];
			const { outcome, by } = game.view.result;
			if (outcome === 'popped') return ['lose'];
			return [by === you ? 'roundWin' : 'reveal'];
		}
		case 'game_over':
			return came ? [game.view.winners.includes(you) ? 'gameWin' : 'reveal'] : [];
		case 'turn': {
			const newTurn = came || was.view.turn !== game.view.turn;
			if (newTurn && waitsOnYou(now)) return ['yourTurn'];
			if (came) return ['reveal'];
			const move = moveBetween(was, game);
			if (move === null) return [];
			return [isMistake(move) ? 'wrong' : 'correct'];
		}
	}
}

export interface HiddenWordSounds extends Sounds {
	/**
	 * Give it each screen the game draws, with the call on its turn, if any: it plays what changed
	 * since the one before, and the turn's sound once for each call.
	 */
	hear(screen: Screen, called?: Called | null): void;
	/** Give it the screen a few times a second: each of the turn's last seconds ticks once. */
	tick(screen: Screen): void;
}

/** Hidden Word's sounds, through the page's `sound`, its countdown on the server's `clock`. */
export function hiddenWordSounds(sound: GameSound, clock: ServerClock): HiddenWordSounds {
	const sounds = soundsOf(sound, HIDDEN_WORD_SOUNDS);
	const tick = ticker(() => sounds.play('tick'));
	let before: Screen | null = null;
	// The turn whose call played its sound, by the news or as it came.
	let calledTurn: number | null = null;
	return {
		play: sounds.play,
		hear(screen, called = null) {
			const effects = soundsBetween(before, screen);
			before = screen;
			const turn = screen.game?.phase === 'turn' ? screen.game.view.turn : null;
			if (effects.includes('yourTurn')) calledTurn = turn;
			else if (called !== null && called.turn !== calledTurn) {
				calledTurn = called.turn;
				effects.unshift('yourTurn');
			}
			for (const effect of effects) sounds.play(effect);
		},
		tick: (screen) => tick(secondsLeft(screen.deadline, clock.now()), waitsOnYou(screen)),
	};
}
