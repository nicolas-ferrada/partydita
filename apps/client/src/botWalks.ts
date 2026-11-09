// Where the room's bots are, which every screen works out alone, since bots send no walks: seated at
// a game's table while that game runs there, or while the host sits at that table in its lobby, and
// otherwise strolling the plaza, each on the stroll its id and the server's clock give. Every
// screen has the same room, walks and clock, so each draws every bot in the same place.
import type { RoomSnapshot } from '@partydita/core';
import type { Place, SeatRef, Walk } from '@partydita/plaza';
import { seatPlaces, standPlace } from '@partydita/plaza/seats';
import { strollAt, walkedTo } from '@partydita/plaza/stroll';
import { gameAt, type GameRegistry } from './gameHost/registry';
import { gameSeat } from './gameHost/seating';
import { membersOf } from './roomMembers';
import { sameSeat, seatOf } from './seats';

/** A bot's walk, as every screen works it out. */
export interface BotWalk {
	readonly walk: Walk;
	/** When it began, in milliseconds on the server's clock. */
	readonly began: number;
	/** When the stroll's next walk takes its place, on the server's clock, or null while it sits. */
	readonly until: number | null;
}

/**
 * When a bot found seated began walking to its seat: so long ago that every screen draws it there
 * already, or walks it there from close by.
 */
export const LONG_AGO = Number.MIN_SAFE_INTEGER;

/**
 * Where each of the room's bots sits, by id, while one does: while a game this app has runs, the
 * seat it gives each bot at its table; in the lobby, while the host sits at the table of a game
 * this app has, or is on their way there, as `walkOf` tells each member's walk, the seats there no
 * person holds, from the best framed outward, in the room's order, and past the table's seats,
 * by it. A person's seat is never a bot's: where both sit, the bot moves on.
 */
export function botSeats(
	room: RoomSnapshot,
	registry: GameRegistry,
	walkOf: (id: string) => Walk | undefined,
): ReadonlyMap<string, SeatRef> {
	const members = membersOf(room);
	const bots = members.filter(({ bot }) => bot).map(({ id }) => id);
	const seats = new Map<string, SeatRef>();
	if (room.view.game) {
		for (const id of bots) {
			const seat = gameSeat(room.view, registry, id);
			if (seat) seats.set(id, seat);
		}
		return seats;
	}
	const { hostId } = room.view;
	const table = hostId === null ? undefined : seatOf(walkOf(hostId))?.table;
	if (table === undefined || !gameAt(registry, table)) return seats;
	const held = new Set<number>();
	for (const { id, bot } of members) {
		const seat = bot ? undefined : seatOf(walkOf(id));
		if (seat?.table === table) held.add(seat.seat);
	}
	let seat = 0;
	for (const id of bots) {
		while (held.has(seat)) seat++;
		seats.set(id, { table, seat: seat++ });
	}
	return seats;
}

/** Where a seat is, or past a table's seats, where one stands by it. */
function placeOf({ table, seat }: SeatRef): Place {
	return seatPlaces(table)[seat] ?? standPlace(table);
}

/** Where a bot is at `time`, on the server's clock, as its walk has it, along the plaza's paths. */
export function botPlace({ walk, began }: BotWalk, time: number): Place {
	const seconds = Math.max(0, time - began) / 1000;
	switch (walk.kind) {
		case 'walking':
			return walkedTo(walk.at, walk.to, seconds);
		case 'sitting':
			return walkedTo(walk.at, placeOf(walk.seat), seconds);
		default:
			return walk.at;
	}
}

/**
 * Bot `id`'s walk at `time`, on the server's clock, from the one it had, `was`, and the seat it
 * takes now, if any:
 * - in that seat already, or on its way there, it goes on;
 * - found in it, it has sat there long ago;
 * - otherwise it walks there from wherever its walk has it now;
 * - with no seat, it gets up and walks to where its stroll goes, then follows the stroll from that
 *   walk's next on, and strolling, it takes each of the stroll's walks as it sets off.
 */
export function nextBotWalk(
	id: string,
	was: BotWalk | undefined,
	seat: SeatRef | undefined,
	time: number,
): BotWalk {
	if (seat) {
		if (was?.walk.kind === 'sitting' && sameSeat(was.walk.seat, seat)) return was;
		if (!was)
			return { walk: { kind: 'sitting', at: placeOf(seat), seat }, began: LONG_AGO, until: null };
		return { walk: { kind: 'sitting', at: botPlace(was, time), seat }, began: time, until: null };
	}
	if (was && was.until !== null && time < was.until) return was;
	const step = strollAt(id, time);
	if (was?.walk.kind === 'sitting') {
		const walk: Walk = { kind: 'walking', at: botPlace(was, time), to: step.walk.to };
		return { walk, began: time, until: step.next };
	}
	return { walk: step.walk, began: step.began, until: step.next };
}
