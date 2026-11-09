// How game-kit's pieces write a player: their points, one or many, or as a game words them, their
// name with "(you)" or that they're away, as a game's screen names them by id, and their row on the
// points sheet, as the production client writes them, in the language on screen.
import { AUDIENCE_SEAT } from '@partydita/protocol';
import type { GameSeat } from './context';
import type { ScreenRoom } from './reading';
import type { Standing } from './standings';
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

/** Who's who by name on a game's screen, which every game hands its parts. */
export interface Names {
	/** Who `id` is, by name: one who left and the audience's seat included. */
	nameOf(id: string): string;
	/**
	 * Who `id` is, as a list of players says it: "(you)" for the player, and that one is away,
	 * unless `away` is false.
	 */
	labelOf(id: string, marks?: { readonly away?: boolean }): string;
}

/**
 * Names who plays from a game's screen, its seats and the player's id as `screen` gives them when
 * asked, so that the names follow the room: "The audience" for the audience's seat, and one who
 * left as such.
 */
export function namesOf(kit: KitTranslate, screen: () => Pick<ScreenRoom, 'you' | 'seats'>): Names {
	const names: Names = {
		nameOf: (id) =>
			id === AUDIENCE_SEAT
				? kit('scoreboard.audience')
				: (screen().seats.get(id)?.name ?? kit('scoreboard.gone')),
		labelOf: (id, { away = true } = {}) => {
			const { you, seats } = screen();
			return nameOf(kit, names.nameOf(id), {
				you: id === you,
				away: away && seats.get(id)?.away === true,
			});
		},
	};
	return names;
}

/** A row of everyone's points, in the order the score chip's sheet lists them. */
export interface SheetRow {
	readonly id: string;
	readonly seat: GameSeat | undefined;
	/** Their name as the list says it, with "(you)". */
	readonly name: string;
	readonly total: number;
}

/** Who's who, as a game's screen knows them. */
export interface Who {
	readonly kit: KitTranslate;
	/** The player's own id. */
	readonly you: string;
	/** The seat of one who plays, or undefined for one who left or the audience's seat. */
	readonly seatOf: (id: string) => GameSeat | undefined;
	/** Who `id` is, by name: one who left and the audience's seat included. */
	readonly nameOf: (id: string) => string;
}

/** Everyone's row on the score chip's sheet, in the order of `standings`. */
export function sheetOf(
	standings: readonly Pick<Standing, 'id' | 'total'>[],
	who: Who,
): readonly SheetRow[] {
	return standings.map(({ id, total }) => ({
		id,
		seat: who.seatOf(id),
		name: nameOf(who.kit, who.nameOf(id), { you: id === who.you }),
		total,
	}));
}
