// Picks the control a d-pad press moves the focus to, from where the controls are on screen.

/** A box on screen, in CSS pixels from the viewport's top left. A DOMRect is one. */
export interface Rect {
	readonly left: number;
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
}

export type Direction = 'up' | 'down' | 'left' | 'right';

// Layouts in fractional pixels can push two neighbors a little into each other, or set two
// controls of one row a little apart.
const TOLERANCE_PX = 1;

// How much more a step across the direction costs than a step along it, so that a control nearly
// in line beats a nearer one far off to the side.
const ACROSS_WEIGHT = 2;

/**
 * The index of the candidate that a press in `direction` moves to from `from`, or undefined when
 * none lies that way. A candidate lies that way when it starts past `from`'s edge on that side.
 * Those in line with `from`, sharing some of its height for left and right or some of its width for
 * up and down, come before the rest. Within each group the nearest wins: the gap between the two,
 * plus twice how far apart their centers are across the direction. A tie goes to the first.
 */
export function nearestInDirection(
	from: Rect,
	candidates: readonly Rect[],
	direction: Direction,
): number | undefined {
	let best: { index: number; inLine: boolean; distance: number } | undefined;
	candidates.forEach((rect, index) => {
		const gap = gapTo(from, rect, direction);
		if (gap < -TOLERANCE_PX) return;
		const inLine = overlapsAcross(from, rect, direction);
		const distance = Math.max(gap, 0) + ACROSS_WEIGHT * offsetAcross(from, rect, direction);
		if (
			best === undefined ||
			(inLine && !best.inLine) ||
			(inLine === best.inLine && distance < best.distance)
		) {
			best = { index, inLine, distance };
		}
	});
	return best?.index;
}

/**
 * The index of the candidate that a press in `direction` lands on when no control has the focus,
 * or undefined when none is that way: the one nearest the viewport's opposite edge, so that down
 * lands on the topmost control and right on the leftmost. A tie goes to the one nearest that
 * edge's middle, then to the first.
 */
export function firstInDirection(
	viewport: Rect,
	candidates: readonly Rect[],
	direction: Direction,
): number | undefined {
	const edge = oppositeEdge(viewport, direction);
	let best: { index: number; gap: number; offset: number } | undefined;
	candidates.forEach((rect, index) => {
		const gap = gapTo(edge, rect, direction);
		if (gap < -TOLERANCE_PX) return;
		const offset = offsetAcross(edge, rect, direction);
		if (
			best === undefined ||
			gap < best.gap - TOLERANCE_PX ||
			(gap <= best.gap + TOLERANCE_PX && offset < best.offset)
		) {
			best = { index, gap, offset };
		}
	});
	return best?.index;
}

/** The viewport's edge opposite the direction, as a box with no depth. */
function oppositeEdge(viewport: Rect, direction: Direction): Rect {
	switch (direction) {
		case 'down':
			return { ...viewport, bottom: viewport.top };
		case 'up':
			return { ...viewport, top: viewport.bottom };
		case 'right':
			return { ...viewport, right: viewport.left };
		case 'left':
			return { ...viewport, left: viewport.right };
	}
}

/** How far `to` starts past `from`'s edge in the direction: negative when they overlap. */
function gapTo(from: Rect, to: Rect, direction: Direction): number {
	switch (direction) {
		case 'down':
			return to.top - from.bottom;
		case 'up':
			return from.top - to.bottom;
		case 'right':
			return to.left - from.right;
		case 'left':
			return from.left - to.right;
	}
}

function overlapsAcross(a: Rect, b: Rect, direction: Direction): boolean {
	return isVertical(direction)
		? a.left < b.right && b.left < a.right
		: a.top < b.bottom && b.top < a.bottom;
}

function offsetAcross(a: Rect, b: Rect, direction: Direction): number {
	return isVertical(direction)
		? Math.abs(a.left + a.right - (b.left + b.right)) / 2
		: Math.abs(a.top + a.bottom - (b.top + b.bottom)) / 2;
}

function isVertical(direction: Direction): boolean {
	return direction === 'up' || direction === 'down';
}
