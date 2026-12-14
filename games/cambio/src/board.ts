// One microgame as this device plays it: the shared simulation's state, stepped to the step the
// server's clock is at, and the log of what the player did, which is what the room plays again to
// decide. The two are kept the same: every input goes into the log at its step, and the simulation
// takes it at that step, so that what the screen shows is what the room will find. An input that
// comes after the simulation already took its step goes in at the next one, a frame late at most;
// one past the play's end, or past the log's room, goes nowhere, here as in the room.
import {
	MAX_EVENTS,
	MICROGAME,
	type Entry,
	type Kind,
	type Level,
	type Microgame,
	type MicrogameId,
	type Outcome,
	type States,
} from './sim';

/** One microgame's board, as this device plays it. */
export interface Board<Id extends MicrogameId = MicrogameId> {
	readonly id: Id;
	/** How many steps its play lasts. */
	readonly ticks: number;
	/** The steps the simulation has taken. */
	readonly tick: number;
	/** The simulation's state now, and before its last step, which a frame draws between. */
	readonly state: States[Id];
	readonly before: States[Id];
	/** What the player did, in order: the result's log. */
	readonly log: readonly Entry[];
	/** Its play has started: the button's state then is in the log. */
	readonly started: boolean;
	/**
	 * Its run ended, on a miss or with every moment there was cleared, or its time is up: nothing
	 * changes it any more. Its goal met isn't its end: it plays on.
	 */
	readonly over: boolean;
	/**
	 * Starts its play, with the button held down already, as through the order, or not: held, the
	 * log starts with the press.
	 */
	start(held: boolean): void;
	/** Takes an input at step `tick` of the play, as the server's clock placed it. */
	input(kind: Kind, tick: number): void;
	/** Steps the simulation on to step `tick`, or to its play's end, or until its run ends. */
	advanceTo(tick: number): void;
	/** Steps it to its play's end, as time ran out: nothing more can come. */
	finish(): void;
	/** How it ended, or would end now: passed or not, how well, and its points past the goal. */
	outcome(): Outcome;
}

/** Any microgame's board, told apart by its id. */
export type AnyBoard = { readonly [Id in MicrogameId]: Board<Id> }[MicrogameId];

/** Microgame `id`'s board, from its own seed, at the block's level and speed. */
export function createBoard<Id extends MicrogameId>(
	id: Id,
	seed: number,
	level: Level,
	speed: number,
): Board<Id> {
	const game = MICROGAME[id] as Microgame<States[Id]>;
	const ticks = game.ticks(level, speed);
	let state = game.init(seed, level, speed);
	let before = state;
	let tick = 0;
	let started = false;
	const log: Entry[] = [];
	// The log's inputs the simulation hasn't taken yet: from this index on.
	let next = 0;

	const ended = (): boolean => game.done(state);
	const over = (): boolean => ended() || tick >= ticks;

	const board: Board<Id> = {
		id,
		ticks,
		get tick() {
			return tick;
		},
		get state() {
			return state;
		},
		get before() {
			return before;
		},
		log,
		get started() {
			return started;
		},
		get over() {
			return over();
		},
		start(held) {
			if (started) return;
			started = true;
			if (held) board.input('down', 0);
		},
		input(kind, at) {
			if (!started) board.start(false);
			if (over() || log.length >= MAX_EVENTS) return;
			const last = log[log.length - 1];
			const placed = Math.max(Math.floor(at), tick, last ? last[0] : 0);
			if (placed >= ticks) return;
			log.push([placed, kind]);
		},
		advanceTo(target) {
			while (tick < Math.min(target, ticks) && !ended()) {
				const inputs: Kind[] = [];
				for (let entry = log[next]; entry !== undefined && entry[0] === tick; entry = log[++next]) {
					inputs.push(entry[1]);
				}
				before = state;
				state = game.step(state, inputs);
				tick += 1;
			}
		},
		finish() {
			board.advanceTo(ticks);
		},
		outcome() {
			return game.outcome(state);
		},
	};
	return board;
}

/** The board of the microgame `id` names, whichever it is, told apart by its id. */
export function createAnyBoard(
	id: MicrogameId,
	seed: number,
	level: Level,
	speed: number,
): AnyBoard {
	// The board's id is the one it was made with: the union can't say so of a generic one.
	return createBoard(id, seed, level, speed) as AnyBoard;
}
