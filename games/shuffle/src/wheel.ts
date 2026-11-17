// The spin's wheel as it turns, the production client's: the names of the games that can come up
// flip by, slower and slower, timed from the server's spin on its clock, so the same on every screen,
// and the last flip is always the game the server picked. The drawn wheel turns with them, a slice a
// flip. On this screen, each flip pops softly and the landing sounds the reveal, only while the
// player sees it turn; with less motion, the names don't flip and nothing pops.
import type { ServerClock, SoundEffect, Timers } from '@partydita/game-kit';

/**
 * The pause before each of the wheel's flips, in milliseconds, slower and slower: the production
 * client's rhythm, the screen's own, never a server number.
 */
export const FLIP_PAUSES_MS = [70, 75, 85, 95, 110, 130, 155, 185, 220, 270] as const;

/** How many flips the wheel takes to land. */
export const FLIPS = FLIP_PAUSES_MS.length;

/** When each flip comes, in milliseconds from the spin. */
const FLIP_AT: readonly number[] = FLIP_PAUSES_MS.map((_, at) =>
	FLIP_PAUSES_MS.slice(0, at + 1).reduce((sum: number, pause) => sum + pause, 0),
);

/** How long the wheel turns, from the spin to its landing, in milliseconds. */
export const SPIN_MS = FLIP_AT[FLIPS - 1] ?? 0;

/** How big the names' card grows as the wheel lands, at its beat's peak: the production client's. */
export const LANDING_POP = 1.25;

/**
 * The share of its place's width a card that beats to `to` times its size leaves free on each side,
 * so that at its peak it fills its place and never goes past it, where what holds the place would
 * cut it.
 */
export function roomToPop(to: number): number {
	return (1 - 1 / to) / 2;
}

/** A spin's wheel. */
export interface Wheel {
	/** The ids of the games it turns through, in the wheel's order. */
	readonly games: readonly string[];
	/** Where the game it lands on is among them. */
	readonly pick: number;
}

/**
 * The wheel of a spin landing on `next`: the games that can come up, `pool`, and the pick after them
 * where they don't list it.
 */
export function wheelOf(pool: readonly string[], next: string): Wheel {
	const games = pool.includes(next) ? pool : [...pool, next];
	return { games, pick: games.indexOf(next) };
}

/** How long it's been since the spin at `spinAt`, on the server's clock at `now`, if it's known. */
export function elapsedSince(spinAt: number, now: number | null): number | null {
	return now === null ? null : now - spinAt;
}

/**
 * How many flips the wheel has taken `elapsed` milliseconds after the spin: every one once it
 * landed, and where the time isn't known.
 */
export function flipsAt(elapsed: number | null): number {
	if (elapsed === null) return FLIPS;
	return FLIP_AT.filter((at) => at <= elapsed).length;
}

/** Whether the wheel has landed after `flips`. */
export function landedAt(flips: number): boolean {
	return flips >= FLIPS;
}

/** How long until the wheel's next flip, `elapsed` milliseconds after the spin, or null once it landed. */
export function nextFlipIn(elapsed: number): number | null {
	const next = FLIP_AT.find((at) => at > elapsed);
	return next === undefined ? null : next - elapsed;
}

/**
 * Which of the wheel's games shows after `flips`: counting back from the pick, so that the names walk
 * forward through the wheel and the last flip always lands on the pick. With less motion (`still`),
 * the pick from the start.
 */
export function shownAt({ games, pick }: Wheel, flips: number, still = false): number {
	if (still || landedAt(flips)) return pick;
	const count = games.length;
	return (((pick - (FLIPS - flips)) % count) + count) % count;
}

/**
 * How far the drawn wheel has turned after `flips`, in degrees clockwise, each game's slice drawn as
 * many slices counter-clockwise from the pointer as its place: a slice a flip, so that the slice under
 * the pointer is the game shown, and once it landed, the pick's.
 */
export function turnAt({ games, pick }: Wheel, flips: number): number {
	return ((pick - (FLIPS - Math.min(flips, FLIPS))) * 360) / games.length;
}

/**
 * The wheel's turn from the spin to its landing, as keyframes for an element's `animate()` over
 * `SPIN_MS`: at each flip, that flip's slice under the pointer, and evenly between.
 */
export function turnFrames(wheel: Wheel): { transform: string; offset: number }[] {
	return [0, ...FLIP_AT].map((at, flips) => ({
		transform: `rotate(${turnAt(wheel, flips)}deg)`,
		offset: at / SPIN_MS,
	}));
}

/**
 * What the wheel sounds as it goes from `before` flips to `after` on this screen: the reveal as it
 * lands, otherwise a soft pop, once for several flips at once, and none with less motion (`still`).
 */
export function flipSound(before: number, after: number, still: boolean): SoundEffect | null {
	if (after <= before) return null;
	if (landedAt(after)) return 'reveal';
	return still ? null : 'pop';
}

/**
 * Turns the wheel on this screen, from the `from` flips it shows, the spin at `spinAt` on the
 * server's `clock`: it reads the clock at once, then as each flip comes, and tells `onflip` each time
 * the wheel has flipped since, until it lands. One that has landed doesn't turn. Returns what stops
 * it, as the spin goes.
 */
export function turnWheel({
	from,
	spinAt,
	clock,
	timers,
	onflip,
}: {
	readonly from: number;
	readonly spinAt: number;
	readonly clock: ServerClock;
	readonly timers: Timers;
	readonly onflip: (before: number, after: number) => void;
}): () => void {
	let flips = from;
	let timer: number | undefined;
	const read = (): void => {
		timer = undefined;
		const elapsed = elapsedSince(spinAt, clock.now());
		const now = flipsAt(elapsed);
		if (now > flips) {
			const before = flips;
			flips = now;
			onflip(before, now);
		}
		// A read a little early, or a clock that moved back, finds no flip, and aims again.
		const wait = elapsed === null || landedAt(flips) ? null : nextFlipIn(elapsed);
		if (wait !== null) timer = timers.setTimeout(read, wait);
	};
	if (!landedAt(from)) read();
	return () => {
		if (timer !== undefined) timers.clearTimeout(timer);
	};
}
