// ¡Cambio!'s simulation: the types every microgame shares.
//
// The whole folder is plain TypeScript with no imports from outside it, so it is copied as it is
// wherever the game runs: each phone plays its own board with it, and the server checks every result
// with the same code. Integers only, so every JavaScript engine gives the same result (see index.ts).

/** What a player did, in the order it happened: a finger down, a finger up, a swipe to one side. */
export const KINDS = ['down', 'up', 'left', 'right'] as const;
export type Kind = (typeof KINDS)[number];

/** One input: the tick of the microgame it happened in (1/60 s from its start) and what it was. */
export type Entry = readonly [tick: number, kind: Kind];

/** A microgame's inputs, in order. */
export type Log = readonly Entry[];

export type Level = 1 | 2 | 3;

/** The microgames there are, by id. */
export const MICROGAMES = ['infla', 'cuerda', 'carril', 'apila', 'puente', 'salto', 'tronco'] as const;
export type MicrogameId = (typeof MICROGAMES)[number];

/**
 * How a microgame ended: passed or not (its goal cleared, with no miss before it), how well the goal
 * was played (0 to 1000; 0 when it failed), and its points: one for each moment cleared past the
 * goal, passed or not. The points never cost a heart (goal.ts).
 */
export interface Outcome {
	readonly passed: boolean;
	readonly precision: number;
	readonly extra: number;
}

/**
 * How far a player got in a microgame: the moments its goal asks for (balloons, jumps, obstacles,
 * boxes, gaps crossed, platforms reached, knives stuck), and those cleared so far. The goal is
 * the mark a screen shows; each moment cleared past it is a point.
 */
export interface Tally {
	readonly goal: number;
	readonly cleared: number;
}

/** What every microgame's state holds besides its own: the tick it is at, and its misses (goal.ts). */
export interface Playing {
	readonly tick: number;
	/** A miss came before the goal was cleared: the microgame is failed, whatever comes after. */
	readonly missed: boolean;
	/** Ticks left of the pause a miss leaves (0: none): the world holds still, and a tap does nothing. */
	readonly hurt: number;
}

/**
 * One microgame: a pure state machine stepped 60 times a second. [speed] is in tenths (10 is ×1.0,
 * 14 is ×1.4). Every number in a state is an integer. It is played with taps alone: it reads a
 * finger down, and nothing else. It goes as goal.ts says: a goal that passes it, then more of the
 * same until its time is up, and a miss never ends it.
 */
export interface Microgame<S extends Playing> {
	readonly id: MicrogameId;
	/** How many ticks it is played for at [level] and [speed]. */
	ticks(level: Level, speed: number): number;
	init(seed: number, level: Level, speed: number): S;
	/** The next tick, with the inputs of this tick in order: a new state, never the same object changed. */
	step(state: S, input: readonly Kind[]): S;
	/** Over before its time is up, every moment there was behind: further ticks change nothing. */
	done(state: S): boolean;
	outcome(state: S): Outcome;
	/** Its goal and the moments cleared so far: the mark a screen shows, and the points past it. */
	tally(state: S): Tally;
	/** The state as integers, for its hash. */
	fields(state: S): number[];
}
