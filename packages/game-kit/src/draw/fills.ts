// The bucket's fills as a canvas shows them. Each fill's area is worked out once, on a raster of the
// square's own, a pixel a unit, whatever size the drawing shows at, so that it comes out the same on
// a phone's pad and on a computer's (`flood.ts`), and kept with its outline in units, which any
// canvas fills at its own size (`outline.ts`). A fill is kept by its place in the drawing for as
// long as the strokes before it are the same ones, so that an undo, a resize or a replay's every
// frame paints it again without working it out again. The raster keeps the drawing painted up to the
// last fill worked out, so that the next one paints only the strokes since.
//
// A plain canvas, made as needed: no worker, which Discord's rules for the page keep out, and no
// `OffscreenCanvas`, which an old iPhone's Safari has only in part.
import { colorOf, coordOf as c, type Drawing, isFill, SIDE } from './drawing';
import { type Area, colorsOf, fillRegion, recolor, type Rgb, rgbOf } from './flood';
import { traceOutline } from './outline';
import { type FillPainter, paintPaper, paintStroke } from './paint';

/** A fill worked out: its area, outline and color, and what it was worked out from. */
interface Kept {
	/** The drawing it was worked out in, whose strokes before it must be the same for it to hold. */
	readonly basis: Drawing;
	readonly x: number;
	readonly y: number;
	readonly ink: number;
	readonly color: string;
	readonly rgb: Rgb;
	/** What it covers of the raster, for the next fill to start from; none where it covers nothing. */
	readonly area: Area | undefined;
	/** Its outline, for the screen. */
	readonly outline: Path2D | null;
}

/** The fills of a drawing on screen, kept as they're worked out. */
export interface Fills extends FillPainter {
	/** Lets go of every fill kept, and of the raster, as the drawing leaves the screen. */
	clear(): void;
}

/** Whether `a` and `b` hold the same strokes, the same ones, up to `count`. */
function samePrefix(a: Drawing, b: Drawing, count: number): boolean {
	if (a.length < count || b.length < count) return false;
	for (let i = 0; i < count; i++) if (a[i] !== b[i]) return false;
	return true;
}

/** The fills of one drawing on screen at a time, each painted from what's kept of it. */
export function createFills(
	make: () => HTMLCanvasElement = () => document.createElement('canvas'),
): Fills {
	const kept = new Map<number, Kept>();
	// The drawing painted on the square's raster up to, and without, its stroke at `upTo`.
	let raster: { readonly pen: CanvasRenderingContext2D; basis: Drawing; upTo: number } | null =
		null;

	function keptAt(drawing: Drawing, index: number): Kept | undefined {
		const fill = drawing[index];
		const known = kept.get(index);
		if (!fill || !known) return undefined;
		const same =
			known.x === c(fill.points, 0) &&
			known.y === c(fill.points, 1) &&
			known.ink === fill.ink &&
			samePrefix(known.basis, drawing, index);
		return same ? known : undefined;
	}

	/** The raster with `drawing` painted on it up to, and without, its stroke at `index`. */
	function rasterAt(drawing: Drawing, index: number): CanvasRenderingContext2D | null {
		if (!raster) {
			const canvas = make();
			canvas.width = SIDE;
			canvas.height = SIDE;
			const pen = canvas.getContext('2d', { willReadFrequently: true });
			if (!pen) return null;
			raster = { pen, basis: drawing, upTo: 0 };
			paintPaper(pen);
		} else if (raster.upTo > index || !samePrefix(raster.basis, drawing, raster.upTo)) {
			paintPaper(raster.pen);
			raster.upTo = 0;
		}
		raster.basis = drawing;
		while (raster.upTo < index) {
			const i = raster.upTo;
			const stroke = drawing[i];
			// A fill before this one is worked out first, on the raster as it stands at its place.
			if (stroke && isFill(stroke)) stamp(raster.pen, fillAt(drawing, i));
			else if (stroke) paintStroke(raster.pen, stroke);
			raster.upTo = i + 1;
		}
		return raster.pen;
	}

	/** The fill at `index` of `drawing`, as kept, or worked out now. */
	function fillAt(drawing: Drawing, index: number): Kept | undefined {
		const known = keptAt(drawing, index);
		if (known) return known;
		const fill = drawing[index];
		const pen = rasterAt(drawing, index);
		if (!fill || !pen) return undefined;
		const x = c(fill.points, 0);
		const y = c(fill.points, 1);
		const pixels = pen.getImageData(0, 0, SIDE, SIDE).data;
		const area = fillRegion(pixels, x, y, colorsOf(drawing.slice(0, index)));
		const outline = area ? pathOf(area) : null;
		const color = colorOf(fill);
		const made: Kept = {
			basis: drawing,
			x,
			y,
			ink: fill.ink,
			color,
			rgb: rgbOf(color),
			area,
			outline,
		};
		kept.set(index, made);
		return made;
	}

	return {
		paint(pen, drawing, index) {
			const fill = fillAt(drawing, index);
			if (!fill?.outline) return;
			pen.fillStyle = fill.color;
			pen.fill(fill.outline);
		},
		clear() {
			kept.clear();
			if (raster) raster.pen.canvas.width = 0;
			raster = null;
		},
	};
}

/**
 * `area`'s outline as a path, made from its data as one string: a canvas reads that at once, where
 * a call for each of an outline's thousands of points takes it many times as long.
 */
function pathOf(area: Area): Path2D {
	const parts: string[] = [];
	// A thousandth of a unit, far under a screen's pixel, keeps the string short.
	const n = (value: number): number => Math.round(value * 1000) / 1000;
	traceOutline(area, {
		moveTo: (x, y) => parts.push(`M${n(x)} ${n(y)}`),
		lineTo: (x, y) => parts.push(`L${n(x)} ${n(y)}`),
		closePath: () => parts.push('Z'),
	});
	return new Path2D(parts.join(''));
}

/** A fill on the raster, its pixels as it leaves them (`recolor`). */
function stamp(pen: CanvasRenderingContext2D, fill: Kept | undefined): void {
	const area = fill?.area;
	if (!fill || !area) return;
	const box = pen.getImageData(area.left, area.top, area.width, area.height);
	recolor(box.data, area, fill.rgb);
	pen.putImageData(box, area.left, area.top);
}
