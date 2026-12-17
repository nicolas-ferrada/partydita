// Garabato en cadena's sounds, each brought by the room's news: a turn of the player's own as it
// starts, each album as it comes on screen, and the game's end, a win for its winners and the reveal
// for everyone else. Only what changed since the screen before plays: a screen that comes mid-phase
// plays nothing. What the player presses taps as they press it, and each of a turn's last seconds
// ticks while their work isn't in.
import {
	secondsLeft,
	soundsOf,
	ticker,
	type GameSound,
	type ServerClock,
	type SoundEffect,
	type Sounds,
} from '@partydita/game-kit';
import { TURN_URGENT_SECONDS } from './header';
import type { Screen } from './screen';

/** Every effect the game plays, fetched as it mounts. */
export const DOODLE_SOUNDS = [
	'gameWin',
	'reveal',
	'tap',
	'tick',
	'yourTurn',
] as const satisfies readonly SoundEffect[];

/** Whether the turn on screen waits on the player's work. */
export function waitsOnYou({ game, own, you }: Screen): boolean {
	return own !== null && game !== null && !game.view.delivered.includes(you);
}

/** The effects that `now` brings, coming after `before`. None after nothing. */
export function soundsBetween(before: Screen | null, now: Screen): SoundEffect[] {
	const was = before?.game;
	const { game } = now;
	if (!was || !game) return [];
	switch (game.phase) {
		case 'write':
		case 'draw':
		case 'describe':
			return was.view.turn !== game.view.turn && now.own !== null ? ['yourTurn'] : [];
		case 'reveal':
			return was.phase !== 'reveal' || was.view.reveal?.album !== game.view.reveal.album
				? ['reveal']
				: [];
		case 'game_over':
			if (was.phase === 'game_over') return [];
			return [game.view.winners.includes(now.you) ? 'gameWin' : 'reveal'];
	}
}

export interface DoodleSounds extends Sounds {
	/** Plays what the room's news brings, on every snapshot. */
	hear(screen: Screen): void;
	/** Ticks a turn's last seconds, a few times a second. */
	tick(screen: Screen): void;
}

export function doodleSounds(sound: GameSound, clock: ServerClock): DoodleSounds {
	const sounds = soundsOf(sound, DOODLE_SOUNDS);
	const ticks = ticker(() => sounds.play('tick'));
	let before: Screen | null = null;
	return {
		play: sounds.play,
		hear(screen) {
			for (const effect of soundsBetween(before, screen)) sounds.play(effect);
			before = screen;
		},
		tick(screen) {
			const seconds = secondsLeft(screen.game?.view.endsAt ?? null, clock.now());
			ticks(seconds, waitsOnYou(screen), TURN_URGENT_SECONDS);
		},
	};
}
