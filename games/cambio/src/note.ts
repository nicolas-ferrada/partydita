// A perfect's note: as a moment is cleared perfectly, Apila's box right on the middle or El salto's
// landing, the pop of a moment cleared plays up the major scale, a step higher with each perfect in
// a row, from its own pitch to an octave up at the eighth, where it stays. The streak is the
// simulation's; it's heard only through the game's sound, and the stage shows it too, as a glow.
import type { SoundEffect } from '@partydita/game-kit';

/** What a perfect plays: the moment's own pop, raised. */
export const NOTE_SOUND: SoundEffect = 'pop';

/** The major scale's steps over its first note, in semitones, up to its octave. */
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12] as const;

/** How fast, and so how high, a perfect's note plays, the `streak`-th in a row: 1 the first. */
export function noteRateOf(streak: number): number {
	const step = SCALE[Math.min(Math.max(streak, 1), SCALE.length) - 1] ?? 0;
	return 2 ** (step / 12);
}
