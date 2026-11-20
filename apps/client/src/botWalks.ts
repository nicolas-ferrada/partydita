// Where the room's bots are, which every screen works out alone, since bots send no walks: seated at
// the table while a game runs there, or while the host sits there in a game's lobby, and
// otherwise strolling the plaza, each on the stroll its id and the server's clock give. Every
// screen has the same room, walks and clock, so each draws every bot in the same place.
import type { RoomSnapshot } from '@partydita/core';
import type { Place, SeatRef, Walk } from '@partydita/plaza';
import { seatPlaces, standPlace } from '@partydita/plaza/seats';
import { strollAt, walkedTo, walkTime, type StrollStep } from '@partydita/plaza/stroll';
import { listedGames, type GameRegistry } from './gameHost/registry';
import { gameSeat } from './gameHost/seating';
import { membersOf } from './roomMembers';
import { sameSeat, seatOf } from './seats';

/** A bot's walk, as every screen works it out. */
export interface BotWalk {
	readonly walk: Walk;
	/** When it began, in milliseconds on the server's clock. */
	readonly began: number;
	/**
	 * When the walk after it takes its place, on the server's clock: the stroll's next, or, on its
	 * way back to the stroll, once it gets there. Null while it sits.
	 */
	readonly until: number | null;
}

/**
 * When a bot found seated began walking to its seat: so long ago that every screen draws it there
 * already, or walks it there from close by.
 */
export const LONG_AGO = Number.MIN_SAFE_INTEGER;

/**
 * Where each of the room's bots sits, by id, while one does: while a game this app has runs, the
 * seat it gives each bot at its table; in the lobby, while the host sits at the table, where every
 * game this app has is played, or is on their way there, as `walkOf` tells each member's walk, the
 * seats there no person holds, from the best framed outward, in the room's order, and past the
 * table's seats, by it. A person's seat is never a bot's: where both sit, the bot moves on.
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
	if (table === undefined || listedGames(registry).length === 0) return seats;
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
export function placeOf({ table, seat }: SeatRef): Place {
	return seatPlaces(table)[seat] ?? standPlace(table);
}

/**
 * Where a bot is at `time`, on the server's clock, as its walk has it, along the plaza's paths: a
 * stroll's, off the tables' seats, but on its way to sit.
 */
export function botPlace({ walk, began }: BotWalk, time: number): Place {
	const seconds = Math.max(0, time - began) / 1000;
	switch (walk.kind) {
		case 'walking':
			return walkedTo(walk.at, walk.to, seconds);
		case 'sitting':
			return walkedTo(walk.at, placeOf(walk.seat), seconds, false);
		default:
			return walk.at;
	}
}

/** Whether two places are the very same, as the stroll gives them. */
const samePlace = (a: Place, b: Place): boolean => a.x === b.x && a.z === b.z;

/** The stroll's walk as a bot's, until its next one sets off. */
function onStroll(step: StrollStep): BotWalk {
	return { walk: step.walk, began: step.began, until: step.next };
}

/** Whether a walk is bot `id`'s stroll's own, rather than one that takes it back there. */
function isStroll(id: string, { walk, began }: BotWalk): boolean {
	if (walk.kind !== 'walking') return false;
	const step = strollAt(id, began);
	return (
		step.began === began && samePlace(step.walk.at, walk.at) && samePlace(step.walk.to, walk.to)
	);
}

/**
 * The walk that takes bot `id`, off its stroll at `here`, back on it, from `time` on the server's
 * clock: the stroll's own, where it sets off from there then; a rest there until its next walk,
 * where it rests there; and otherwise a walk to where it goes, until the bot gets there at its
 * pace. A bot that set off from elsewhere, as from a seat, may not be where the stroll's next walk
 * sets off from by its time, and taking that walk then would have the plaza make it appear there.
 */
function backOnStroll(id: string, here: Place, time: number): BotWalk {
	const step = strollAt(id, time);
	if (step.began === time && samePlace(step.walk.at, here)) return onStroll(step);
	if (samePlace(step.walk.to, here)) {
		return { walk: { kind: 'standing', at: here }, began: time, until: step.next };
	}
	const { to } = step.walk;
	return { walk: { kind: 'walking', at: here, to }, began: time, until: time + walkTime(here, to) };
}

/** Where a walk that takes a bot back on its stroll ends. */
const endOf = (walk: Walk): Place => (walk.kind === 'walking' ? walk.to : walk.at);

/**
 * Bot `id`'s walk at `time`, on the server's clock, from the one it had, `was`, and the seat it
 * takes now, if any:
 * - in that seat already, or on its way there, it goes on;
 * - found in it, it has sat there long ago;
 * - otherwise it walks there from wherever its walk has it now;
 * - with no seat, it gets up and walks to where its stroll goes, until it's there, and from there
 *   back on its stroll; strolling, it takes each of the stroll's walks as it sets off.
 * Every screen works out the same walks from the same ones, so they all agree.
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
	if (!was) return onStroll(strollAt(id, time));
	let walk = was.walk.kind === 'sitting' ? backOnStroll(id, botPlace(was, time), time) : was;
	// Each walk back ends where the next sets off, at the time it ends, so none jumps.
	while (walk.until !== null && time >= walk.until) {
		if (isStroll(id, walk)) return onStroll(strollAt(id, time));
		walk = backOnStroll(id, endOf(walk.walk), walk.until);
	}
	return walk;
}
