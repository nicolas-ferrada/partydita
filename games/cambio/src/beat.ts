// The beat under the blocks: a tick on each beat while a block plays, its tempo following the
// view's speed, twice as fast at ×2.0, counted on the server's clock from the block's start so that
// every device ticks together; and between blocks, as each countdown shows, a jingle that plays
// faster and so higher as the speed rises, an octave up at ×2.0, and as much shorter, as the pause
// it plays in is. The speed is the view's: nothing here knows the room's rules. It's heard only
// through the game's sound, so never with the sound off, and it moves nothing on screen.
import type { SoundEffect } from '@partydita/game-kit';
import type { CambioView } from '@partydita/protocol';
import type { Moment } from './block';

/** The beat's tempo at ×1.0, in beats a minute. */
export const BEAT_BPM = 90;

/** What each beat plays, under the game's own sounds. */
export const BEAT_SOUND: SoundEffect = 'tick';
export const BEAT_GAIN = 0.5;

/** What plays between blocks. */
export const JINGLE_SOUND: SoundEffect = 'yourTurn';

/** How late a frame may still play its beat, in milliseconds: past it, that beat is let go. */
export const BEAT_LATE_MS = 60;

/** The beats a minute at `speed`, in tenths as the view gives it: 10 is ×1.0. */
export function bpmOf(speed: number): number {
	return (BEAT_BPM * speed) / 10;
}

/** The milliseconds from one beat to the next at `speed`. */
export function beatMsOf(speed: number): number {
	return 60_000 / bpmOf(speed);
}

/** How fast, and so how high, the jingle plays at `speed`: as it is at ×1.0, twice at ×2.0. */
export function jingleRateOf(speed: number): number {
	return speed / 10;
}

/** What the beat plays. */
export interface BeatSounds {
	/** One beat. */
	beat(): void;
	/** The jingle between blocks, at `rate` times its own speed and pitch. */
	jingle(rate: number): void;
}

/** What the stage shows at a moment, as the beat follows it. */
export interface BeatAt {
	/** The block on screen. */
	readonly view: Pick<CambioView, 'block' | 'startsAt' | 'speed'>;
	readonly moment: Moment['kind'];
}

/**
 * Follows the stage frame by frame, at `now` on the server's clock: a beat each time one comes while
 * a block plays, its orders, plays and payoffs, and the jingle once as each block's countdown shows.
 * A beat a frame finds too late, as after the page was hidden, is let go, never played off the beat.
 */
export function followBeat(sounds: BeatSounds): (at: BeatAt, now: number) => void {
	let jingled: number | null = null;
	let last: string | null = null;
	return ({ view, moment }, now) => {
		if (moment === 'before') {
			if (jingled !== view.block) sounds.jingle(jingleRateOf(view.speed));
			jingled = view.block;
			return;
		}
		if (moment === 'after') return;
		const every = beatMsOf(view.speed);
		const since = now - view.startsAt;
		// A hair of rounding never puts a beat's own moment in the beat before it.
		const k = Math.floor(since / every + 1e-9);
		const beat = `${view.block}:${k}`;
		if (beat !== last && since - k * every < BEAT_LATE_MS) sounds.beat();
		last = beat;
	};
}
