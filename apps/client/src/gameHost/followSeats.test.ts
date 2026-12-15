import type { RoomConnection, RoomConnectionState, RoomSnapshot } from '@partydita/core';
import type { TableId } from '@partydita/plaza';
import {
	GAME_OVER_PHASE,
	type GameState,
	type PlayerRole,
	type RoomPlayer,
	type RoomRef,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { RoomsState } from '../rooms';
import type { View } from '../views';
import { seatAtGames } from './followSeats';
import { fakeCard } from './fakeCard';
import type { GameRegistry } from './registry';

const ROOM: RoomRef = { roomId: 'c4'.repeat(32), code: 'KMRT' };
const GAMES: GameRegistry = {
	impostor: {
		name: { en: 'A game', es: '[es] A game', pt: '[pt] A game' },
		card: fakeCard(),
		load: () => new Promise(() => {}),
		available: true,
	},
};
const IMPOSTOR: GameState = { id: 'impostor', phase: 'role_reveal', deadline: null, view: {} };

const member = (id: string, role: PlayerRole = 'player'): RoomPlayer => ({
	id,
	name: id,
	role,
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

interface RoomOptions {
	readonly game?: GameState | null;
	readonly players?: readonly RoomPlayer[];
	readonly audience?: true;
	/** A public room, where only those it seats in its game play it. */
	readonly public?: true;
}

/** Ana, Beto (the player) and Cata, with `game` running. */
function roomWith({
	game = IMPOSTOR,
	players = [member('ana'), member('beto'), member('cata')],
	audience,
	public: open,
}: RoomOptions = {}): RoomSnapshot {
	return {
		you: 'beto',
		seq: 1,
		view: {
			id: 'room-1',
			code: ROOM.code,
			seq: 1,
			step: 1,
			hostId: open ? null : 'ana',
			contentLocale: 'en',
			...(open ? { public: true } : {}),
			players,
			selectedGame: null,
			game,
			lastResult: null,
			session: { played: 0, since: null, awardsFrom: 5 },
			audience: {
				top: [],
				last: null,
				invite: null,
				first: false,
				count: 0,
				hands: [],
				seats: 0,
				hostPicks: false,
			},
		},
		private: null,
		online: players.map(({ id }) => id),
		...(audience ? { audience: { points: 0 } } : {}),
	};
}

function setUp() {
	let roomsState: RoomsState = { kind: 'finding', way: 'mine' };
	const roomRuns = new Set<(state: RoomsState) => void>();
	const rooms = {
		subscribe(run: (state: RoomsState) => void) {
			roomRuns.add(run);
			run(roomsState);
			return () => void roomRuns.delete(run);
		},
	};
	const seated: string[] = [];
	const watched: string[] = [];
	// How often the player was taken back to the plaza.
	let sentBack = 0;
	let view: View = { kind: 'plaza' };
	const views = {
		get state() {
			return { view };
		},
		seatAt(table: TableId, seat: number) {
			seated.push(`${table} ${seat}`);
			view = { kind: 'table', table, plazaHidden: false, audience: false };
		},
		watch(table: TableId) {
			watched.push(table);
			view = { kind: 'table', table, plazaHidden: false, audience: true };
		},
		back() {
			if (view.kind !== 'table') return;
			sentBack += 1;
			view = { kind: 'plaza' };
		},
	};
	seatAtGames(rooms, GAMES, views);
	/** The player gets into the room: a stay the test moves from one state to the next. */
	const enter = () => {
		let state: RoomConnectionState = { phase: 'connecting' };
		const runs = new Set<(state: RoomConnectionState) => void>();
		const connection = {
			subscribe(run: (state: RoomConnectionState) => void) {
				runs.add(run);
				run(state);
				return () => void runs.delete(run);
			},
		} as RoomConnection;
		roomsState = { kind: 'room', room: ROOM, way: 'code', connection };
		for (const run of [...roomRuns]) run(roomsState);
		const set = (next: RoomConnectionState): void => {
			state = next;
			for (const run of [...runs]) run(state);
		};
		return {
			in: (room: RoomSnapshot) => set({ phase: 'in', room }),
			reconnecting: (room: RoomSnapshot) => set({ phase: 'reconnecting', room }),
			out: () => set({ phase: 'out', exit: { why: 'left' } }),
		};
	};
	return {
		seated,
		watched,
		sentBack: () => sentBack,
		view: () => view,
		enter,
		/** The player goes back to the plaza. */
		back: () => void (view = { kind: 'plaza' }),
		/** The player sits at the table in their own plaza, as no game asks. */
		sit: (table: TableId) =>
			void (view = { kind: 'table', table, plazaHidden: false, audience: false }),
		/** The player goes to watch the game at the table from the room's audience, as Play does. */
		watch: (table: TableId) =>
			void (view = { kind: 'table', table, plazaHidden: false, audience: true }),
	};
}

describe('seatAtGames', () => {
	it('seats the player in their seat at the game’s table as a game starts', () => {
		const { seated, enter } = setUp();
		const stay = enter();
		stay.in(roomWith({ game: null }));
		expect(seated).toEqual([]);
		stay.in(roomWith());
		expect(seated).toEqual(['games 1']);
	});

	it('seats the player as they come into a room where a game runs', () => {
		const { seated, enter } = setUp();
		enter().in(roomWith());
		expect(seated).toEqual(['games 1']);
	});

	it('seats one who only watches in the seats after those who play', () => {
		const { seated, enter } = setUp();
		const players = [member('beto', 'spectator'), member('ana'), member('cata')];
		enter().in(roomWith({ players }));
		expect(seated).toEqual(['games 2']);
	});

	it('seats the player once, through the room’s changes and its reconnections', () => {
		const { seated, enter, back } = setUp();
		const stay = enter();
		stay.in(roomWith());
		back();
		stay.in(roomWith({ game: { ...IMPOSTOR, phase: 'clues' } }));
		stay.reconnecting(roomWith());
		stay.in(roomWith());
		expect(seated).toEqual(['games 1']);
	});

	it('moves the player at the game’s table as their seat changes, and not elsewhere', () => {
		const { seated, enter, back } = setUp();
		const stay = enter();
		stay.in(roomWith());
		stay.in(roomWith({ players: [member('beto'), member('cata')] }));
		expect(seated).toEqual(['games 1', 'games 0']);
		back();
		stay.in(roomWith());
		expect(seated).toEqual(['games 1', 'games 0']);
	});

	it('seats the player again as the next game starts, and as a stay starts again', () => {
		const { seated, enter } = setUp();
		const stay = enter();
		stay.in(roomWith());
		stay.in(roomWith({ game: null }));
		stay.in(roomWith());
		stay.out();
		stay.in(roomWith());
		expect(seated).toEqual(['games 1', 'games 1', 'games 1']);
	});

	it('seats the player again as the room starts the same game again from its podium', () => {
		const { seated, enter, back } = setUp();
		const stay = enter();
		stay.in(roomWith());
		back();
		stay.in(roomWith({ game: { ...IMPOSTOR, phase: GAME_OVER_PHASE } }));
		expect(seated).toEqual(['games 1']);
		stay.in(roomWith());
		expect(seated).toEqual(['games 1', 'games 1']);
	});

	it('seats nobody for a game this app doesn’t have, nor in the room’s audience', () => {
		const { seated, watched, enter } = setUp();
		enter().in(roomWith({ game: { ...IMPOSTOR, id: 'quiz' } }));
		enter().in(roomWith({ audience: true, game: { ...IMPOSTOR, id: 'quiz' } }));
		enter().in(roomWith({ audience: true }));
		expect(seated).toEqual([]);
		expect(watched).toEqual(['games']);
	});
});

describe('seatAtGames, from the room’s audience', () => {
	it('takes the player to watch a game as it starts, and as they come in while one runs', () => {
		const { seated, watched, enter } = setUp();
		const stay = enter();
		stay.in(roomWith({ audience: true, game: null }));
		expect(watched).toEqual([]);
		stay.in(roomWith({ audience: true }));
		expect(watched).toEqual(['games']);
		enter().in(roomWith({ audience: true }));
		expect(watched).toEqual(['games', 'games']);
		expect(seated).toEqual([]);
	});

	it('takes them once, through the room’s changes and its reconnections, wherever they went', () => {
		const { watched, enter, back } = setUp();
		const stay = enter();
		stay.in(roomWith({ audience: true }));
		back();
		stay.in(roomWith({ audience: true, game: { ...IMPOSTOR, phase: 'clues' } }));
		stay.in(roomWith({ audience: true, players: [member('ana'), member('cata')] }));
		stay.reconnecting(roomWith({ audience: true }));
		stay.in(roomWith({ audience: true }));
		expect(watched).toEqual(['games']);
	});

	it('takes them to watch again as the room starts the same game again from its podium', () => {
		const { watched, enter, back } = setUp();
		const stay = enter();
		stay.in(roomWith({ audience: true, game: { ...IMPOSTOR, phase: GAME_OVER_PHASE } }));
		back();
		stay.in(roomWith({ audience: true }));
		expect(watched).toEqual(['games', 'games']);
	});

	it('takes a member who moves to the audience mid-game to watch it', () => {
		const { seated, watched, enter } = setUp();
		const stay = enter();
		stay.in(roomWith());
		stay.in(roomWith({ audience: true, players: [member('ana'), member('cata')] }));
		expect(seated).toEqual(['games 1']);
		expect(watched).toEqual(['games']);
	});

	it('takes them back to the plaza as the game they watch ends, and from nowhere else', () => {
		const { watched, sentBack, view, enter, back, sit } = setUp();
		const stay = enter();
		stay.in(roomWith({ audience: true }));
		stay.in(roomWith({ audience: true, game: null }));
		expect(sentBack()).toBe(1);
		expect(view()).toEqual({ kind: 'plaza' });
		// Back in the plaza by themselves, or at the table of their own plaza, they stay.
		stay.in(roomWith({ audience: true }));
		back();
		stay.in(roomWith({ audience: true, game: null }));
		stay.in(roomWith({ audience: true }));
		sit('games');
		stay.in(roomWith({ audience: true, game: null }));
		expect(sentBack()).toBe(1);
		expect(watched).toEqual(['games', 'games', 'games']);
	});

	it('seats a player who took a seat from the audience as the next game starts', () => {
		const { seated, watched, enter } = setUp();
		const stay = enter();
		stay.in(roomWith({ audience: true, game: null }));
		stay.in(roomWith({ game: null }));
		stay.in(roomWith());
		expect(watched).toEqual([]);
		expect(seated).toEqual(['games 1']);
	});
});

describe('seatAtGames, in a public room', () => {
	const PLAYING = [member('ana'), member('beto'), member('cata')];
	const WATCHING = [member('ana'), member('beto', 'spectator'), member('cata')];

	it('takes the player to the game as it starts where the room seated them in it', () => {
		const { seated, enter } = setUp();
		const stay = enter();
		stay.in(roomWith({ public: true, game: null }));
		stay.in(roomWith({ public: true, players: PLAYING }));
		expect(seated).toEqual(['games 1']);
	});

	it('never takes one it didn’t seat from the plaza, as the game starts or as its rounds go on', () => {
		const { seated, view, enter } = setUp();
		const stay = enter();
		stay.in(roomWith({ public: true, game: null }));
		stay.in(roomWith({ public: true, players: WATCHING }));
		stay.in(roomWith({ public: true, players: WATCHING, game: { ...IMPOSTOR, phase: 'clues' } }));
		enter().in(roomWith({ public: true, players: WATCHING }));
		expect(seated).toEqual([]);
		expect(view()).toEqual({ kind: 'plaza' });
	});

	it('moves one who sat at its table mid-game to their seat as the room seats them', () => {
		const { seated, enter, sit } = setUp();
		const stay = enter();
		stay.in(roomWith({ public: true, players: WATCHING }));
		sit('games');
		stay.in(roomWith({ public: true, players: WATCHING }));
		expect(seated).toEqual([]);
		stay.in(roomWith({ public: true, players: PLAYING }));
		expect(seated).toEqual(['games 1']);
	});

	it('leaves one who stood up mid-game in the plaza as the next round goes on without them', () => {
		const { seated, enter, back } = setUp();
		const stay = enter();
		stay.in(roomWith({ public: true, players: PLAYING }));
		back();
		stay.in(roomWith({ public: true, players: WATCHING }));
		expect(seated).toEqual(['games 1']);
	});
});

describe('seatAtGames, from a public room’s audience', () => {
	// A full room's newcomer: in its audience, not one of its members.
	const MEMBERS = [member('ana'), member('cata')];
	const audience = (game: GameState | null = IMPOSTOR) =>
		roomWith({ public: true, audience: true, players: MEMBERS, game });

	it('never takes them to a game, as it starts, as they come in, or as the next one starts', () => {
		const { seated, watched, view, enter } = setUp();
		const stay = enter();
		stay.in(audience(null));
		stay.in(audience());
		stay.in(audience({ ...IMPOSTOR, phase: 'clues' }));
		stay.in(audience({ ...IMPOSTOR, phase: GAME_OVER_PHASE }));
		stay.in(audience());
		stay.in(audience(null));
		stay.in(audience());
		enter().in(audience());
		expect(watched).toEqual([]);
		expect(seated).toEqual([]);
		expect(view()).toEqual({ kind: 'plaza' });
	});

	it('leaves one who went to watch at its table there as the game ends, for the next one', () => {
		const { sentBack, view, enter, watch } = setUp();
		const watching = { kind: 'table', table: 'games', plazaHidden: false, audience: true };
		const stay = enter();
		stay.in(audience());
		watch('games');
		stay.in(audience(null));
		expect(sentBack()).toBe(0);
		expect(view()).toEqual(watching);
		stay.in(audience());
		expect(view()).toEqual(watching);
	});

	it('has one at its table in their own plaza watch the game as it starts there', () => {
		const { watched, enter, sit } = setUp();
		const stay = enter();
		stay.in(audience(null));
		sit('games');
		stay.in(audience());
		expect(watched).toEqual(['games']);
	});

	it('still takes a private room’s audience to each game, and back from it', () => {
		const { watched, sentBack, enter } = setUp();
		const stay = enter();
		stay.in(roomWith({ audience: true, players: MEMBERS }));
		stay.in(roomWith({ audience: true, players: MEMBERS, game: null }));
		stay.in(roomWith({ audience: true, players: MEMBERS }));
		expect(watched).toEqual(['games', 'games']);
		expect(sentBack()).toBe(1);
	});
});
