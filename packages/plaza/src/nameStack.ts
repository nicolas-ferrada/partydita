// Where the names of those at a table go so that none covers another: each where it hangs if it
// fits there, or else moved across as far as keeps it over the spot it hangs from, or raised onto
// the names under it, within the part of the screen that shows them; and where they don't all fit
// so, the longest cut short, as little as lets them. Twelve seated in a row stand closer on a phone
// than their names are wide.

/** A name to place: its key, the spot its foot's middle hangs from, and its width, in CSS pixels. */
export interface NameTag {
	readonly key: number;
	readonly x: number;
	readonly y: number;
	readonly width: number;
}

/**
 * Where a name's foot's middle goes, how far over its spot it was raised and across from it it was
 * moved, and how wide it shows, cut short where the names didn't all fit whole, in CSS pixels.
 */
export interface Placed {
	readonly x: number;
	readonly y: number;
	readonly raised: number;
	readonly across: number;
	readonly width: number;
}

/**
 * The part of the screen the names show in, across and from its top, and how tall a name is, in
 * CSS pixels.
 */
export interface NameSpace {
	readonly left: number;
	readonly right: number;
	readonly top: number;
	readonly height: number;
}

/** How far apart names keep, across and up, in CSS pixels. */
export const NAME_GAP = 2;

/** How far over its spot a name keeps at the least, from its side, in CSS pixels. */
const OVER = 8;

/** The least a name is cut short to, in CSS pixels: its first letters and the ellipsis. */
export const SHORTEST = 30;

/**
 * How much room a name leaves across when it's first placed, in CSS pixels, so that those it hangs
 * over can sway a little without it moving; and how much clearer a lower place must be before a
 * name moves down to it, so that it never hops back and forth.
 */
const SLACK = 2;
const SETTLE = 6;

/** How many times the widest a name shows is halved toward what lets every name fit. */
const TRIES = 7;

/**
 * How far past where it may go a place worked out to touch it still counts, in CSS pixels: a name
 * moved to a gap from another, or to the space's top, can land a rounding error short of it.
 */
const ROUNDING = 1e-9;

interface Box {
	readonly left: number;
	readonly right: number;
	readonly top: number;
	readonly bottom: number;
}

interface Spot {
	readonly x: number;
	readonly bottom: number;
}

/**
 * Each of `tags` placed as it fits, none wider than `widest`: as low as it fits, and there as near
 * its spot as it fits; and whether every one fits under the space's top.
 */
function layout(
	tags: readonly NameTag[],
	space: NameSpace,
	was: ReadonlyMap<number, Placed>,
	widest: number,
): { readonly placed: Map<number, Placed>; readonly fits: boolean } {
	const boxes: Box[] = [];
	const placed = new Map<number, Placed>();
	let all = true;
	// From left to right, so that the names fill each height as a row.
	for (const tag of [...tags].sort((a, b) => a.x - b.x || a.key - b.key)) {
		const width = Math.min(tag.width, widest);
		const half = width / 2;
		// Where its middle may go: over its spot, and within the space, which comes first where its
		// spot is too near the space's side for both.
		const reach = Math.max(0, half - Math.min(OVER, half));
		const inSpace = (x: number): number =>
			Math.min(space.right - half, Math.max(space.left + half, x));
		const low = inSpace(tag.x - reach);
		const high = inSpace(tag.x + reach);
		const within = (x: number): number => Math.min(high, Math.max(low, x));
		const ideal = within(tag.x);
		const boxAt = ({ x, bottom }: Spot): Box => ({
			left: x - half,
			right: x + half,
			top: bottom - space.height,
			bottom,
		});
		const fits = (spot: Spot, slack: number): boolean => {
			const box = boxAt(spot);
			return (
				box.top >= space.top - ROUNDING &&
				boxes.every(
					(other) =>
						other.right + NAME_GAP + slack <= box.left + ROUNDING ||
						box.right + NAME_GAP + slack <= other.left + ROUNDING ||
						other.bottom + NAME_GAP <= box.top + ROUNDING ||
						box.bottom + NAME_GAP <= other.top + ROUNDING,
				)
			);
		};
		const bottoms = [tag.y, ...boxes.map((b) => b.top - NAME_GAP)]
			.filter((b) => b <= tag.y)
			.sort((a, b) => b - a);
		/**
		 * The lowest place it fits with `slack` to spare across, there nearest its spot; or given
		 * `only`, the lowest it fits that far across.
		 */
		const lowest = (slack: number, only?: number): Spot | null => {
			const tries = (
				only === undefined
					? [
							ideal,
							...boxes.flatMap((b) => [
								b.right + NAME_GAP + slack + half,
								b.left - NAME_GAP - slack - half,
							]),
						]
					: [only]
			)
				.filter((x) => x >= low - ROUNDING && x <= high + ROUNDING)
				.sort((a, b) => Math.abs(a - ideal) - Math.abs(b - ideal));
			for (const bottom of bottoms) {
				const x = tries.find((t) => fits({ x: t, bottom }, slack));
				if (x !== undefined) return { x, bottom };
			}
			return null;
		};
		let at = lowest(SLACK) ?? lowest(0);
		const last = was.get(tag.key);
		if (last) {
			// As far across as it was, as low as it fits there, while that's the row it was in; lower,
			// only where clearly free.
			const step = space.height + NAME_GAP;
			const row = (raised: number): number => Math.round(raised / step);
			const kept = lowest(0, within(tag.x + last.across));
			const clearer = lowest(SETTLE);
			if (kept && row(tag.y - kept.bottom) === row(last.raised)) at = kept;
			if (clearer && row(tag.y - clearer.bottom) < row(last.raised)) at = clearer;
		}
		if (!at) {
			// No room under the space's top: over every name placed.
			all = false;
			at = { x: ideal, bottom: Math.min(tag.y, ...boxes.map((b) => b.top - NAME_GAP)) };
		}
		boxes.push(boxAt(at));
		placed.set(tag.key, {
			x: at.x,
			y: at.bottom,
			raised: tag.y - at.bottom,
			across: at.x - tag.x,
			width,
		});
	}
	return { placed, fits: all };
}

/**
 * Where each of `tags` goes so that none covers another, within `space`: as low as it fits, and
 * there as near the spot it hangs from as it fits, never further than keeps it over that spot.
 * Where they don't all fit whole under the space's top, the longest are cut short to the widest
 * that lets them, SHORTEST at the least. Where `was` placed one last, it stays as it was while that
 * still fits, and moves down only once a lower place is clearly free.
 */
export function stackNames(
	tags: readonly NameTag[],
	space: NameSpace,
	was: ReadonlyMap<number, Placed> = new Map(),
): Map<number, Placed> {
	const whole = layout(tags, space, was, Infinity);
	if (whole.fits) return whole.placed;
	let fitting = SHORTEST;
	let failing = Math.max(SHORTEST, ...tags.map(({ width }) => width));
	let best: Map<number, Placed> | null = null;
	for (let i = 0; i < TRIES && failing - fitting > 1; i++) {
		const widest = (fitting + failing) / 2;
		const tried = layout(tags, space, was, widest);
		if (tried.fits) {
			fitting = widest;
			best = tried.placed;
		} else failing = widest;
	}
	return best ?? layout(tags, space, was, SHORTEST).placed;
}
