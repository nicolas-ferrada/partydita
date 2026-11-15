// The seasons the plaza dresses for, as data: each with its days, in the player's time zone, and the
// pieces of its dressing, each with where it stands, whether the lowest tier keeps it, and when it
// shows where that isn't the whole season. A season made of these pieces is only data here.
import { BRIGHT, P } from '../kit/palette';
import type { Spot } from '../layout';
import type { SkyColors } from '../world/sky';
import type { Span } from './calendar';

/** A piece of a season's dressing, by its kind. */
export type Piece =
	/** Strings of bulbs in `colors`, along the eaves of the houses, or over the stage. */
	| {
			readonly kind: 'lights';
			readonly over: 'houses' | 'stage';
			readonly colors: readonly string[];
	  }
	/** A decorated tree standing at `at`, its own lights in `colors`. */
	| { readonly kind: 'tree'; readonly at: Spot; readonly colors: readonly string[] }
	/** A pile of gifts at `at`, turned `turn` radians round the vertical. */
	| { readonly kind: 'gifts'; readonly at: Spot; readonly turn: number }
	/** Fireworks bursting over the stage, in `colors`. */
	| { readonly kind: 'fireworks'; readonly colors: readonly string[] }
	/** The sky in other colors. */
	| { readonly kind: 'sky'; readonly tint: SkyColors };

export interface SeasonPiece {
	readonly piece: Piece;
	/** Whether the lowest quality tier keeps it, which keeps few. */
	readonly low: boolean;
	/** When it shows, where that isn't the whole season. */
	readonly during?: Span;
}

export interface Season extends Span {
	/** Unique among the seasons. */
	readonly id: string;
	/** In the order they're built. */
	readonly pieces: readonly SeasonPiece[];
}

/**
 * How far round a tree's lowest boughs and a pile of gifts reach, in metres: the ground each takes
 * up, which nobody walks through.
 */
export const TREE_REACH = 0.9;
export const GIFTS_REACH = 0.6;

/** Christmas bulbs, and the warmer ones on the tree. */
const BULBS = [P.red, P.mint, P.yellow, P.sky] as const;
const TREE_BULBS = ['#FFE6A8', P.yellow] as const;

/** New Year's Eve after dark, and on past midnight. */
const NEW_YEARS_NIGHT: Span = {
	from: { month: 12, day: 31, hour: 20 },
	until: { month: 1, day: 1, hour: 2 },
};

/** A night sky, darker than the plaza's dusk, so that fireworks show. */
const NIGHT: SkyColors = { top: '#0E0930', mid: '#2C1A5E', bot: '#6E3C7E', stars: 1 };

/** The seasons, the first of them that a moment falls within dressing the plaza. */
export const SEASONS: readonly Season[] = [
	{
		id: 'holidays',
		// Christmas and the New Year: from December 1 through January 6, Three Kings' Day.
		from: { month: 12, day: 1 },
		until: { month: 1, day: 7 },
		pieces: [
			{ piece: { kind: 'tree', at: { x: 4.6, z: 0.9 }, colors: TREE_BULBS }, low: true },
			{ piece: { kind: 'gifts', at: { x: -5.2, z: 1.5 }, turn: 0.35 }, low: true },
			{ piece: { kind: 'lights', over: 'houses', colors: BULBS }, low: false },
			{ piece: { kind: 'lights', over: 'stage', colors: BULBS }, low: false },
			{ piece: { kind: 'sky', tint: NIGHT }, low: true, during: NEW_YEARS_NIGHT },
			{ piece: { kind: 'fireworks', colors: BRIGHT }, low: true, during: NEW_YEARS_NIGHT },
		],
	},
];
