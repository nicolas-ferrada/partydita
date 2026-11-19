// The walkable ground as a grid of square cells, blocked wherever an obstacle stands, and the paths
// across it: A* over the cells, then straightened wherever a straight line keeps to free cells.

export interface Point {
	readonly x: number;
	readonly z: number;
}

/** The walkable rectangle, in metres. */
export interface Bounds {
	readonly x0: number;
	readonly x1: number;
	readonly z0: number;
	readonly z1: number;
}

/**
 * What an obstacle covers on the ground: a circle, a rectangle by its half sizes, a curved band,
 * round at its ends: the ground within `half` of the arc `r` round (x, z), `sweep` degrees to either
 * side of `middle` degrees, as a shot's azimuth counts them (0 toward +x, 90 toward +z); or what
 * any of its `parts` covers.
 */
export type Obstacle =
	| { readonly kind: 'circle'; readonly x: number; readonly z: number; readonly r: number }
	| {
			readonly kind: 'rect';
			readonly x: number;
			readonly z: number;
			readonly hx: number;
			readonly hz: number;
	  }
	| {
			readonly kind: 'arc';
			readonly x: number;
			readonly z: number;
			readonly r: number;
			readonly half: number;
			readonly middle: number;
			readonly sweep: number;
	  }
	| { readonly kind: 'union'; readonly parts: readonly Obstacle[] };

const DEG = Math.PI / 180;

/** How far (x, z) stands from the curved band `o`: negative within it. */
export function fromArc(o: Extract<Obstacle, { kind: 'arc' }>, x: number, z: number): number {
	const dx = x - o.x;
	const dz = z - o.z;
	// How far round from its middle, the short way.
	const turn = Math.atan2(dz, dx) - o.middle * DEG;
	const off = Math.atan2(Math.sin(turn), Math.cos(turn));
	if (Math.abs(off) <= o.sweep * DEG) return Math.abs(Math.hypot(dx, dz) - o.r) - o.half;
	// Past an end, from that end of its middle line.
	const end = (o.middle + Math.sign(off) * o.sweep) * DEG;
	return Math.hypot(dx - o.r * Math.cos(end), dz - o.r * Math.sin(end)) - o.half;
}

export interface NavGrid {
	readonly bounds: Bounds;
	/** How wide each cell is, in metres. */
	readonly cell: number;
	/** Whether (x, z) is within the bounds and on a free cell. */
	isFree(x: number, z: number): boolean;
	/** (x, z) itself when it's free, or else the middle of the free cell nearest to it. */
	nearestFree(x: number, z: number): Point;
	/**
	 * Whether the straight line from `a` to `b` crosses only free cells. Passing exactly through a
	 * corner counts as crossing both cells beside it, so a line never squeezes between two blocked
	 * cells that only touch at a corner.
	 */
	lineFree(a: Point, b: Point): boolean;
	/**
	 * The waypoints from `from` to `to`, the last one being `to`: a straight line where one keeps to
	 * free cells, else the corners of the shortest way around. Empty when no path gets there, or
	 * when `to` isn't free.
	 */
	findPath(from: Point, to: Point): Point[];
	/**
	 * Blocks the ground `obstacles` take up as well, as the grid's own obstacles block theirs, in
	 * place of those it was given before: none leaves the grid's own alone. Whoever stands there
	 * already steps out as they next move.
	 */
	setExtra(obstacles: readonly Obstacle[]): void;
	/**
	 * The same ground as whoever strolls on their own keeps to: off what the grid's `keepOff` takes
	 * up too, and around it as around what stands in the way. It shares this grid's cells, the
	 * extra ones included, and its own `strolling` is itself.
	 */
	readonly strolling: NavGrid;
}

const DIAGONAL = Math.SQRT2;

/**
 * What a cell is besides free, 0: kept off only by whoever strolls, or blocked. A grid's queries
 * take a cell at or past their own stop as blocked.
 */
const KEPT_OFF = 1;
const BLOCKED = 2;

/** Whether (x, z) is inside the obstacle grown by `clearance` on every side. */
function covers(o: Obstacle, x: number, z: number, clearance: number): boolean {
	if (o.kind === 'circle') return Math.hypot(x - o.x, z - o.z) < o.r + clearance;
	if (o.kind === 'arc') return fromArc(o, x, z) < clearance;
	if (o.kind === 'union') return o.parts.some((part) => covers(part, x, z, clearance));
	const dx = Math.abs(x - o.x) - o.hx;
	const dz = Math.abs(z - o.z) - o.hz;
	// How far from it, negative within it, and past a corner from the corner itself, so that the
	// clearance rounds its corners as it does a circle's.
	return (dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz)) < clearance;
}

/** A box round the ground `o` covers, grown by `grow` on every side. */
function boxAround(o: Obstacle, grow: number): Bounds {
	if (o.kind === 'union') {
		const boxes = o.parts.map((part) => boxAround(part, grow));
		return {
			x0: Math.min(...boxes.map((b) => b.x0)),
			x1: Math.max(...boxes.map((b) => b.x1)),
			z0: Math.min(...boxes.map((b) => b.z0)),
			z1: Math.max(...boxes.map((b) => b.z1)),
		};
	}
	// An arc's, round its whole circle.
	const hx = (o.kind === 'rect' ? o.hx : o.kind === 'arc' ? o.r + o.half : o.r) + grow;
	const hz = (o.kind === 'rect' ? o.hz : o.kind === 'arc' ? o.r + o.half : o.r) + grow;
	return { x0: o.x - hx, x1: o.x + hx, z0: o.z - hz, z1: o.z + hz };
}

/** A binary min-heap of cells, ordered by a score that the search keeps in `score`. */
function createHeap(score: Float64Array) {
	const items: number[] = [];
	const less = (a: number, b: number): boolean =>
		(score[items[a] ?? 0] ?? 0) < (score[items[b] ?? 0] ?? 0);
	const swap = (a: number, b: number): void => {
		const t = items[a] ?? 0;
		items[a] = items[b] ?? 0;
		items[b] = t;
	};
	return {
		get size() {
			return items.length;
		},
		push(cell: number): void {
			items.push(cell);
			for (let i = items.length - 1; i > 0;) {
				const parent = (i - 1) >> 1;
				if (!less(i, parent)) break;
				swap(i, parent);
				i = parent;
			}
		},
		pop(): number {
			const top = items[0] ?? -1;
			const last = items.pop();
			if (items.length > 0 && last !== undefined) {
				items[0] = last;
				for (let i = 0; ;) {
					const l = i * 2 + 1;
					const r = l + 1;
					let m = i;
					if (l < items.length && less(l, m)) m = l;
					if (r < items.length && less(r, m)) m = r;
					if (m === i) break;
					swap(i, m);
					i = m;
				}
			}
			return top;
		},
	};
}

/**
 * The grid over `bounds` in cells `cell` metres wide. A cell is blocked when its middle lies within
 * `clearance` of an obstacle, so whatever walks its free cells keeps that far from every one. The
 * cells under the `open` spots stay free whatever stands near: a seat stands closer to its table
 * than walking keeps, and its cell's middle can stand closer still, so a walk there ends on it.
 * Those within `clearance` of what `keepOff` covers are free too, but for whoever strolls
 * (`strolling`): a stroll keeps off the tables' seats, and a walk to sit in one goes in.
 */
export function createNavGrid(
	bounds: Bounds,
	obstacles: readonly Obstacle[],
	clearance: number,
	cell: number,
	open: readonly Point[] = [],
	keepOff: readonly Obstacle[] = [],
): NavGrid {
	const columns = Math.ceil((bounds.x1 - bounds.x0) / cell);
	const rows = Math.ceil((bounds.z1 - bounds.z0) / cell);
	const blocked = new Uint8Array(columns * rows);
	const centerX = (i: number): number => bounds.x0 + (i + 0.5) * cell;
	const centerZ = (j: number): number => bounds.z0 + (j + 0.5) * cell;
	// The cells under the open spots, which no obstacle blocks.
	const opened = new Uint8Array(blocked.length);
	for (const { x, z } of open) {
		const i = Math.floor((x - bounds.x0) / cell);
		const j = Math.floor((z - bounds.z0) / cell);
		if (i >= 0 && j >= 0 && i < columns && j < rows) opened[j * columns + i] = 1;
	}
	/** Whether cell `c` may be set to `value`: never further back, nor an open one to blocked. */
	const takes = (c: number, value: number): boolean =>
		(blocked[c] ?? BLOCKED) < value && (value !== BLOCKED || opened[c] === 0);
	/** Sets the cells `some` cover to `value`, as `takes` lets it. */
	const mark = (some: readonly Obstacle[], value: number): void => {
		// Each looks only at the cells in the box round it: the rest are too far for it to cover.
		for (const o of some) {
			const box = boxAround(o, clearance);
			const i0 = Math.max(0, Math.floor((box.x0 - bounds.x0) / cell));
			const i1 = Math.min(columns - 1, Math.floor((box.x1 - bounds.x0) / cell));
			const j0 = Math.max(0, Math.floor((box.z0 - bounds.z0) / cell));
			const j1 = Math.min(rows - 1, Math.floor((box.z1 - bounds.z0) / cell));
			for (let j = j0; j <= j1; j++) {
				for (let i = i0; i <= i1; i++) {
					const c = j * columns + i;
					if (takes(c, value) && covers(o, centerX(i), centerZ(j), clearance)) blocked[c] = value;
				}
			}
		}
	};
	// Those past the far bounds, then what the grid's own obstacles block, then what it keeps
	// strollers off.
	for (let j = 0; j < rows; j++) {
		for (let i = 0; i < columns; i++) {
			const c = j * columns + i;
			if ((centerX(i) > bounds.x1 || centerZ(j) > bounds.z1) && takes(c, BLOCKED))
				blocked[c] = BLOCKED;
		}
	}
	mark(obstacles, BLOCKED);
	mark(keepOff, KEPT_OFF);
	// The grid's own, which the extra ones are added to.
	const own = blocked.slice();
	const setExtra = (extra: readonly Obstacle[]): void => {
		blocked.set(own);
		mark(extra, BLOCKED);
	};

	const column = (x: number): number =>
		Math.min(columns - 1, Math.max(0, Math.floor((x - bounds.x0) / cell)));
	const row = (z: number): number =>
		Math.min(rows - 1, Math.max(0, Math.floor((z - bounds.z0) / cell)));
	const isBlocked = (i: number, j: number, stop: number): boolean =>
		i < 0 || j < 0 || i >= columns || j >= rows || (blocked[j * columns + i] ?? BLOCKED) >= stop;
	const inBounds = (x: number, z: number): boolean =>
		x >= bounds.x0 && x <= bounds.x1 && z >= bounds.z0 && z <= bounds.z1;
	const isFree = (x: number, z: number, stop: number): boolean =>
		inBounds(x, z) && !isBlocked(column(x), row(z), stop);
	const center = (c: number): Point => ({
		x: centerX(c % columns),
		z: centerZ(Math.floor(c / columns)),
	});

	const lineFree = (a: Point, b: Point, stop: number): boolean => {
		if (!isFree(a.x, a.z, stop) || !isFree(b.x, b.z, stop)) return false;
		let i = column(a.x);
		let j = row(a.z);
		const ti = column(b.x);
		const tj = row(b.z);
		const dx = b.x - a.x;
		const dz = b.z - a.z;
		const si = Math.sign(dx);
		const sj = Math.sign(dz);
		// How far along the line, from 0 at a to 1 at b, it crosses the next column and row.
		const stepX = si === 0 ? Infinity : cell / Math.abs(dx);
		const stepZ = sj === 0 ? Infinity : cell / Math.abs(dz);
		let nextX = si === 0 ? Infinity : (bounds.x0 + (i + (si > 0 ? 1 : 0)) * cell - a.x) / dx;
		let nextZ = sj === 0 ? Infinity : (bounds.z0 + (j + (sj > 0 ? 1 : 0)) * cell - a.z) / dz;
		const EPS = 1e-9;
		for (let n = Math.abs(ti - i) + Math.abs(tj - j); n > 0 && (i !== ti || j !== tj); n--) {
			if (nextX < nextZ - EPS) {
				i += si;
				nextX += stepX;
			} else if (nextZ < nextX - EPS) {
				j += sj;
				nextZ += stepZ;
			} else {
				// Through a corner: both cells beside it count as crossed.
				if (isBlocked(i + si, j, stop) || isBlocked(i, j + sj, stop)) return false;
				i += si;
				j += sj;
				nextX += stepX;
				nextZ += stepZ;
				n--;
			}
			if (isBlocked(i, j, stop)) return false;
		}
		return true;
	};

	const nearestFree = (x: number, z: number, stop: number): Point => {
		const cx = Math.min(bounds.x1, Math.max(bounds.x0, x));
		const cz = Math.min(bounds.z1, Math.max(bounds.z0, z));
		if (isFree(cx, cz, stop)) return { x: cx, z: cz };
		let best = -1;
		let bestDistance = Infinity;
		for (let c = 0; c < blocked.length; c++) {
			if ((blocked[c] ?? BLOCKED) >= stop) continue;
			const p = center(c);
			const d = Math.hypot(p.x - x, p.z - z);
			if (d < bestDistance) {
				bestDistance = d;
				best = c;
			}
		}
		return best < 0 ? { x: cx, z: cz } : center(best);
	};

	// The search's working memory, kept with the grid rather than allocated for every search.
	const cost = new Float64Array(blocked.length);
	const score = new Float64Array(blocked.length);
	const came = new Int32Array(blocked.length);
	const closed = new Uint8Array(blocked.length);

	/** The cells from the one after `s` to `t`, or null when `t` can't be reached. */
	const search = (s: number, t: number, stop: number): number[] | null => {
		cost.fill(Infinity);
		came.fill(-1);
		closed.fill(0);
		const ti = t % columns;
		const tj = Math.floor(t / columns);
		// The octile distance: exact on an open grid, so the first path found is a shortest one.
		const guess = (c: number): number => {
			const di = Math.abs((c % columns) - ti);
			const dj = Math.abs(Math.floor(c / columns) - tj);
			return Math.max(di, dj) + (DIAGONAL - 1) * Math.min(di, dj);
		};
		const open = createHeap(score);
		cost[s] = 0;
		score[s] = guess(s);
		open.push(s);
		while (open.size > 0) {
			const c = open.pop();
			if (c === t) break;
			if (closed[c] === 1) continue;
			closed[c] = 1;
			const ci = c % columns;
			const cj = Math.floor(c / columns);
			for (let dj = -1; dj <= 1; dj++) {
				for (let di = -1; di <= 1; di++) {
					if (di === 0 && dj === 0) continue;
					const ni = ci + di;
					const nj = cj + dj;
					if (isBlocked(ni, nj, stop)) continue;
					// No cutting a corner: a diagonal step needs both cells beside it free.
					if (
						di !== 0 &&
						dj !== 0 &&
						(isBlocked(ci + di, cj, stop) || isBlocked(ci, cj + dj, stop))
					)
						continue;
					const n = nj * columns + ni;
					if (closed[n] === 1) continue;
					const g = (cost[c] ?? Infinity) + (di !== 0 && dj !== 0 ? DIAGONAL : 1);
					if (g < (cost[n] ?? Infinity)) {
						cost[n] = g;
						score[n] = g + guess(n);
						came[n] = c;
						open.push(n);
					}
				}
			}
		}
		if (came[t] === -1 && s !== t) return null;
		const cells: number[] = [];
		for (let c = t; c !== s && c !== -1; c = came[c] ?? -1) cells.push(c);
		return cells.reverse();
	};

	const findPath = (from: Point, to: Point, stop: number): Point[] => {
		if (!isFree(to.x, to.z, stop)) return [];
		if (lineFree(from, to, stop)) return [to];
		const cells = search(
			row(from.z) * columns + column(from.x),
			row(to.z) * columns + column(to.x),
			stop,
		);
		if (!cells) return [];
		const corners = cells.map(center);
		corners[corners.length - 1] = to;
		// Straightened: from each point, on to the furthest corner a straight line reaches.
		const path: Point[] = [];
		let at = from;
		for (let k = 0; k < corners.length;) {
			let far = k;
			while (far + 1 < corners.length && lineFree(at, corners[far + 1] ?? at, stop)) far++;
			const next = corners[far] ?? to;
			path.push(next);
			at = next;
			k = far + 1;
		}
		return path;
	};

	/** The grid as one whose queries take a cell at or past `stop` as blocked. */
	const queries = (stop: number): Omit<NavGrid, 'strolling'> => ({
		bounds,
		cell,
		isFree: (x: number, z: number) => isFree(x, z, stop),
		nearestFree: (x: number, z: number) => nearestFree(x, z, stop),
		lineFree: (a: Point, b: Point) => lineFree(a, b, stop),
		findPath: (from: Point, to: Point) => findPath(from, to, stop),
		setExtra,
	});
	const strolling: NavGrid = {
		...queries(KEPT_OFF),
		get strolling() {
			return strolling;
		},
	};
	return { ...queries(BLOCKED), strolling };
}
