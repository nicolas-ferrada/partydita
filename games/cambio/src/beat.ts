// The beat under the blocks: a tick on each beat while a microgame shows, its tempo following the
// view's speed, twice as fast at ×2.0, on the server's clock so that every device ticks together.
// Each microgame's beats are counted back from the end of its play, the change to the next one, so
// that the change always lands on a beat: its last few beats are a fuse, louder ticks rising in
// pitch, and the change itself a hit. Where the play is too short for ticks that close together to
// be told apart, its fuse is the beat's own tick, and only the time bar burns. The beat rests
// from the change until the next microgame's first beat, since the order and the payoff around it
// are no whole number of beats. Between blocks, as each countdown shows, a jingle plays faster and
// so higher as the speed rises, an octave up at ×2.0, and as much shorter, as the pause it plays
// in is. The speed and the times are the view's: nothing here knows the room's rules. It's heard
// only through the game's sound, so never with the sound off.
import type { SoundEffect } from '@partydita/game-kit';
import type { CambioView } from '@partydita/protocol';
import { playEndOf, playStartOf, type Moment } from './block';
import { msOf, type Slot } from './sim';

/** The beat's tempo at ×1.0, in beats a minute. */
export const BEAT_BPM = 90;

/** What each beat plays, under the game's own sounds. */
export const BEAT_SOUND: SoundEffect = 'tick';
export const BEAT_GAIN = 0.5;

/** What the fuse's ticks play: the beat's own, at the full volume. */
export const FUSE_GAIN = 1;

/** How many beats before the change the fuse burns: it ticks on each. */
export const FUSE_BEATS = 3;

/**
 * The fuse's ticks' pitch over the beat's, in semitones, from its first beat to its last: up a
 * major chord.
 */
const FUSE_STEPS = [0, 4, 7] as const;

/**
 * The longest play, in milliseconds, whose fuse only burns, and doesn't tick: a 4 s microgame's at
 * ×1.6, whose beats come 0.42 s apart.
 */
export const SHORT_PLAY_MS = 2500;

/** What plays as the change lands: a low hit. */
export const HIT_SOUND: SoundEffect = 'basta';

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

/**
 * How many beats before the change at `change`, on the server's clock, the last beat by `now` came:
 * 0 is the change's own, from it on.
 */
export function beatsLeft(change: number, speed: number, now: number): number {
	// A hair of rounding never puts a beat's own moment in the beat before it.
	return Math.max(0, Math.ceil((change - now) / beatMsOf(speed) - 1e-9));
}

/** Whether the fuse burns at `now`: within the last `FUSE_BEATS` beats before the change. */
export function fuseLit(change: number, speed: number, now: number): boolean {
	return now < change && beatsLeft(change, speed, now) <= FUSE_BEATS;
}

/** Whether a play of `playMs` milliseconds is long enough for its fuse to tick. */
export function fuseTicks(playMs: number): boolean {
	return playMs > SHORT_PLAY_MS;
}

/** How fast, and so how high, the fuse's tick `left` beats before the change plays. */
export function fuseRateOf(left: number): number {
	const step = FUSE_STEPS[Math.min(Math.max(FUSE_BEATS - left, 0), FUSE_STEPS.length - 1)] ?? 0;
	return 2 ** (step / 12);
}

/** What the beat plays. */
export interface BeatSounds {
	/** One beat. */
	beat(): void;
	/** One of the fuse's ticks, `left` beats before the change: 3, 2, then 1. */
	fuse(left: number): void;
	/** The change, on its beat. */
	hit(): void;
	/** The jingle between blocks, at `rate` times its own speed and pitch. */
	jingle(rate: number): void;
}

/** What the stage shows at a moment, as the beat follows it. */
export interface BeatAt {
	/** The block on screen. */
	readonly view: Pick<CambioView, 'block' | 'startsAt' | 'speed'>;
	readonly moment: Moment;
	/** The microgame on screen's place in its block, or null where none shows. */
	readonly slot: Slot | null;
}

/**
 * Follows the stage frame by frame, at `now` on the server's clock: each beat as it comes while a
 * microgame shows, through its order, its play and the change that ends it, and the jingle once as
 * each block's countdown shows. A beat a frame finds too late, as after the page was hidden, is let
 * go, never played off the beat.
 */
export function followBeat(sounds: BeatSounds): (at: BeatAt, now: number) => void {
	let jingled: number | null = null;
	let last: string | null = null;
	return ({ view, moment, slot }, now) => {
		if (moment.kind === 'before') {
			if (jingled !== view.block) sounds.jingle(jingleRateOf(view.speed));
			jingled = view.block;
			return;
		}
		if (moment.kind === 'after' || slot === null) return;
		const change = playEndOf(slot, view.startsAt);
		const left = beatsLeft(change, view.speed, now);
		const at = change - left * beatMsOf(view.speed);
		// A beat before the microgame's order falls in the rest after the change before it.
		if (at < view.startsAt + msOf(slot.at)) return;
		const beat = `${view.block}:${moment.i}:${left}`;
		if (beat !== last && now - at < BEAT_LATE_MS) {
			if (left === 0) sounds.hit();
			else if (left <= FUSE_BEATS && fuseTicks(change - playStartOf(slot, view.startsAt))) {
				sounds.fuse(left);
			} else sounds.beat();
		}
		last = beat;
	};
}
