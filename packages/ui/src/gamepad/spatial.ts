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
 * up and down, come before the rest, and one in line that starts past where a nearer one in line
 * ends never wins. Up and down, nor does one in line that starts past where one off to the side
 * ends, if that one is nearer to `from` than it, edge to edge. Within each group the nearest wins:
 * the gap between the two, plus twice how far apart their centers are across the direction. A tie
 * goes to the first.
 */
export function nearestInDirection(
	from: Rect,
	candidates: readonly Rect[],
	direction: Direction,
): number | undefined {
	const lies = (rect: Rect) => liesInDirection(from, rect, direction);
	const inLineAhead = candidates.filter(
		(rect) => lies(rect) && overlapsAcross(from, rect, direction),
	);
	// In a wrap of chips of uneven widths, a chip two rows on can be more nearly in line than any of
	// the next row's: a press would pass over that row, and a whole row could be out of reach.
	const pastAnother = (rect: Rect) =>
		inLineAhead.some(
			(other) =>
				gapTo(from, other, direction) < gapTo(from, rect, direction) &&
				gapTo(other, rect, direction) >= -TOLERANCE_PX,
		);
	// Up and down, controls at the screen's corners, as the plaza's chip and gear over its dock and
	// Play, are in line with each other, and a press between them would pass over everything in the
	// middle, as a notice under the top's row, which nothing would then reach. Along a row, the next
	// one in line still wins, as a header's back button goes to its settings, not to what's under it.
	const offSideAhead = isVertical(direction)
		? candidates.filter((rect) => lies(rect) && !overlapsAcross(from, rect, direction))
		: [];
	const pastNearerOffSide = (rect: Rect) =>
		offSideAhead.some(
			(other) =>
				gapTo(other, rect, direction) >= -TOLERANCE_PX &&
				edgeDistance(from, other) < gapTo(from, rect, direction),
		);
	let best: { index: number; inLine: boolean; distance: number } | undefined;
	candidates.forEach((rect, index) => {
		if (!lies(rect)) return;
		const gap = gapTo(from, rect, direction);
		const inLine = overlapsAcross(from, rect, direction);
		if (inLine && (pastAnother(rect) || pastNearerOffSide(rect))) return;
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

/** Whether `to` lies in `direction` from `from`: it starts past `from`'s edge on that side. */
export function liesInDirection(from: Rect, to: Rect, direction: Direction): boolean {
	return gapTo(from, to, direction) >= -TOLERANCE_PX;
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

/** How far apart two boxes are, from the nearest point of one to the nearest of the other. */
function edgeDistance(a: Rect, b: Rect): number {
	const horizontal = Math.max(b.left - a.right, a.left - b.right, 0);
	const vertical = Math.max(b.top - a.bottom, a.top - b.bottom, 0);
	return Math.hypot(horizontal, vertical);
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
