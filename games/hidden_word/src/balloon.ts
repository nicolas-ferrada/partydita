// The balloon that takes the gallows' place, as the production client paints it: it inflates and
// turns from sky blue to red with each mistake, full one mistake before it pops. Its shape, in the
// production client's box of 72 by 96 CSS pixels, from how inflated it is.
import { PALETTE } from '@partydita/game-kit';

/** The mistakes' red: the balloon's when full, and a letter's key that wasn't there. */
export const MISS_RED = '#FF4D6D';

/** The balloon's box, in CSS pixels at its full size. */
export const BALLOON_BOX = { width: 72, height: 96 } as const;

/** Where its body's middle is: across the middle, at 40% of the height. */
export const BALLOON_MIDDLE = { x: BALLOON_BOX.width / 2, y: BALLOON_BOX.height * 0.4 } as const;

/**
 * How inflated the balloon is, from 0 to 1, with `misses` of the `max` that pop it: full one mistake
 * before it pops.
 */
export function inflationOf(misses: number, max: number): number {
	if (max <= 1) return 1;
	return Math.min(1, Math.max(0, misses / (max - 1)));
}

/** A color's red, green and blue, from its hex. */
export function channelsOf(hex: string): readonly [number, number, number] {
	const value = Number.parseInt(hex.slice(1), 16);
	return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** The balloon's color, `inflated` of the way from sky blue to red, and red past it. */
export function balloonColor(inflated: number): string {
	const t = Math.min(1, Math.max(0, inflated));
	const from = channelsOf(PALETTE.sky);
	const to = channelsOf(MISS_RED);
	const mixed = from.map((channel, i) => Math.round(channel + ((to[i] ?? channel) - channel) * t));
	return `rgb(${mixed.join(' ')})`;
}

/**
 * Its body's half width and half height, an oval a little taller than wide, and where its knot
 * hangs, in the box: `inflated` may pass 1 a moment, as it overshoots.
 */
export function balloonShape(inflated: number): {
	readonly rx: number;
	readonly ry: number;
	readonly knot: number;
} {
	const rx = 14 + 20 * inflated;
	const ry = 1.15 * rx;
	return { rx, ry, knot: BALLOON_MIDDLE.y + ry };
}

/**
 * Its string, from `top` down to the box's foot, curving a little to the right, as the production
 * client paints it, as an SVG path.
 */
export function stringPath(top: number): string {
	const { x } = BALLOON_MIDDLE;
	const bottom = BALLOON_BOX.height;
	// To the hundredth of a pixel, which no screen shows.
	const at = (value: number) => Math.round(value * 100) / 100;
	return `M${x} ${at(top)} Q${x + 8} ${at((top + bottom) / 2)} ${x} ${bottom}`;
}

/** Popped: ten rays around where it was, every other one shorter, as lines from and to. */
export const BURST: readonly {
	readonly x1: number;
	readonly y1: number;
	readonly x2: number;
	readonly y2: number;
}[] = Array.from({ length: 10 }, (_, k) => {
	const angle = (k * Math.PI) / 5;
	const out = k % 2 === 0 ? 30 : 22;
	const at = (radius: number) => ({
		x: BALLOON_MIDDLE.x + Math.cos(angle) * radius,
		y: BALLOON_MIDDLE.y + Math.sin(angle) * radius,
	});
	const from = at(14);
	const to = at(out);
	return { x1: from.x, y1: from.y, x2: to.x, y2: to.y };
});

/** Popped, the limp string hangs from here down. */
export const LIMP_STRING_TOP = BALLOON_BOX.height * 0.62;
