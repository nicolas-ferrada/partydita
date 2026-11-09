// How game-kit's pieces write a player: their points, one or many, or as a game words them, and their
// name with "(you)" or that they're away, as the production client writes them, in the language on
// screen.
import type { GameSeat } from './context';
import type { KitTranslate } from './texts';

/** "1 point", "12 points", the language's way. */
export function pointsOf(kit: KitTranslate, count: number): string {
	return count === 1 ? kit('kit.point') : kit('kit.points', { count });
}

/**
 * How a game words a count of points, where it does otherwise than game-kit's `pointsOf`, as "12
 * pts", in its own texts. The pieces that print points take it.
 */
export type PointsFormat = (count: number) => string;

/** A player's name as a list writes it: "Ana (you)", and "Ana · away" while they're away. */
export function nameOf(
	kit: KitTranslate,
	name: string,
	{ you = false, away = false }: { readonly you?: boolean; readonly away?: boolean } = {},
): string {
	const named = you ? kit('kit.you', { name }) : name;
	return away ? kit('kit.away', { name: named }) : named;
}

/** A row of everyone's points, in the order the score chip's sheet lists them. */
export interface SheetRow {
	readonly id: string;
	readonly seat: GameSeat | undefined;
	/** Their name as the list says it, with "(you)". */
	readonly name: string;
	readonly total: number;
}
