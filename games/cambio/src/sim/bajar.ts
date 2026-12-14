// Bajar rompiendo ("¡Rompe!"): a ball sits on a tower of rings that turns, and holding smashes it
// down through them. Most rings are coloured and break; some are black, with a coloured gap that
// turns with the tower: smashing into one where it is black breaks the ball, and that is the miss.
// So you hold to break down, let go before the next black ring, and hold again so that the ball
// reaches it through its gap. Holding winds the ball up for a moment before it smashes, so a tap
// breaks nothing: mashing never goes down, and holding on never breaks through two black rings in a
// row, since the tower always brings a black part under the next one if you go on from the gap of
// the last.
// The goal is two black rings broken through; then more come until the time is up, and each one is
// a point (goal.ts). The tower turns faster at higher speeds, and the ball breaks faster. Level 2:
// narrower gaps, and the coloured rings between the black ones from few to many. Level 3: narrower
// still, and few coloured rings between them.
//
// Never under 300 ms: a gap is under the ball for 20 ticks or more, at every level and speed, so a
// hold that reaches the black ring through it may start in a stretch that long; and the coloured
// rings between two black ones take 20 ticks or more to break, so there is that long to let go
// once through. At higher speeds that widens the narrowest gaps.
//
// Depths are in thousandths of a ring, from the top of the tower: ring i spans from i * 1000 to the
// next. Angles are in millionths of a turn, in the tower: it has turned `bajarTurn` at a tick, and
// the angle under the ball is that much back from 0. A black ring's gap spans `open` from its angle
// in `gaps`, the way the tower turns when `dir` is 1.
import { goalScore, outcomeOf } from './goal.ts';
import { abs, div, faster, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame } from './types.ts';

export const BAJAR = {
	/** A whole turn of the tower. */
	turn: 1_000_000,
	/**
	 * How far the tower turns each tick at ×1.0: once in 72 ticks (1.2 s). It turns faster up to ×1.6 (`turnsUpTo`), and no
	 * faster past it: a turn is always long enough for a gap and a black part longer than it.
	 */
	w: 13_889,
	turnsUpTo: 16,
	/** How far the ball breaks down each tick it smashes at ×1.0: a ring every 6 ticks. */
	v: 167,
	/** The ticks the ball winds up after a press before it smashes, at ×1.0, and never fewer than `leadMin`. */
	lead: 10,
	leadMin: 9,
	/** How many ticks a black ring's gap is under the ball at ×1.0, by level, and never fewer than `openMin` (333 ms). */
	open: [30, 26, 22],
	openMin: 20,
	/** The rings from one black ring to the next (itself included), by level: the fewest and how many more there may be. */
	ringsMin: [5, 4, 4],
	ringsSteps: [1, 2, 1],
	/** Never fewer rings from one black ring to the next than the ball breaks in this many ticks: 333 ms. */
	least: 20,
	/** When the first black ring's gap first comes under the ball, after a press and its wind-up: in ticks at ×1.0. */
	firstMin: 20,
	firstMax: 40,
	/** The black rings the goal asks for. */
	goal: 2,
	/** The black rings there are: more than fit in the time. */
	most: 10,
	/** Play time in ticks at ×1.0, at every level: 5 s. */
	ticks: 300,
} as const;

/** Still being played; every black ring there was broken through; the ball smashed into a black part. */
export const BAJAR_PLAYING: number = 0;
export const BAJAR_CLEARED: number = 1;
export const BAJAR_BROKE: number = 2;

export interface BajarState {
	readonly tick: number;
	/** How far the tower turns each tick at this speed, and which way (1 or -1). */
	readonly w: number;
	readonly dir: number;
	/** How wide each black ring's gap is: it is under the ball for this divided by `w` ticks. */
	readonly open: number;
	/** How far the ball breaks down each tick it smashes, and the ticks it winds up after a press, at this speed. */
	readonly v: number;
	readonly leadTicks: number;
	/** Each black ring, by the ring it is (the first is ring 0, where the ball starts), and the angle its gap starts at. */
	readonly blacks: readonly number[];
	readonly gaps: readonly number[];
	/** The black rings the goal asks for. */
	readonly goal: number;
	/** The black rings broken through so far: the next one is `blacks[n]`. */
	readonly n: number;
	/** How deep the ball is: what is above it is broken. */
	readonly depth: number;
	readonly held: boolean;
	/** Ticks left of the wind-up of the hold (0: smashing, while held). */
	readonly lead: number;
	readonly status: number;
	/** The precision of the goal's black rings, added up. */
	readonly score: number;
}

/** How far a tower turning [w] a tick, [dir] way, has turned at [tick], from 0 to TURN - 1. */
function turned(w: number, dir: number, tick: number): number {
	const t = (dir * w * tick) % BAJAR.turn;
	return t < 0 ? t + BAJAR.turn : t;
}

/** How far the tower has turned at [tick], from 0 to TURN - 1. */
export function bajarTurn(s: BajarState, tick: number): number {
	return turned(s.w, s.dir, tick);
}

/** Where under the ball black ring [k]'s gap is at [tick]: from 0 to `open` - 1 in it, `open` or more on its black part. */
export function bajarPos(s: BajarState, k: number, tick: number): number {
	return (2 * BAJAR.turn - bajarTurn(s, tick) - (s.gaps[k] ?? 0)) % BAJAR.turn;
}

/** The black ring that ring [i] is (its index in `blacks`), or -1 for a coloured one. */
export function bajarBlack(s: BajarState, i: number): number {
	return s.blacks.indexOf(i);
}

/** How close to the middle of the gap the ball went through at [pos]: 1000 right there, 0 at its edge. */
export function bajarPrecision(pos: number, open: number): number {
	return 1000 - div(abs(2 * pos - open) * 1000, open);
}

export const bajar: Microgame<BajarState> = {
	id: 'bajar',

	ticks: (_level, speed) => scale(BAJAR.ticks, speed),

	init(seed: number, level: Level, speed: number): BajarState {
		const next = splitmix32(seed);
		const turn = BAJAR.turn;
		const w = faster(BAJAR.w, speed < BAJAR.turnsUpTo ? speed : BAJAR.turnsUpTo);
		const dir = between(next, 0, 1) === 1 ? 1 : -1;
		const scaledOpen = scale(BAJAR.open[level - 1] ?? 28, speed);
		const open = (scaledOpen < BAJAR.openMin ? BAJAR.openMin : scaledOpen) * w;
		const v = faster(BAJAR.v, speed);
		const scaledLead = scale(BAJAR.lead, speed);
		const leadTicks = scaledLead < BAJAR.leadMin ? BAJAR.leadMin : scaledLead;
		// Black ring 0 is under the ball: its gap first comes under it a moment after a press at the start could reach it.
		const first = leadTicks + scale(between(next, BAJAR.firstMin, BAJAR.firstMax), speed);
		const blacks: number[] = [0];
		// The angle under the ball at [first] is where the gap starts, the way it comes in.
		const under = (turn - turned(w, dir, first)) % turn;
		const gaps: number[] = [dir === 1 ? (under - open + 1 + turn) % turn : under];
		const fewest = div(BAJAR.least * v + 999, 1000);
		for (let k = 1; k < BAJAR.most; k++) {
			const drawn = (BAJAR.ringsMin[level - 1] ?? 3) + between(next, 0, BAJAR.ringsSteps[level - 1] ?? 1);
			const rings = drawn < fewest ? fewest : drawn;
			blacks.push((blacks[k - 1] ?? 0) + rings);
			// Smashing on from the last black ring's gap, the ball reaches this one `ticks` or one more later: whatever
			// part of that gap it went through, this one's gap is never under it then.
			const ticks = div(rings * 1000 - v, v) + 1;
			const c = between(next, open + 2 * w, turn - open - 2 * w);
			gaps.push(((((gaps[k - 1] ?? 0) - c - dir * w * ticks) % turn) + 2 * turn) % turn);
		}
		return {
			tick: 0,
			w,
			dir,
			open,
			v,
			leadTicks,
			blacks,
			gaps,
			goal: BAJAR.goal,
			n: 0,
			depth: 0,
			held: false,
			lead: 0,
			status: BAJAR_PLAYING,
			score: 0,
		};
	},

	step(s: BajarState, input: readonly Kind[]): BajarState {
		if (s.status !== BAJAR_PLAYING) return s;
		let { n, depth, held, lead, status, score } = s;
		for (const kind of input) {
			if (kind === 'down' && !held) {
				held = true;
				lead = s.leadTicks;
			} else if (kind === 'up' && held) {
				held = false;
				lead = 0;
			}
		}
		if (held && lead > 0) {
			lead -= 1; // winding up
		} else if (held) {
			const deeper = depth + s.v;
			const top = (s.blacks[n] ?? 0) * 1000;
			if (deeper > top) {
				// It smashes into the next black ring: through its gap, or broken on its black part.
				const pos = bajarPos(s, n, s.tick);
				if (pos < s.open) {
					score = goalScore(score, n, s.goal, bajarPrecision(pos, s.open));
					n += 1;
					depth = deeper;
					if (n >= s.blacks.length) status = BAJAR_CLEARED;
				} else {
					status = BAJAR_BROKE;
					depth = top;
				}
			} else {
				depth = deeper;
			}
		}
		return { ...s, tick: s.tick + 1, n, depth, held, lead, status, score };
	},

	done: (s) => s.status !== BAJAR_PLAYING,

	outcome: (s) => outcomeOf(bajar.tally(s), div(s.score, s.goal)),

	tally: (s) => ({ goal: s.goal, cleared: s.n }),

	fields: (s) => [
		s.tick,
		s.w,
		s.dir,
		s.open,
		s.v,
		s.leadTicks,
		s.goal,
		s.n,
		s.depth,
		s.held ? 1 : 0,
		s.lead,
		s.status,
		s.score,
		...s.blacks,
		...s.gaps,
	],
};
