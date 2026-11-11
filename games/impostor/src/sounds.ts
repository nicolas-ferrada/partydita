// The Impostor's sounds, at the moments the production client plays them, each brought by the
// room's news: a card flips as a round deals the roles; a phase opens with the reveal; the votes
// drop as their result comes, and the verdict sounds for the player's side as it shows, after its
// suspense, or in streamer mode for its outcome alone; each clue taps as it comes; and a round's
// and the game's end play a win for those who scored or won, and the reveal for everyone else.
// Only what changed since the screen before plays: a screen that comes mid-phase, as the first
// after joining a game that runs, plays nothing, nor does the same phase coming back as the room
// opens again. The player's own vote drops as they cast it, and each of a phase's last seconds
// ticks while the phase waits on the player.
import {
	secondsLeft,
	soundsOf,
	ticker,
	type GameSound,
	type ServerClock,
	type SoundEffect,
	type Sounds,
} from '@partydita/game-kit';
import type { Screen } from './screen';

/** Every effect the Impostor plays, fetched as it mounts. */
export const IMPOSTOR_SOUNDS = [
	'correct',
	'flip',
	'gameWin',
	'reveal',
	'roundWin',
	'tap',
	'tick',
	'vote',
	'wrong',
] as const satisfies readonly SoundEffect[];

/**
 * The verdict's sound, once the vote caught someone and the view says whether they were the
 * impostor: right when it's good news for the player's side (the impostor caught, for everyone but
 * the impostor; an innocent voted out, for the impostor), and wrong otherwise. In streamer mode,
 * the outcome's for either role, right as the impostor is caught and wrong as an innocent is, since
 * a stream hears it: it tells nothing the verdict on screen doesn't.
 */
export function verdictOf(screen: Screen): SoundEffect[] {
	if (screen.game?.phase !== 'vote_result') return [];
	const { accusedId, accusedIsImpostor } = screen.game.view.reveal;
	if (accusedId === null || accusedIsImpostor === null) return [];
	const impostor = !screen.streamerMode && screen.card.kind === 'impostor';
	return [accusedIsImpostor !== impostor ? 'correct' : 'wrong'];
}

/** The effects that `now` brings, coming after `before`. None after nothing. */
export function soundsBetween(before: Screen | null, now: Screen): SoundEffect[] {
	const was = before?.game;
	const { game, you } = now;
	if (!was || !game) return [];
	if (was.phase !== game.phase) {
		switch (game.phase) {
			case 'role_reveal':
				return ['flip'];
			case 'vote_result':
				return ['vote'];
			case 'round_result':
				return [(game.view.result.points[you] ?? 0) > 0 ? 'roundWin' : 'reveal'];
			case 'game_over':
				return [game.view.winners.includes(you) ? 'gameWin' : 'reveal'];
			default:
				return ['reveal'];
		}
	}
	return game.phase === 'clues' && game.view.clues.length > was.view.clues.length ? ['tap'] : [];
}

/**
 * Whether the phase on screen still waits on the player: their card to confirm, their clue, their
 * readiness, their vote or their guess. One who watches is waited on for nothing, and neither is
 * someone in the audience, whose seat plays with their vote or without it.
 */
export function waitsOnYou({ game, you, watching, inAudience }: Screen): boolean {
	if (!game || watching || inAudience) return false;
	switch (game.phase) {
		case 'role_reveal':
			return !game.view.acks.includes(you);
		case 'clues':
			return game.view.currentTurn === you;
		case 'discussion':
			return !game.view.ready.includes(you);
		case 'vote':
			return !game.view.voted.includes(you);
		case 'impostor_guess':
			return game.view.guess.impostorId === you;
		default:
			return false;
	}
}

export interface ImpostorSounds extends Sounds {
	/** Give it each screen the game draws: it plays what changed since the one before. */
	hear(screen: Screen): void;
	/** Give it the screen a few times a second: each of the phase's last seconds ticks once. */
	tick(screen: Screen): void;
	/** The verdict shows, after its suspense: its sound, for the player's side or, streaming, either. */
	verdict(screen: Screen): void;
}

/** The Impostor's sounds, through the page's `sound`, its countdown on the server's `clock`. */
export function impostorSounds(sound: GameSound, clock: ServerClock): ImpostorSounds {
	const sounds = soundsOf(sound, IMPOSTOR_SOUNDS);
	const tick = ticker(() => sounds.play('tick'));
	let before: Screen | null = null;
	return {
		play: sounds.play,
		hear(screen) {
			for (const effect of soundsBetween(before, screen)) sounds.play(effect);
			before = screen;
		},
		tick: (screen) => tick(secondsLeft(screen.deadline, clock.now()), waitsOnYou(screen)),
		verdict(screen) {
			for (const effect of verdictOf(screen)) sounds.play(effect);
		},
	};
}
