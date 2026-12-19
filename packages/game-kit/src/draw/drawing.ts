// A drawing as a game keeps it, sends it and replays it: strokes on a square of `SIDE` units, each a
// line of whole-unit points in one ink and one thickness, or the eraser's, or the bucket's fill of the
// closed area around one point, with how long it took to draw. Units rather than pixels, so that a
// drawing made on a phone shows the same on a computer. The inks and the thicknesses are part of the
// format, by their place in the lists: a drawing names its ink by its index, so a list only ever
// grows at its end, and a color is never changed once a drawing may name it. That's why they live
// here, and not in the theme.
import type { KitKey } from '../texts';

/** The square's side, in units. */
export const SIDE = 512;

/** The paper's color, under every stroke; the eraser paints it. */
export const PAPER = '#ffffff';

export interface Ink {
	readonly color: string;
	/** Its name, for screen readers. */
	readonly name: KitKey;
}

/** The inks a stroke may take, in the order the tools show them. */
export const INKS = [
	{ color: '#22223b', name: 'kit.inkBlack' },
	{ color: '#e63946', name: 'kit.inkRed' },
	{ color: '#f77f00', name: 'kit.inkOrange' },
	{ color: '#ffd23f', name: 'kit.inkYellow' },
	{ color: '#38b000', name: 'kit.inkGreen' },
	{ color: '#3a86ff', name: 'kit.inkBlue' },
	{ color: '#8338ec', name: 'kit.inkPurple' },
	{ color: '#ff70a6', name: 'kit.inkPink' },
	{ color: '#8d5524', name: 'kit.inkBrown' },
	{ color: '#adb5bd', name: 'kit.inkGray' },
] as const satisfies readonly Ink[];

export interface Thickness {
	/** The pen's width, in units. */
	readonly units: number;
	readonly name: KitKey;
}

/** The thicknesses a stroke may take, thinnest first. */
export const THICKNESSES = [
	{ units: 6, name: 'kit.drawThin' },
	{ units: 14, name: 'kit.drawMedium' },
	{ units: 32, name: 'kit.drawThick' },
] as const satisfies readonly Thickness[];

/**
 * The thickness index that makes a stroke the bucket's fill rather than a line: the one after the
 * pen's. A fill has exactly one point, where the player pressed, and is never the eraser's.
 */
export const FILL = THICKNESSES.length;

/** How much wider the eraser is than the pen at the same thickness: it clears what a pen drew. */
export const ERASER_SCALE = 2;

export interface Stroke {
	/** Its ink's index in `INKS`, which the eraser's stroke keeps but doesn't paint with. */
	readonly ink: number;
	/** Its thickness's index in `THICKNESSES`, or `FILL` for the bucket's. */
	readonly thickness: number;
	readonly eraser: boolean;
	/**
	 * Its points, x then y, in whole units from the square's top left corner: one point at least, and
	 * a fill's exactly one.
	 */
	readonly points: readonly number[];
	/** How long it took to draw, in whole milliseconds, which its replay follows. */
	readonly ms: number;
}

export type Drawing = readonly Stroke[];

/** Whether a stroke is the bucket's fill rather than a line. */
export function isFill(stroke: Pick<Stroke, 'thickness'>): boolean {
	return stroke.thickness === FILL;
}

/** The color a stroke paints in: a fill's is its ink, since a fill never erases. */
export function colorOf(stroke: Stroke): string {
	return stroke.eraser && !isFill(stroke) ? PAPER : (INKS[stroke.ink] ?? INKS[0]).color;
}

/** A stroke's width, in units: none for a fill, which covers an area instead. */
export function widthOf(stroke: Stroke): number {
	if (isFill(stroke)) return 0;
	const { units } = THICKNESSES[stroke.thickness] ?? THICKNESSES[0];
	return stroke.eraser ? units * ERASER_SCALE : units;
}

/** The place on the screen the square takes, in CSS pixels. */
export interface Box {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
}

/** The point under a pointer at `x`, `y` on the screen, in whole units, kept on the square. */
export function unitsAt(x: number, y: number, box: Box): [number, number] {
	const along = (offset: number, size: number): number =>
		Math.min(SIDE, Math.max(0, Math.round((offset / size) * SIDE)));
	return [along(x - box.left, box.width), along(y - box.top, box.height)];
}

/** Whether `x`, `y` is somewhere else than a stroke's last point, and so worth keeping. */
export function movedFrom(points: readonly number[], x: number, y: number): boolean {
	const last = points.length - 2;
	return last < 0 || points[last] !== x || points[last + 1] !== y;
}

/** A coordinate of a stroke's points, by its place among them, x then y: 0 past their end. */
export function coordOf(points: readonly number[], i: number): number {
	return points[i] ?? 0;
}

/** How many points a drawing has, every stroke's. */
export function pointCount(drawing: Drawing): number {
	return drawing.reduce((sum, stroke) => sum + stroke.points.length / 2, 0);
}
