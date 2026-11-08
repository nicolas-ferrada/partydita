// The plaza follows the room the player is in: the room's members are drawn in it, moved by the
// walks the room passes on, and the player's own walks go out to the room as the plaza tells them.
// A seat two members sit in is kept by the one earlier in the room's order, but at a game's table,
// where every screen seats each member the same, the player keeps their own, and bots, which walk
// nowhere, are seated by every screen. The room is followed with no plaza drawn too, for the 2D
// plaza's list of who's there, and for a plaza drawn later. A player the room put in its audience
// isn't in it: their plaza is their own.
import type { RoomConnection, RoomSnapshot, Timers } from '@partydita/core';
import type { Plaza, PlazaMember, Walk } from '@partydita/plaza';
import type { Walk as RoomWalk, ServerMessage } from '@partydita/protocol';
import { gameSeat } from './gameHost/seating';
import type { GameRegistry } from './gameHost/registry';
import { isMember, membersOf } from './roomMembers';
import type { Rooms } from './rooms';
import { rosterOf, sameRoster, type Roster } from './roster';
import { sameSeat, seatOf, yieldsSeat } from './seats';
import { createWalkSender } from './walkSender';
import { fromRoomWalk, toRoomWalk } from './walkWire';

/** What following the room asks of a plaza. */
export type RoomPlaza = Pick<
	Plaza,
	'onWalk' | 'setMember' | 'moveMember' | 'removeMember' | 'changeSeat'
>;

export interface PlazaRoom {
	/**
	 * A store's subscribe: calls `run` with who's in the room and at which table each sits, now and
	 * whenever that changes, which isn't on every walk.
	 */
	subscribe(run: (roster: Roster) => void): () => void;
	readonly roster: Roster;
	/**
	 * Draws the room in `plaza`, and sends the player's walks in it to the room, until the returned
	 * function lets it go, before the plaza is disposed of. One plaza at a time: a new one replaces
	 * the one before.
	 */
	attach(plaza: RoomPlaza): () => void;
}

export interface PlazaRoomOptions {
	/** The player's stay in a room, followed from its start. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	readonly timers: Timers;
	/** A clock in milliseconds that never goes back, such as `performance.now()`. */
	readonly now: () => number;
	/** The games this app has, at whose tables the members sit while one runs. */
	readonly games: GameRegistry;
}

/** A member's latest walk, and when it began, on `now`'s clock. */
interface Seen {
	readonly walk: Walk;
	readonly began: number;
}

/** Where a bot is as it sits, which nothing reads once it's there. */
const NOWHERE = { x: 0, z: 0 };

/**
 * When a bot began walking to its seat: so long ago that every screen draws it there already, or
 * walks it there from close by.
 */
const LONG_AGO = Number.MIN_SAFE_INTEGER;

export function createPlazaRoom({ rooms, timers, now, games }: PlazaRoomOptions): PlazaRoom {
	let connection: RoomConnection | undefined;
	let unfollow: (() => void) | undefined;
	// The room as it is, or as it last was while it opens again. None outside it, nor in its
	// audience, which the room passes no walks to and takes none from.
	let room: RoomSnapshot | undefined;
	// Each member's latest walk, kept while they're in the room, through its reopening: one missing
	// from a new `welcome` stays where they were.
	const seen = new Map<string, Seen>();
	let plaza: RoomPlaza | undefined;
	let release: (() => void) | undefined;
	// What the plaza was told of each member it draws.
	const drawn = new Map<string, PlazaMember>();
	// The player's walk, as the plaza last told it.
	let mine: Walk | undefined;
	// The plaza was asked for another seat, and hasn't told which yet.
	let reseating = false;
	let roster: Roster = [];
	const runs = new Set<(roster: Roster) => void>();

	const sender = createWalkSender({
		send: (walk) => room !== undefined && connection !== undefined && connection.walk(walk),
		timers,
		now,
	});

	const age = (walk: Seen): number => Math.max(0, now() - walk.began) / 1000;

	const tell = (): void => {
		const next = rosterOf(room, (id) => (id === room?.you ? mine : seen.get(id)?.walk));
		if (sameRoster(next, roster)) return;
		roster = next;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(roster);
	};

	/** Brings the plaza's members to the room's: added in its order, updated, and taken out. */
	const draw = (): void => {
		if (!plaza) return;
		const members = new Map<string, PlazaMember>();
		for (const { id, name, away, you } of roster) if (!you) members.set(id, { name, away });
		for (const id of drawn.keys()) {
			if (members.has(id)) continue;
			drawn.delete(id);
			plaza.removeMember(id);
		}
		for (const [id, member] of members) {
			const was = drawn.get(id);
			if (was?.name === member.name && was.away === member.away) continue;
			drawn.set(id, member);
			plaza.setMember(id, member);
			// In the same task, so that a new member is placed by their walk, not at the entrance.
			const walk = seen.get(id);
			if (!was && walk) plaza.moveMember(id, walk.walk, age(walk));
		}
	};

	/** Moves the player to another seat when a member earlier in the room's order sits in theirs. */
	const keepSeats = (): void => {
		const seat = seatOf(mine);
		if (!plaza || !room || reseating || !seat) return;
		// The player's seat at a game's table is theirs alone, by the rule every screen follows.
		const own = gameSeat(room.view, games, room.you);
		if (own && sameSeat(own, seat)) return;
		const order = room.view.players.map((player) => player.id);
		if (!yieldsSeat(order, room.you, seat, (id) => seatOf(seen.get(id)?.walk))) return;
		reseating = true;
		plaza.changeSeat();
	};

	/** Seats the bots playing a game in their seats at its table, where nothing else would. */
	const seatBots = (): void => {
		if (!room) return;
		for (const { id, bot } of membersOf(room)) {
			const seat = bot ? gameSeat(room.view, games, id) : undefined;
			const was = seen.get(id)?.walk;
			if (!seat || (was?.kind === 'sitting' && sameSeat(was.seat, seat))) continue;
			const walk: Seen = {
				walk: { kind: 'sitting', at: was?.at ?? NOWHERE, seat },
				began: LONG_AGO,
			};
			seen.set(id, walk);
			if (drawn.has(id)) plaza?.moveMember(id, walk.walk, age(walk));
		}
	};

	const see = (next: RoomSnapshot | undefined): void => {
		if (next === room) return;
		room = next;
		// Members who left take their walks with them.
		const here = new Set(next?.view.players.map((player) => player.id));
		for (const id of seen.keys()) if (!here.has(id)) seen.delete(id);
		seatBots();
		tell();
		draw();
		keepSeats();
	};

	const remember = (id: string, wire: RoomWalk, began: number): void => {
		// The player is drawn by their own plaza, never as a member.
		if (id === room?.you) return;
		const walk: Seen = { walk: fromRoomWalk(wire), began };
		seen.set(id, walk);
		if (drawn.has(id)) plaza?.moveMember(id, walk.walk, age(walk));
	};

	const hear = (message: ServerMessage): void => {
		if (message.t === 'welcome') {
			const welcomed = now();
			// When the room got each, on the server's clock, says how long ago it began.
			for (const [id, walk] of Object.entries(message.walks ?? {})) {
				remember(id, walk, welcomed - Math.max(0, message.serverTime - walk.at));
			}
			// The room forgot the player's walk with the socket it came on.
			sender.again();
		} else if (message.t === 'walk') {
			remember(message.id, message, now());
		} else {
			return;
		}
		tell();
		keepSeats();
	};

	const follow = (next: RoomConnection | undefined): void => {
		if (next === connection) return;
		unfollow?.();
		unfollow = undefined;
		connection = next;
		see(undefined);
		if (!next) return;
		// The connection tells its new state before the message that brought it, so a `welcome`'s
		// members are drawn by the time its walks come.
		const stopState = next.subscribe((state) => {
			const now = 'room' in state ? state.room : undefined;
			see(now !== undefined && isMember(now) ? now : undefined);
		});
		const stopMessages = next.onMessage(hear);
		unfollow = () => {
			stopState();
			stopMessages();
		};
	};

	rooms.subscribe((state) => follow(state.kind === 'room' ? state.connection : undefined));

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: Roster): void => run(value);
			runs.add(entry);
			entry(roster);
			return () => {
				runs.delete(entry);
			};
		},
		get roster() {
			return roster;
		},
		attach(next) {
			release?.();
			plaza = next;
			draw();
			// Told at once, where the player is now: a plaza drawn after the room's `welcome`, or in
			// place of another, has the player somewhere the room doesn't know.
			const stopWalks = next.onWalk((walk) => {
				mine = walk;
				reseating = false;
				sender.tell(toRoomWalk(walk));
				tell();
				keepSeats();
			});
			const letGo = (): void => {
				if (release !== letGo) return;
				release = undefined;
				stopWalks();
				plaza = undefined;
				drawn.clear();
				// With no plaza, the player is nowhere to tell.
				mine = undefined;
				reseating = false;
				sender.forget();
				tell();
			};
			release = letGo;
			return letGo;
		},
	};
}
