// The games' sound effects, one set that every game plays from by name, as the production client's
// games do, each at the player's volume or under it, and the countdown's tick. The files are served
// from the page's own origin, and only a game's chunk refers to them: the page fetches one only once
// a game asks for it.

/** Each effect's file, by its name. */
export const SOUND_FILES = {
	basta: new URL('./sounds/basta.mp3', import.meta.url).href,
	blackjack: new URL('./sounds/blackjack.mp3', import.meta.url).href,
	correct: new URL('./sounds/correct.mp3', import.meta.url).href,
	deal: new URL('./sounds/deal.mp3', import.meta.url).href,
	flip: new URL('./sounds/flip.mp3', import.meta.url).href,
	gameWin: new URL('./sounds/game_win.mp3', import.meta.url).href,
	lose: new URL('./sounds/lose.mp3', import.meta.url).href,
	pop: new URL('./sounds/pop.mp3', import.meta.url).href,
	reveal: new URL('./sounds/reveal.mp3', import.meta.url).href,
	roundWin: new URL('./sounds/round_win.mp3', import.meta.url).href,
	tap: new URL('./sounds/tap.mp3', import.meta.url).href,
	tick: new URL('./sounds/tick.mp3', import.meta.url).href,
	vote: new URL('./sounds/vote.mp3', import.meta.url).href,
	wrong: new URL('./sounds/wrong.mp3', import.meta.url).href,
	yourTurn: new URL('./sounds/your_turn.mp3', import.meta.url).href,
} as const;

/** An effect, by its name. */
export type SoundEffect = keyof typeof SOUND_FILES;

/**
 * The effects that play under the player's volume, each at its own gain, from 0 to 1, as the
 * production client plays them: the pop is a soft one for quick, repeated moments, quieter than the
 * rest. Every other plays at the volume itself.
 */
export const SOUND_GAINS: Readonly<Partial<Record<SoundEffect, number>>> = { pop: 0.45 };

/**
 * What plays a game's sounds: the page's one audio context, which the app gives a game. Nothing
 * plays before the player's first press on the page, while the page is hidden, with the volume
 * off, or where the device has no audio, and a sound that fails is silence, never an error.
 */
export interface GameSound {
	/** Fetches the files at `urls` ahead, so that their first play needn't wait for them. */
	load(urls: readonly string[]): void;
	/**
	 * Plays the file at `url` once, now, at the player's volume times `gain`, from 0 to 1, or the
	 * volume itself without one, or not at all.
	 */
	play(url: string, gain?: number): void;
}

/** A game's effects, by name. */
export interface Sounds {
	play(effect: SoundEffect): void;
}

/** The `effects` a game plays, fetched ahead as it mounts. */
export function soundsOf(sound: GameSound, effects: readonly SoundEffect[]): Sounds {
	sound.load(effects.map((effect) => SOUND_FILES[effect]));
	return { play: (effect) => sound.play(SOUND_FILES[effect], SOUND_GAINS[effect]) };
}

/**
 * Under this many whole seconds left, a phase's countdown turns urgent and ticks once a second,
 * unless the phase says it does sooner.
 */
export const TICK_UNDER_SECONDS = 5;

/**
 * The countdown's tick: give it the whole seconds left a few times a second, whether the phase
 * waits on the player, and, where the phase turns urgent sooner, under how many seconds it does,
 * and it plays `tick` once for each of the last seconds while it waits. Everyone else hears the
 * phase move on instead. The seconds come from the server's clock, so everyone it waits on ticks
 * together.
 */
export function ticker(
	tick: () => void,
): (seconds: number | null, waitsOnYou: boolean, urgentUnder?: number) => void {
	let last: number | null = null;
	return (seconds, waitsOnYou, urgentUnder = TICK_UNDER_SECONDS) => {
		if (
			waitsOnYou &&
			seconds !== null &&
			seconds > 0 &&
			seconds < urgentUnder &&
			seconds !== last
		) {
			tick();
		}
		last = seconds;
	};
}
