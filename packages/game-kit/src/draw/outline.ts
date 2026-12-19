// A fill's area as a shape a canvas fills at any size (`fills.ts`): its outline, traced by marching
// squares between the centers of the square's raster's pixels, so that shown bigger it follows a
// line's edge rather than the raster's steps. Where the fill covers a line's soft edge, how much of
// the pixel it covers, and the way the edge runs there, say how far across it the line's edge falls;
// the outline goes there, and on by `OUTLINE_REACH`, the same everywhere. Each piece of the area is
// one closed line around it, and each hole in it another, the other way round, so that a canvas
// filling it as one path paints the area and not the holes, and has only the edge to work through.
import { SIDE } from './drawing';
import type { Region } from './flood';

/**
 * How far past the line's edge the outline reaches, in units, under the line: enough that no light
 * hairline shows between the fill and the line on a computer's screen, and little enough that the
 * line keeps its width. The same everywhere along the edge, wherever it falls in a pixel, so the
 * edge stays as straight as the line's. Under half a unit.
 */
export const OUTLINE_REACH = 0.25;

/** What a shape is traced on: a path, or a test's recorder. */
export interface Tracer {
	moveTo(x: number, y: number): void;
	lineTo(x: number, y: number): void;
	closePath(): void;
}

/**
 * How far inside a straight edge the center of a pixel is, in units, given how much of the pixel
 * is inside, `share`, 0 to 1, and the way into it, `nx`, `ny`, a unit long: the area of a square cut
 * by a line, turned around. Across the edge it's no straight line from one pixel to the next unless
 * the edge runs along the rows or the columns; taken as one, a slanted edge comes out wavy.
 */
export function depthOf(share: number, nx: number, ny: number): number {
	let a = Math.abs(nx);
	let b = Math.abs(ny);
	if (a === 0 || b === 0) return share - 0.5;
	if (a < b) [a, b] = [b, a];
	// The corner's triangle, where only a corner of the pixel is on the one side.
	const corner = (0.5 * b) / a;
	if (share < corner) return Math.sqrt(2 * a * b * share) - 0.5 * (a + b);
	if (share > 1 - corner) return 0.5 * (a + b) - Math.sqrt(2 * a * b * (1 - share));
	return (share - 0.5) * a;
}

/**
 * How far each pixel of `region`'s box is inside its outline, in units, from its center: positive
 * in, negative out, `reach` further than the fill's own edge. Where the fill covers a pixel in part,
 * that's from how much it covers and the way the edge runs there, from how much it covers its
 * neighbors; beside it, a whole or a clear pixel is as far from that edge as its center is, and at
 * least half a unit; any other, half a unit.
 */
function depthsOf(region: Region, reach: number): Float32Array {
	const { width, height, cover } = region;
	const shareAt = (x: number, y: number): number =>
		x < 0 || y < 0 || x >= width || y >= height ? 0 : (cover[y * width + x] ?? 0) / 255;
	const depths = new Float32Array(width * height).fill(-0.5 + reach);
	for (let i = 0; i < cover.length; i++) if (cover[i] === 255) depths[i] = 0.5 + reach;
	// Beside a pixel covered in part, how far a whole or clear one is from its edge, the least of
	// them for a whole one and the most for a clear one, or none for one beside none.
	const beside = new Map<number, number>();
	const side = Math.SQRT2;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const i = y * width + x;
			const byte = cover[i] ?? 0;
			if (byte === 0 || byte === 255) continue;
			const share = byte / 255;
			const right = shareAt(x + 1, y - 1) + side * shareAt(x + 1, y) + shareAt(x + 1, y + 1);
			const left = shareAt(x - 1, y - 1) + side * shareAt(x - 1, y) + shareAt(x - 1, y + 1);
			const down = shareAt(x - 1, y + 1) + side * shareAt(x, y + 1) + shareAt(x + 1, y + 1);
			const up = shareAt(x - 1, y - 1) + side * shareAt(x, y - 1) + shareAt(x + 1, y - 1);
			const length = Math.hypot(right - left, down - up);
			const nx = length > 0 ? (right - left) / length : 0;
			const ny = length > 0 ? (down - up) / length : 0;
			const depth = depthOf(share, nx, ny) + reach;
			depths[i] = depth;
			// Its neighbors' centers, a unit off along a row or a column, are that much further in.
			for (const [dx, dy, ok] of [
				[-1, 0, x > 0],
				[1, 0, x < width - 1],
				[0, -1, y > 0],
				[0, 1, y < height - 1],
			] as const) {
				if (!ok) continue;
				const n = i + dy * width + dx;
				const theirs = cover[n] ?? 0;
				if (theirs !== 0 && theirs !== 255) continue;
				const there = depth + dx * nx + dy * ny;
				const known = beside.get(n);
				const whole = theirs === 255;
				beside.set(
					n,
					known === undefined ? there : whole ? Math.min(known, there) : Math.max(known, there),
				);
			}
		}
	}
	for (const [n, there] of beside) {
		const least = depths[n] ?? 0;
		depths[n] = (cover[n] ?? 0) === 255 ? Math.max(there, least) : Math.min(there, least);
	}
	return depths;
}

/**
 * `region`'s outline, in units: one closed line around each piece of it, the inside on its right as
 * it goes, so that a hole's goes the other way round.
 */
export function traceOutline(region: Region, tracer: Tracer, reach: number = OUTLINE_REACH): void {
	const { left, top, width, height } = region;
	const depths = depthsOf(region, reach);
	const out = -0.5 + reach;
	// How far in each pixel's center is, for the box and two pixels more around it: past the
	// square's own edge, the first as far as the edge's pixel, so that a fill there reaches past it,
	// and past the box, out.
	const gx = left - 2;
	const gy = top - 2;
	const gw = width + 4;
	const gh = height + 4;
	const grid = new Float32Array(gw * gh).fill(out);
	for (let y = 0; y < height; y++) {
		const row = (y + 2) * gw + 2;
		grid.set(depths.subarray(y * width, (y + 1) * width), row);
		if (left === 0) grid[row - 1] = depths[y * width] ?? out;
		if (left + width === SIDE) grid[row + width] = depths[(y + 1) * width - 1] ?? out;
	}
	if (top === 0) grid.copyWithin(gw, 2 * gw, 3 * gw);
	if (top + height === SIDE)
		grid.copyWithin((height + 2) * gw, (height + 1) * gw, (height + 2) * gw);
	// A side between two centers is known by the first's place, twice over, and one more for the
	// side going down from it rather than right. Each square between four centers joins where the
	// edge crosses its sides, two by two: `next` is where the edge goes from each, round the inside.
	const next = new Int32Array(gw * gh * 2).fill(-1);
	const starts: number[] = [];
	const walk: number[] = [];
	for (let j = 0; j < gh - 1; j++) {
		for (let i = 0; i < gw - 1; i++) {
			const k = j * gw + i;
			const inA = (grid[k] ?? out) > 0;
			const inB = (grid[k + 1] ?? out) > 0;
			const inC = (grid[k + gw + 1] ?? out) > 0;
			const inD = (grid[k + gw] ?? out) > 0;
			if (inA === inB && inB === inC && inC === inD) continue;
			// Round the square from its top left corner, -1 for a corner inside, a side for a crossing;
			// the edge goes from each crossing to the next straight after it.
			walk.length = 0;
			if (inA) walk.push(-1);
			if (inA !== inB) walk.push(k * 2);
			if (inB) walk.push(-1);
			if (inB !== inC) walk.push((k + 1) * 2 + 1);
			if (inC) walk.push(-1);
			if (inC !== inD) walk.push((k + gw) * 2);
			if (inD) walk.push(-1);
			if (inD !== inA) walk.push(k * 2 + 1);
			for (const [n, from] of walk.entries()) {
				const to = walk[(n + 1) % walk.length] ?? -1;
				if (from < 0 || to < 0) continue;
				next[from] = to;
				starts.push(from);
			}
		}
	}
	// Where the edge crosses a side, between the two centers' depths.
	const cross = (sideOf: number): [number, number] => {
		const k = sideOf >> 1;
		const i = k % gw;
		const x = gx + i + 0.5;
		const y = gy + (k - i) / gw + 0.5;
		const from = grid[k] ?? out;
		const down = (sideOf & 1) === 1;
		const to = grid[down ? k + gw : k + 1] ?? out;
		const t = from / (from - to);
		return down ? [x, y + t] : [x + t, y];
	};
	const seen = new Uint8Array(next.length);
	for (const start of starts) {
		if (seen[start]) continue;
		let at = start;
		const [x, y] = cross(at);
		tracer.moveTo(x, y);
		for (;;) {
			seen[at] = 1;
			at = next[at] ?? -1;
			if (at < 0 || seen[at]) break;
			const [nx, ny] = cross(at);
			tracer.lineTo(nx, ny);
		}
		tracer.closePath();
	}
}
