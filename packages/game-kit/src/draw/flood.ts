// The bucket's area on a drawing's raster, as arithmetic over its pixels: the square painted at a
// pixel a unit, `SIDE` by `SIDE`, read back as RGBA bytes. From the pixel pressed, every pixel joined
// to it side by side whose color is within `FILL_TOLERANCE` of its own (`flood`); then the pixels at
// its edge that are none of the colors drawn so far but a mix of them, the soft edge a canvas gives
// a line, which the fill takes too, so that no light seam shows between the fill and the line
// (`tuck`); the box around it, and how much of each of its pixels it covers, which is what a fill
// keeps (`regionOf`); and its pixels as the fill leaves them, for the next fill to start from
// (`recolor`). Worked out on the square's own pixels rather than the screen's, it comes out the same
// at any size it's shown at.
import { colorOf, type Drawing, PAPER, SIDE } from './drawing';

/**
 * How far, in any one of red, green and blue (0 to 255), a pixel's color may be from the pressed
 * one's and still be filled. Well under half the least gap between two of the drawing's colors
 * (orange and red, 70 apart), so that a fill never crosses from one into another, and with room for
 * the slight noise some browsers add to what a canvas reads back. Tried from 8 to 48, each held at
 * a closed line, went through a gap of a unit and left the same seam at a line's edge: 16 is the
 * middle of what's safe.
 */
export const FILL_TOLERANCE = 16;

/**
 * How many pixels deep a fill takes in the mixed colors at its edge, past its tolerance: a line's
 * soft edge is one pixel deep. Without it, a light seam shows along every line, at 2% of the edge's
 * pixels on a computer's pad and 9% on a phone's sketch; with it, none and 3%, a hint of a blend,
 * and a second pixel changed nothing. It never takes a pixel of a color drawn, so a fill doesn't
 * eat into a line, however often its area is filled again.
 */
export const FILL_TUCK = 1;

/** An RGB color, each part 0 to 255. */
export type Rgb = readonly [number, number, number];

/** A `#rrggbb` color as its three parts. */
export function rgbOf(hex: string): Rgb {
	const value = Number.parseInt(hex.slice(1), 16);
	return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}

/**
 * The colors `drawing` paints in, the paper's first, each once: the ones a pixel may be whole of.
 * Only those drawn, rather than every ink: a line's soft edge on the paper may come close to an ink
 * that isn't there, as black's on white to gray.
 */
export function colorsOf(drawing: Drawing): Rgb[] {
	return [...new Set([PAPER, ...drawing.map(colorOf)])].map(rgbOf);
}

/** Whether the pixel at `i` is within `tolerance` of `rgb`, in each of its parts. */
function near(pixels: Uint8ClampedArray, i: number, rgb: Rgb, tolerance: number): boolean {
	const at = i * 4;
	return (
		Math.abs((pixels[at] ?? 0) - rgb[0]) <= tolerance &&
		Math.abs((pixels[at + 1] ?? 0) - rgb[1]) <= tolerance &&
		Math.abs((pixels[at + 2] ?? 0) - rgb[2]) <= tolerance
	);
}

/**
 * The pixels joined to the one at `x`, `y` by others of about its color, side by side and never
 * corner to corner, so that a fill doesn't slip through a diagonal line: 1 for each in a mask of
 * `side` by `side`, row by row. Span by span, with a stack rather than recursion, since an area may
 * hold the whole square.
 */
export function flood(
	pixels: Uint8ClampedArray,
	side: number,
	x: number,
	y: number,
	tolerance: number = FILL_TOLERANCE,
): Uint8Array {
	const mask = new Uint8Array(side * side);
	const seed = y * side + x;
	const at = seed * 4;
	const rgb: Rgb = [pixels[at] ?? 0, pixels[at + 1] ?? 0, pixels[at + 2] ?? 0];
	// Most of an area is its color exactly: a pixel's four bytes as one word tell that at once.
	const words = new Uint32Array(pixels.buffer, pixels.byteOffset, side * side);
	const same = words[seed];
	const open = (i: number): boolean =>
		mask[i] === 0 && (words[i] === same || near(pixels, i, rgb, tolerance));
	const stack = [x, y];
	while (stack.length > 0) {
		const sy = stack.pop() ?? 0;
		const sx = stack.pop() ?? 0;
		const row = sy * side;
		if (!open(row + sx)) continue;
		let left = sx;
		while (left > 0 && open(row + left - 1)) left--;
		// Each run of open pixels above and below the span is pushed once, at its first pixel.
		let above = false;
		let below = false;
		for (let cx = left; cx < side && open(row + cx); cx++) {
			mask[row + cx] = 1;
			if (sy > 0) {
				const up = open(row - side + cx);
				if (up && !above) stack.push(cx, sy - 1);
				above = up;
			}
			if (sy < side - 1) {
				const down = open(row + side + cx);
				if (down && !below) stack.push(cx, sy + 1);
				below = down;
			}
		}
	}
	return mask;
}

/** What `tuck` marks a pixel it takes with, apart from the flood's own, which are 1. */
export const TUCKED = 2;

/**
 * `mask` grown `steps` pixels into its neighbors, corners too, that are none of `solids` within
 * `tolerance`: the mixed colors at its edge, and never a pixel of a line or of the paper beyond.
 * Each pixel it takes is marked `TUCKED`.
 */
export function tuck(
	mask: Uint8Array,
	pixels: Uint8ClampedArray,
	side: number,
	solids: readonly Rgb[],
	steps: number = FILL_TUCK,
	tolerance: number = FILL_TOLERANCE,
): void {
	const bounds = boundsOf(mask, side);
	if (!bounds) return;
	const mixed = (i: number): boolean => !solids.some((rgb) => near(pixels, i, rgb, tolerance));
	for (let step = 0; step < steps; step++) {
		// This step's pixels are marked apart, so that each step grows a pixel and no more.
		const mark = TUCKED + 1 + step;
		const was = (i: number): boolean => mask[i] !== 0 && mask[i] !== mark;
		// Only a pixel beside the area may join it: its box, a pixel wider at each step.
		const reach = step + 1;
		const fromY = Math.max(0, bounds.top - reach);
		const toY = Math.min(side - 1, bounds.bottom + reach);
		const fromX = Math.max(0, bounds.left - reach);
		const toX = Math.min(side - 1, bounds.right + reach);
		for (let y = fromY; y <= toY; y++) {
			const top = y > 0 ? -side : 0;
			const bottom = y < side - 1 ? side : 0;
			for (let x = fromX; x <= toX; x++) {
				const i = y * side + x;
				if (mask[i] !== 0) continue;
				const left = x > 0 ? -1 : 0;
				const right = x < side - 1 ? 1 : 0;
				const touches =
					was(i + left) ||
					was(i + right) ||
					was(i + top) ||
					was(i + bottom) ||
					was(i + top + left) ||
					was(i + top + right) ||
					was(i + bottom + left) ||
					was(i + bottom + right);
				if (touches && mixed(i)) mask[i] = mark;
			}
		}
	}
	for (let i = 0; i < mask.length; i++) if ((mask[i] ?? 0) > TUCKED) mask[i] = TUCKED;
}

/**
 * How much of a mixed pixel is `from`, 0 to 1, the rest being the one of `solids` it's most
 * likely mixed with: the one whose line from `from` passes closest to its color. A line's soft edge
 * is its ink over what was under it, as much of each as the line covers the pixel.
 */
export function shareOf(
	pixels: Uint8ClampedArray,
	i: number,
	from: Rgb,
	solids: readonly Rgb[],
): number {
	const at = i * 4;
	// The pixel's color and each solid's, from the color filled; plain numbers, as it runs for every
	// pixel of a fill's edge.
	const [fr, fg, fb] = from;
	const or = (pixels[at] ?? 0) - fr;
	const og = (pixels[at + 1] ?? 0) - fg;
	const ob = (pixels[at + 2] ?? 0) - fb;
	let best = Infinity;
	let share = 1;
	for (const [r, g, b] of solids) {
		const ar = r - fr;
		const ag = g - fg;
		const ab = b - fb;
		// The fill's own color, or one too close to it to tell apart.
		if (Math.max(Math.abs(ar), Math.abs(ag), Math.abs(ab)) <= FILL_TOLERANCE) continue;
		const t = Math.min(
			1,
			Math.max(0, (or * ar + og * ag + ob * ab) / (ar * ar + ag * ag + ab * ab)),
		);
		const miss = (or - t * ar) ** 2 + (og - t * ag) ** 2 + (ob - t * ab) ** 2;
		if (miss < best) {
			best = miss;
			share = 1 - t;
		}
	}
	return share;
}

interface Bounds {
	readonly left: number;
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
}

/** The first and last row and column `mask` marks a pixel of, or undefined where it marks none. */
function boundsOf(mask: Uint8Array, side: number): Bounds | undefined {
	let left = side;
	let top = side;
	let right = -1;
	let bottom = -1;
	for (let y = 0; y < side; y++) {
		const row = y * side;
		let first = -1;
		let last = -1;
		for (let x = 0; x < side; x++) {
			if (mask[row + x] === 0) continue;
			if (first === -1) first = x;
			last = x;
		}
		if (first === -1) continue;
		top = Math.min(top, y);
		bottom = y;
		left = Math.min(left, first);
		right = Math.max(right, last);
	}
	return right < 0 ? undefined : { left, top, right, bottom };
}

/**
 * A fill's area: the box it takes on the square's pixels, a clear pixel more on each side within
 * the square, and how much of each of the box's pixels it covers.
 */
export interface Region {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
	/**
	 * Each pixel of the box, row by row: 255 where the fill covers it whole, less where it's a line's
	 * soft edge, as much as the fill's color was of it, and 0 where it's past the fill.
	 */
	readonly cover: Uint8Array;
}

/**
 * The box around `mask`'s pixels and how much the fill covers each: whole for the flood's, and for
 * the ones `tuck` took, as `share` says, at least a little. Undefined where it marks none.
 */
export function regionOf(
	mask: Uint8Array,
	side: number,
	share: (i: number) => number = () => 1,
): Region | undefined {
	const bounds = boundsOf(mask, side);
	if (!bounds) return undefined;
	const left = Math.max(0, bounds.left - 1);
	const top = Math.max(0, bounds.top - 1);
	const width = Math.min(side - 1, bounds.right + 1) - left + 1;
	const height = Math.min(side - 1, bounds.bottom + 1) - top + 1;
	const cover = new Uint8Array(width * height);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const i = (top + y) * side + left + x;
			const mark = mask[i] ?? 0;
			if (mark === 0) continue;
			cover[y * width + x] = mark === TUCKED ? Math.max(1, Math.round(share(i) * 255)) : 255;
		}
	}
	return { left, top, width, height, cover };
}

/** A fill's region, and the color of the pixel pressed, which the fill takes the place of. */
export interface Area extends Region {
	readonly from: Rgb;
}

/**
 * The area a press at `x`, `y`, in units, fills on the raster of `SIDE` by `SIDE` of a drawing
 * whose strokes so far paint in `solids` (`colorsOf`).
 */
export function fillRegion(
	pixels: Uint8ClampedArray,
	x: number,
	y: number,
	solids: readonly Rgb[],
): Area | undefined {
	// The square's far edge, at `SIDE` units, is its last pixel's.
	const px = Math.min(SIDE - 1, Math.max(0, Math.round(x)));
	const py = Math.min(SIDE - 1, Math.max(0, Math.round(y)));
	const at = (py * SIDE + px) * 4;
	const from: Rgb = [pixels[at] ?? 0, pixels[at + 1] ?? 0, pixels[at + 2] ?? 0];
	const mask = flood(pixels, SIDE, px, py);
	tuck(mask, pixels, SIDE, solids);
	const region = regionOf(mask, SIDE, (i) => shareOf(pixels, i, from, solids));
	return region && { ...region, from };
}

/**
 * `pixels`, the raster's own in `area`'s box, row by row, as the fill leaves them: in `rgb` where
 * it covers one whole, and where it covers a line's soft edge, the share of it that was the color
 * pressed on swapped for `rgb`. The edge stays as soft as it was, so that a fill over this one
 * finds it a mix just the same, and takes it just as far: never further into the line.
 */
export function recolor(pixels: Uint8ClampedArray, area: Area, rgb: Rgb): void {
	const { cover, from } = area;
	const [r, g, b] = rgb;
	// How far each part goes from the color pressed to the fill's.
	const [dr, dg, db] = [r - from[0], g - from[1], b - from[2]];
	for (let i = 0; i < cover.length; i++) {
		const share = cover[i] ?? 0;
		if (share === 0) continue;
		const at = i * 4;
		if (share === 255) {
			pixels[at] = r;
			pixels[at + 1] = g;
			pixels[at + 2] = b;
		} else {
			const part = share / 255;
			pixels[at] = (pixels[at] ?? 0) + part * dr;
			pixels[at + 1] = (pixels[at + 1] ?? 0) + part * dg;
			pixels[at + 2] = (pixels[at + 2] ?? 0) + part * db;
		}
		pixels[at + 3] = 255;
	}
}
