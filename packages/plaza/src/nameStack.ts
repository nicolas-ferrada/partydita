// Where the names of those at a table go so that none covers another: each where it hangs if it
// fits there, or else moved across as far as keeps it over the spot it hangs from, or raised onto
// the names under it, within the part of the screen that shows them; and where they don't all fit
// so, the longest cut short, as little as lets them. Twelve seated in a row stand closer on a phone
// than their names are wide. Each keeps where it was while that still fits, so that the names of
// those seated hold still as someone sits down beside them or walks by.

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
 * Each of `tags` placed as it fits, none wider than `widest`: where `was` placed it, as it was while
 * that still fits, or lower where that's clearly free; else as low as it fits, and there as near its
 * spot as it fits; and whether every one fits under the space's top.
 */
function layout(
	tags: readonly NameTag[],
	space: NameSpace,
	was: ReadonlyMap<number, Placed>,
	widest: number,
): { readonly placed: Map<number, Placed>; readonly fits: boolean } {
	// The boxes of the names placed so far, by key.
	const boxes = new Map<number, Box>();
	const placed = new Map<number, Placed>();
	let all = true;
	const step = space.height + NAME_GAP;
	const row = (raised: number): number => Math.round(raised / step);

	/** Where `tag` may go among the other names placed so far, and how to put it there. */
	const room = (tag: NameTag) => {
		const width = Math.min(tag.width, widest);
		const half = width / 2;
		const others = [...boxes].filter(([key]) => key !== tag.key).map(([, box]) => box);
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
				others.every(
					(other) =>
						other.right + NAME_GAP + slack <= box.left + ROUNDING ||
						box.right + NAME_GAP + slack <= other.left + ROUNDING ||
						other.bottom + NAME_GAP <= box.top + ROUNDING ||
						box.bottom + NAME_GAP <= other.top + ROUNDING,
				)
			);
		};
		const bottoms = [tag.y, ...others.map((b) => b.top - NAME_GAP)]
			.filter((b) => b <= tag.y)
			.sort((a, b) => b - a);
		/** Where it may go across at a height: `near`, and a gap from each other name either side. */
		const across = (slack: number, near: number): number[] =>
			[
				near,
				...others.flatMap((b) => [
					b.right + NAME_GAP + slack + half,
					b.left - NAME_GAP - slack - half,
				]),
			]
				.filter((x) => x >= low - ROUNDING && x <= high + ROUNDING)
				.sort((a, b) => Math.abs(a - near) - Math.abs(b - near));
		/** The lowest place it fits with `slack` to spare across, there nearest its spot. */
		const lowest = (slack: number): Spot | null => {
			const tries = across(slack, ideal);
			for (const bottom of bottoms) {
				const x = tries.find((t) => fits({ x: t, bottom }, slack));
				if (x !== undefined) return { x, bottom };
			}
			return null;
		};
		/** The place it fits in nearest where `last` put it, in the row it was in. */
		const nearest = (last: Placed): Spot | null => {
			const near = within(tag.x + last.across);
			const tries = across(0, near);
			let best: Spot | null = null;
			let off = Infinity;
			for (const bottom of bottoms) {
				if (row(tag.y - bottom) !== row(last.raised)) continue;
				const x = tries.find((t) => fits({ x: t, bottom }, 0));
				if (x === undefined) continue;
				const away = Math.hypot(x - near, tag.y - bottom - last.raised);
				if (away < off) {
					best = { x, bottom };
					off = away;
				}
			}
			return best;
		};
		/** Over every name placed that it would cover across, at `ideal`. */
		const over = (): Spot => ({
			x: ideal,
			bottom: Math.min(
				tag.y,
				...others
					.filter((b) => b.left < ideal + half + NAME_GAP && ideal - half < b.right + NAME_GAP)
					.map((b) => b.top - NAME_GAP),
			),
		});
		const put = (at: Spot): void => {
			boxes.set(tag.key, boxAt(at));
			placed.set(tag.key, {
				x: at.x,
				y: at.bottom,
				raised: tag.y - at.bottom,
				across: at.x - tag.x,
				width,
			});
		};
		return { lowest, nearest, over, put };
	};

	const fromLeft = (a: NameTag, b: NameTag): number => a.x - b.x || a.key - b.key;
	// Those placed before, where they were: each after the names under it, which it may rest on,
	// and those whose spots hold still before those whose spots move, such as someone walking by
	// or sitting down, so that the one moving is the one that gives way.
	const held = tags.flatMap((tag) => {
		const last = was.get(tag.key);
		if (!last) return [];
		const x = tag.x + last.across;
		const half = last.width / 2;
		const bottom = tag.y - last.raised;
		const moved = Math.hypot(last.x - last.across - tag.x, last.y + last.raised - tag.y);
		return [{ tag, last, left: x - half, right: x + half, bottom, moved, under: 0 }];
	});
	// How many names stand under each, one over another, each half a row or more lower.
	held.sort((a, b) => b.bottom - a.bottom);
	held.forEach((name, i) => {
		for (const below of held.slice(0, i))
			if (
				below.bottom - name.bottom >= step / 2 &&
				below.left < name.right + NAME_GAP &&
				name.left < below.right + NAME_GAP
			)
				name.under = Math.max(name.under, below.under + 1);
	});
	held.sort((a, b) => a.under - b.under || a.moved - b.moved || fromLeft(a.tag, b.tag));
	// First, each keeps where it was, in the row it was in, as near as it fits to as far across as
	// it was, before any other moves in.
	const moving = tags.filter((tag) => !was.has(tag.key));
	for (const { tag, last } of held) {
		const { nearest, put } = room(tag);
		const kept = nearest(last);
		if (kept) put(kept);
		else moving.push(tag);
	}
	// Then, the lowest first, each moves down where a lower place is clearly free of all of those:
	// one moving down a row ahead of another that keeps its place there would push that one up.
	for (const { tag } of held) {
		const now = placed.get(tag.key);
		if (!now || row(now.raised) === 0) continue;
		const { lowest, put } = room(tag);
		const clearer = lowest(SETTLE);
		if (clearer && row(tag.y - clearer.bottom) < row(now.raised)) put(clearer);
	}
	// Then the rest around them, those new and those whose place was taken, from left to right, so
	// that they fill each height as a row.
	for (const tag of moving.sort(fromLeft)) {
		const { lowest, over, put } = room(tag);
		let at = lowest(SLACK) ?? lowest(0);
		if (!at) {
			// No room under the space's top: over every name it would cover.
			all = false;
			at = over();
		}
		put(at);
	}
	return { placed, fits: all };
}

/**
 * Where each of `tags` goes so that none covers another, within `space`: as low as it fits, and
 * there as near the spot it hangs from as it fits, never further than keeps it over that spot.
 * Where they don't all fit whole under the space's top, the longest are cut short to the widest
 * that lets them, SHORTEST at the least. Where `was` placed one last, it stays as it was while that
 * still fits, before any other moves in, and moves down only once a lower place is clearly free of
 * the others; but where only that keeps them from fitting whole, they're placed afresh.
 */
export function stackNames(
	tags: readonly NameTag[],
	space: NameSpace,
	was: ReadonlyMap<number, Placed> = new Map(),
): Map<number, Placed> {
	const whole = layout(tags, space, was, Infinity);
	if (whole.fits) return whole.placed;
	// Where they were may hold some where only names cut short fit, as after a squeeze: placed afresh
	// rather than cut short.
	if (was.size > 0) {
		const afresh = layout(tags, space, new Map(), Infinity);
		if (afresh.fits) return afresh.placed;
	}
	const kept = cutShort(tags, space, was);
	// Where they were may also hold them cut far shorter than placing them afresh would, as after
	// their spots were squeezed together and spread out again: then placed afresh, once clearly
	// wider, so that they don't move for a pixel or two.
	if (was.size > 0) {
		const afresh = cutShort(tags, space, new Map());
		if (afresh.widest > kept.widest + SETTLE) return afresh.placed;
	}
	return kept.placed;
}

/**
 * `tags` placed with the longest cut short to the widest that lets them all fit, SHORTEST at the
 * least, from where `was` placed them, and that widest.
 */
function cutShort(
	tags: readonly NameTag[],
	space: NameSpace,
	was: ReadonlyMap<number, Placed>,
): { readonly placed: Map<number, Placed>; readonly widest: number } {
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
	return { placed: best ?? layout(tags, space, was, SHORTEST).placed, widest: fitting };
}
