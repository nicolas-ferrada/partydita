// The table's row, as a game's screen reads it: a chip for each one seated at the game, in the
// view's order, with their points or their level where the game has them, what they gained, and a
// mark for who did what the step asks, never what, or whose turn it is; and how many of how many
// did it, counted as the who's-done row counts (`doneOf`). And each chip's words, as a screen reader
// hears it, as one item: "Ana, 1,820 points, answered".
import type { GameSeat } from './context';
import { doneOf } from './done';
import { nameOf, pointsOf, type PointsFormat } from './points';
import type { ReadyCount } from './ready';
import type { KitTranslate } from './texts';

/** What the step asks of a player, as their chip marks it: done (a check), their turn (a ring). */
export type TableMark = 'done' | 'turn' | null;

/** At a chip's end: their points, or their level, as a game's lobby shows it. */
export type TableValue = { readonly points: number } | { readonly level: number };

/**
 * Who a chip is: their seat as far as their face and name go, which a lobby's member has too, with
 * no character, which only a game draws.
 */
export type ChipSeat = Omit<GameSeat, 'character'>;

/** One seated player's chip. */
export interface TableChip {
	/** Their seat: their face and name, faint while they're away. */
	readonly seat: ChipSeat;
	/** The player themselves: their chip is outlined. */
	readonly you: boolean;
	readonly mark: TableMark;
	/**
	 * Where they come among who did it, in the order they did it, from 0, or null: the who's-done
	 * row's faces' order.
	 */
	readonly doneAt: number | null;
	/** At the chip's end, or null. */
	readonly value: TableValue | null;
	/** What they gained this round, after their points, or 0. */
	readonly gain: number;
	/** A few quieter words after their name, as who wrote what's rated, or null. */
	readonly note: string | null;
	/** They host the room: the host's crown. */
	readonly host: boolean;
}

/** The table's row: its chips, in the view's order, and how many of how many did it. */
export interface Table {
	readonly chips: readonly TableChip[];
	readonly count: ReadyCount;
}

/** A chip with nothing at its end and no mark, as a lobby starts from. */
export function chipOf(seat: ChipSeat, you: boolean): TableChip {
	return { seat, you, mark: null, doneAt: null, value: null, gain: 0, note: null, host: false };
}

/**
 * The row of the seated `players`, by the view: who did what the step asks (`done`, in the order they
 * did it), whose turn it is (`turn`), each one's points (`points`) and what they gained this round
 * (`gains`). One with no seat at the table, as the audience's seat or one who left, has no chip.
 */
export function tableOf(
	view: {
		readonly players: readonly string[];
		readonly done?: readonly string[];
		readonly turn?: string | null;
		readonly points?: Readonly<Record<string, number>>;
		readonly gains?: Readonly<Record<string, number>>;
	},
	{ seatOf, you }: { readonly seatOf: (id: string) => GameSeat | undefined; readonly you: string },
): Table {
	const { by, count } = doneOf({ players: view.players, done: view.done ?? [] }, seatOf);
	const chips = view.players.flatMap((id): TableChip[] => {
		const seat = seatOf(id);
		if (seat === undefined) return [];
		const at = by.indexOf(id);
		const points = view.points?.[id];
		return [
			{
				...chipOf(seat, id === you),
				mark: at >= 0 ? 'done' : view.turn === id ? 'turn' : null,
				doneAt: at >= 0 ? at : null,
				value: points === undefined ? null : { points },
				gain: view.gains?.[id] ?? 0,
			},
		];
	});
	return { chips, count };
}

/** How a game says a chip's mark, where it says it otherwise than game-kit, as "answered". */
export interface MarkWords {
	readonly done?: string;
	readonly turn?: string;
}

/**
 * A chip as a screen reader hears it, as one item: their name, "(you)" for the player and that
 * they're away, their points in the game's words or their level, what they gained, the chip's note,
 * that they host, and its mark.
 */
export function chipWords(
	kit: KitTranslate,
	chip: TableChip,
	{
		points,
		marks,
	}: { readonly points?: PointsFormat | undefined; readonly marks?: MarkWords | undefined } = {},
): string {
	const { seat, value } = chip;
	const words = [nameOf(kit, seat.name, { you: chip.you, away: seat.away })];
	if (value !== null) {
		words.push(
			'points' in value
				? (points ?? ((count: number) => pointsOf(kit, count)))(value.points)
				: kit('member.levelLabel', { level: value.level }),
		);
	}
	if (chip.gain > 0) words.push(kit('kit.gained', { points: chip.gain }));
	if (chip.note !== null) words.push(chip.note);
	if (chip.host) words.push(kit('member.host'));
	if (chip.mark === 'done') words.push(marks?.done ?? kit('kit.tableDone'));
	if (chip.mark === 'turn') words.push(marks?.turn ?? kit('kit.tableTurn'));
	return words.join(', ');
}

/** What a chip shows at its end: their points, as the language writes a number, or "Lv 12". */
export function valueWords(kit: KitTranslate, value: TableValue): string {
	return 'points' in value
		? kit('kit.tablePoints', { points: value.points })
		: kit('member.level', { level: value.level });
}
