// The plaza follows the room the player is in: the room's members are drawn in it, each in their
// character, the mark of Partydita's team by the name of those the room says are on it, and the
// host's crown by theirs where the roster crowns them, moved by the walks the room passes on, and
// the player's own walks go out to the room as the plaza tells them, or, while the 2D plaza shows
// in its place, as that one seats them. A
// seat two members sit in is kept by the one earlier in the room's order, but at a game's table,
// where every screen seats each member the same, the player keeps their own. Of two who stand too
// close, the one later in the room's order steps aside, which the plaza is told. Bots, which send no
// walks, are walked by every screen alike, seated or strolling, on the server's clock, and so is a
// member away at a running game's table, seated where the game gives them. The room is followed
// with no plaza drawn too, for the 2D plaza's list of who's there, and for a plaza drawn later. A
// player the room put in its audience isn't in it: their plaza is their own. A stay that stopped
// keeps the room as it last was under the pause, its bots where they are, until it's in again.
import type { RoomConnection, RoomSnapshot, Timers } from '@partydita/core';
import type { Plaza, PlazaMember, SeatRef, TableId, Walk } from '@partydita/plaza';
import { sameCharacter } from '@partydita/plaza/characters';
import { readCharacterKey, type Walk as RoomWalk, type ServerMessage } from '@partydita/protocol';
import { botSeats, LONG_AGO, nextBotWalk, placeOf, type BotWalk } from './botWalks';
import { flatSit, flatSitIn, flatStand, flatStandBy } from './flatSeat';
import { gameSeat, gameTable } from './gameHost/seating';
import type { GameRegistry } from './gameHost/registry';
import { isMember, membersOf } from './roomMembers';
import { holdsRoom } from './roomPause';
import type { Rooms } from './rooms';
import { rosterOf, sameRoster, type Roster } from './roster';
import { sameSeat, seatOf, yieldsSeat } from './seats';
import { createWalkSender } from './walkSender';
import { fromRoomWalk, toRoomWalk } from './walkWire';

/** What following the room asks of a plaza. */
export type RoomPlaza = Pick<
	Plaza,
	'onWalk' | 'setMember' | 'moveMember' | 'removeMember' | 'changeSeat' | 'setOrder'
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
	/** Whether a plaza is attached: the room, as it is, drawn in it. */
	readonly attached: boolean;
	/**
	 * Where the 2D plaza has the player while it shows in place of the 3D one: at `table`, sitting
	 * in a seat there that no member holds, or in the plaza, `null`, standing up where they sat. It
	 * has no ground to walk on, so they sit and stand at the seat's place, and a member earlier in
	 * the room's order who sits in their seat too keeps it, as with the plaza's: the player then
	 * takes another one free there, or stands up. A plaza attached meanwhile, hidden, tells the room
	 * nothing until `undefined` says it walks the player again, and where it has them goes out.
	 */
	setFlat(table: TableId | null | undefined): void;
}

export interface PlazaRoomOptions {
	/** The player's stay in a room, followed from its start. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	readonly timers: Timers;
	/** A clock in milliseconds that never goes back, such as `performance.now()`. */
	readonly now: () => number;
	/** The games this app has, at whose tables the members sit while one runs. */
	readonly games: GameRegistry;
	/**
	 * The words of the mark beside the name of one of Partydita's team, in the language on screen as
	 * the room's members are drawn.
	 */
	readonly teamMark: () => string;
}

/** The icon before the host's name over them, as the room's panel marks the host. */
const CROWN: NonNullable<PlazaMember['icon']> = 'crown';

/** A member's latest walk, and when it began, on `now`'s clock. */
interface Seen {
	readonly walk: Walk;
	readonly began: number;
}

/** Whether `walk` already has the player where `next` would: in the same seat, or standing there. */
function samePlace(walk: Walk | undefined, next: Walk): boolean {
	if (walk?.kind === 'sitting' && next.kind === 'sitting') return sameSeat(walk.seat, next.seat);
	return (
		walk?.kind === 'standing' &&
		next.kind === 'standing' &&
		walk.at.x === next.at.x &&
		walk.at.z === next.at.z
	);
}

export function createPlazaRoom({
	rooms,
	timers,
	now,
	games,
	teamMark,
}: PlazaRoomOptions): PlazaRoom {
	let connection: RoomConnection | undefined;
	let unfollow: (() => void) | undefined;
	// The room as it is, or as it last was while it opens again. None outside it, nor in its
	// audience, which the room passes no walks to and takes none from.
	let room: RoomSnapshot | undefined;
	// Each member's latest walk, kept while they're in the room, through its reopening: one missing
	// from a new `welcome` stays where they were.
	const seen = new Map<string, Seen>();
	// Each bot's walk on the server's clock, which every screen works out alike, kept in `seen` too.
	const bots = new Map<string, BotWalk>();
	// Takes each bot on to its stroll's next walk as it sets off.
	let strolling: number | undefined;
	let plaza: RoomPlaza | undefined;
	let release: (() => void) | undefined;
	// What the plaza was told of each member it draws.
	const drawn = new Map<string, PlazaMember>();
	// The player's walk, as the plaza or the 2D plaza last told it, and whether the 2D plaza did,
	// whose walk needs no plaza to stand for.
	let mine: Walk | undefined;
	let fromFlat = false;
	// The plaza's own, which goes out again once the 2D plaza no longer shows in its place.
	let walked: Walk | undefined;
	// The latest walk the room was told, kept after a plaza is let go: a plaza that can't draw any
	// more, as at a table, leaves the player in the seat the room has them in.
	let told: Walk | undefined;
	// The table the 2D plaza has the player at, or null in the plaza, while it shows.
	let flat: { readonly table: TableId | null } | undefined;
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

	/**
	 * Brings the plaza's members to the room's: added in its order, updated, and taken out; and the
	 * room's order, which says who steps aside.
	 */
	const draw = (): void => {
		if (!plaza) return;
		const members = new Map<string, PlazaMember>();
		const characters = new Map(room?.view.players.map((player) => [player.id, player.character]));
		const isBot = new Set(room ? membersOf(room).flatMap(({ id, bot }) => (bot ? [id] : [])) : []);
		for (const { id, name, away, you, team, crown } of roster) {
			// A key this app can't draw counts as none: the member wears their id's.
			const character = readCharacterKey(characters.get(id) ?? null);
			// A bot gives its seat up to a person, and every screen then moves it on; it strolls on
			// its own, off the tables' seats; and the plaza's walkers stay as they are with it there,
			// so that a public room's table of bots doesn't empty the plaza.
			const bot = isBot.has(id);
			const mark = team ? { mark: teamMark() } : {};
			const icon = crown ? { icon: CROWN } : {};
			if (!you) {
				members.set(id, {
					name,
					...mark,
					...icon,
					away,
					character,
					givesUpSeat: bot,
					strolls: bot,
					sparesWalkers: bot,
				});
			}
		}
		for (const id of drawn.keys()) {
			if (members.has(id)) continue;
			drawn.delete(id);
			plaza.removeMember(id);
		}
		for (const [id, member] of members) {
			const was = drawn.get(id);
			if (
				was?.name === member.name &&
				was.mark === member.mark &&
				was.icon === member.icon &&
				was.away === member.away &&
				was.givesUpSeat === member.givesUpSeat &&
				was.strolls === member.strolls &&
				sameCharacter(was.character, member.character)
			)
				continue;
			drawn.set(id, member);
			plaza.setMember(id, member);
			// In the same task, so that a new member is placed by their walk, not at the entrance.
			const walk = seen.get(id);
			if (!was && walk) plaza.moveMember(id, walk.walk, age(walk));
		}
		plaza.setOrder(roster.map(({ id }) => id));
	};

	/**
	 * The seats the room's other people sit in, or are on their way to, or with `ofBots`, the bots'
	 * seats, which a person may take when no other is free.
	 */
	const held = (ofBots = false): SeatRef[] => {
		const seats: SeatRef[] = [];
		for (const [id, { walk }] of seen) {
			const seat = seatOf(walk);
			if (seat && bots.has(id) === ofBots) seats.push(seat);
		}
		return seats;
	};

	/** The player's walk now, which goes out to the room and shows in the 2D plaza's list. */
	const place = (walk: Walk): void => {
		mine = walk;
		fromFlat = flat !== undefined;
		told = walk;
		sender.tell(toRoomWalk(walk));
		walkBots();
		tell();
		keepSeats();
	};

	/** Moves the player to another seat when a member earlier in the room's order sits in theirs. */
	const keepSeats = (): void => {
		const seat = seatOf(mine);
		if (!room || !seat || (!flat && (!plaza || reseating))) return;
		// At a game's table, where each one is is the game's, by the rule every screen follows.
		if (gameSeat(room.view, games, room.you)?.table === seat.table) return;
		const order = room.view.players.map((player) => player.id);
		if (!yieldsSeat(order, room.you, seat, (id) => seatOf(seen.get(id)?.walk))) return;
		if (flat) {
			// The 2D plaza has no plaza to ask: it takes another seat free there itself, or one a
			// bot holds, or, with every seat held by people, stands the player up where they sat.
			const next = flatSit(seat.table, held(), undefined, held(true)) ?? flatStand(seat);
			if (next) place(next);
		} else if (plaza) {
			reseating = true;
			plaza.changeSeat();
		}
	};

	/**
	 * Puts the player where a game gives them at its table where the 2D plaza has them, in their seat
	 * or standing by the table past its seats, as the 3D plaza would, and says whether a game does.
	 */
	const keepGameSeat = (): boolean => {
		if (!flat?.table || !room) return false;
		const own = gameSeat(room.view, games, room.you);
		if (own?.table !== flat.table) return false;
		// Past the table's seats, they stand by it, never in a seat the game gives another.
		const next = flatSitIn(own) ?? flatStandBy(own.table);
		if (!samePlace(mine, next)) place(next);
		return true;
	};

	/**
	 * Walks each bot as every screen does, from the room, the members' walks and the server's clock,
	 * and again as its stroll's next walk sets off.
	 */
	const walkBots = (): void => {
		if (strolling !== undefined) timers.clearTimeout(strolling);
		strolling = undefined;
		const time = connection?.clock.now() ?? null;
		if (!room || time === null) return;
		const { you } = room;
		const seats = botSeats(room, games, (id) => (id === you ? mine : seen.get(id)?.walk));
		let soonest = Infinity;
		for (const { id, bot } of membersOf(room)) {
			if (!bot) continue;
			const was = bots.get(id);
			const next = nextBotWalk(id, was, seats.get(id), time);
			if (next.until !== null) soonest = Math.min(soonest, next.until);
			if (next === was) continue;
			bots.set(id, next);
			// On this screen's clock, so that it ages as every member's walk does.
			const walk: Seen = { walk: next.walk, began: now() - (time - next.began) };
			seen.set(id, walk);
			if (drawn.has(id)) plaza?.moveMember(id, walk.walk, age(walk));
		}
		if (soonest === Infinity) return;
		strolling = timers.setTimeout(
			() => {
				strolling = undefined;
				walkBots();
				tell();
			},
			Math.max(0, soonest - time),
		);
	};

	/**
	 * Seats each member away who sits at the running game's table, or is on their way to a seat
	 * there, in the seat the game gives them, or past its seats by the table, as every screen seats a
	 * bot: their client, gone, can't move them as the seats change, as when someone ahead of them
	 * leaves, and the seat it left them in may be another's now.
	 */
	const seatAway = (): void => {
		if (!room) return;
		const table = gameTable(room.view, games);
		if (table === undefined) return;
		for (const { id, away } of membersOf(room)) {
			const sat = away ? seatOf(seen.get(id)?.walk) : undefined;
			const seat = sat?.table === table ? gameSeat(room.view, games, id) : undefined;
			if (!sat || !seat || sameSeat(sat, seat)) continue;
			const walk: Seen = { walk: { kind: 'sitting', at: placeOf(seat), seat }, began: LONG_AGO };
			seen.set(id, walk);
			const member = drawn.get(id);
			if (!plaza || !member) continue;
			// The plaza holds a member away still where they were: told of them anew, it draws them
			// in their seat at once.
			plaza.removeMember(id);
			plaza.setMember(id, member);
			plaza.moveMember(id, walk.walk, age(walk));
		}
	};

	const see = (next: RoomSnapshot | undefined): void => {
		if (next === room) return;
		room = next;
		// Members who left take their walks with them.
		const here = new Set(next?.view.players.map((player) => player.id));
		for (const id of seen.keys()) if (!here.has(id)) seen.delete(id);
		for (const id of bots.keys()) if (!here.has(id)) bots.delete(id);
		walkBots();
		tell();
		draw();
		seatAway();
		keepGameSeat();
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
		walkBots();
		seatAway();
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
			if ('room' in state) see(isMember(state.room) ? state.room : undefined);
			else if (!holdsRoom(state)) see(undefined);
			else if (strolling !== undefined) {
				timers.clearTimeout(strolling);
				strolling = undefined;
			}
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
		get attached() {
			return plaza !== undefined;
		},
		attach(next) {
			release?.();
			plaza = next;
			draw();
			// Told at once, where the player is now: a plaza drawn after the room's `welcome`, or in
			// place of another, has the player somewhere the room doesn't know.
			const stopWalks = next.onWalk((walk) => {
				walked = walk;
				reseating = false;
				// Hidden behind the 2D plaza, it keeps where it has the player for when it shows again.
				if (!flat) place(walk);
			});
			const letGo = (): void => {
				if (release !== letGo) return;
				release = undefined;
				stopWalks();
				plaza = undefined;
				walked = undefined;
				drawn.clear();
				reseating = false;
				if (fromFlat) return;
				// With no plaza, the player is nowhere to tell.
				mine = undefined;
				sender.forget();
				tell();
			};
			release = letGo;
			return letGo;
		},
		setFlat(table) {
			if (table === undefined) {
				if (!flat) return;
				flat = undefined;
				// The plaza walks the player again: from where it has them, which the room is told.
				if (walked) place(walked);
				return;
			}
			if (flat?.table === table) return;
			flat = { table };
			const seat = seatOf(mine);
			if (table === null) {
				const stand = seat && flatStand(seat);
				if (stand) place(stand);
				return;
			}
			if (keepGameSeat()) return;
			// The seat the room has the player in, if it's at this table, as a plaza that lost its
			// context there leaves them.
			const sit = flatSit(table, held(), seat ?? seatOf(told), held(true));
			if (sit) place(sit);
		},
	};
}
