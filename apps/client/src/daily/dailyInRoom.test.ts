// The Daily Trivia in the player's room: its card shows to a member while the room waits for
// players, and in a public room's lobby with others in it too, never to its audience nor while a
// game runs; a game starting there closes its screen,
// and seats the player at the game's table; and one ending asks for today's status again, for a
// member, once, never on a timer.
import type { RoomConnection, RoomConnectionState, RoomSnapshot } from '@partydita/core';
import type { GameState, RoomPlayer, RoomRef } from '@partydita/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { seatAtGames } from '../gameHost/followSeats';
import { GAMES } from '../gameHost/registry';
import { createMenu } from '../menu';
import type { RoomsState } from '../rooms';
import { createViews } from '../views';
import { followRoomGames, showsDailyIn } from './dailyInRoom';

const ROOM: RoomRef = { roomId: 'd7'.repeat(32), code: 'KMRT' };
const QUIZ: GameState = { id: 'quiz', phase: 'question', deadline: null, view: {} };

const person = (id: string, extra: Partial<RoomPlayer> = {}): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
	...extra,
});

/**
 * Luna's room, with `others` too and `game` running; Luna in its audience where `audience`; a
 * public room where `open`.
 */
function roomWith({
	others = [],
	game = null,
	audience = false,
	open = false,
}: {
	others?: readonly RoomPlayer[];
	game?: GameState | null;
	audience?: boolean;
	open?: boolean;
} = {}): RoomSnapshot {
	const players = audience ? others : [person('luna'), ...others];
	return {
		you: 'luna',
		seq: 1,
		view: {
			id: ROOM.roomId,
			code: ROOM.code,
			seq: 1,
			step: 0,
			hostId: players[0]?.id ?? null,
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
				count: audience ? 1 : 0,
				hands: [],
				seats: 0,
				hostPicks: false,
			},
			bots: { max: 3, seats: 0, humansOnly: [] },
		},
		private: null,
		online: [...players.map(({ id }) => id), ...(audience ? ['luna'] : [])],
		...(audience ? { audience: { points: 0 } } : {}),
	};
}

/** A store the test moves along, as the rooms or a stay's connection. */
function store<T>(initial: T) {
	let state = initial;
	const runs = new Set<(state: T) => void>();
	return {
		subscribe(run: (state: T) => void) {
			runs.add(run);
			run(state);
			return () => void runs.delete(run);
		},
		get state() {
			return state;
		},
		set(next: T) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

describe('showsDailyIn', () => {
	it('shows the card to a member while the room waits for players', () => {
		expect(showsDailyIn(roomWith())).toBe(true);
		expect(showsDailyIn(roomWith({ others: [person('sol')] }))).toBe(false);
	});

	it('shows none to the room’s audience, nor while a game runs', () => {
		expect(showsDailyIn(roomWith({ audience: true }))).toBe(false);
		expect(showsDailyIn(roomWith({ game: QUIZ }))).toBe(false);
	});

	it('shows the card in a public room’s lobby, with others in it too', () => {
		expect(showsDailyIn(roomWith({ open: true }))).toBe(true);
		const lively = [person('sol'), person('ana'), person('beto'), person('caro')];
		expect(showsDailyIn(roomWith({ others: lively, open: true }))).toBe(true);
	});

	it('shows none in a public room while a game runs, nor to its audience', () => {
		expect(showsDailyIn(roomWith({ others: [person('sol')], game: QUIZ, open: true }))).toBe(false);
		expect(showsDailyIn(roomWith({ others: [person('sol')], audience: true, open: true }))).toBe(
			false,
		);
	});
});

describe('followRoomGames', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	/** The player in no room yet, the Daily Trivia's screen open over the plaza, and the room's games followed. */
	function setUp() {
		const rooms = store<RoomsState>({ kind: 'finding', way: 'mine' });
		const screen = createMenu();
		const views = createViews(() => screen.open);
		const ask = vi.fn(async () => ({ kind: 'off' as const }));
		seatAtGames(rooms, GAMES, views);
		followRoomGames({ rooms, status: { ask }, screen });
		/** The player gets into the room: a stay the test moves from one state to the next. */
		const enter = (room: RoomSnapshot) => {
			const stay = store<RoomConnectionState>({ phase: 'in', room });
			rooms.set({
				kind: 'room',
				room: ROOM,
				way: 'code',
				connection: stay as unknown as RoomConnection,
			});
			return stay;
		};
		return { rooms, views, screen, ask, enter };
	}

	it('closes the screen as a game starts, and seats the player at its table', () => {
		const { views, screen, enter } = setUp();
		const stay = enter(roomWith());
		screen.setOpen(true);
		stay.set({ phase: 'in', room: roomWith({ others: [person('sol')] }) });
		expect(screen.open).toBe(true);
		stay.set({ phase: 'in', room: roomWith({ others: [person('sol')], game: QUIZ }) });
		expect(screen.open).toBe(false);
		expect(views.state.view).toMatchObject({ kind: 'table', audience: false });
	});

	it('closes it for a player who comes into a room where a game runs', () => {
		const { views, screen, enter } = setUp();
		screen.setOpen(true);
		enter(roomWith({ others: [person('sol')], game: QUIZ }));
		expect(screen.open).toBe(false);
		expect(views.state.view.kind).toBe('table');
	});

	it('closes it in the room’s audience too, who are taken to watch the game', () => {
		const { views, screen, enter } = setUp();
		const stay = enter(roomWith({ audience: true, others: [person('sol'), person('caro')] }));
		screen.setOpen(true);
		stay.set({
			phase: 'in',
			room: roomWith({ audience: true, others: [person('sol'), person('caro')], game: QUIZ }),
		});
		expect(screen.open).toBe(false);
		expect(views.state.view).toMatchObject({ kind: 'table', audience: true });
	});

	it('leaves it open while no game starts, the room going on under it', () => {
		const { screen, enter } = setUp();
		const stay = enter(roomWith());
		screen.setOpen(true);
		stay.set({ phase: 'reconnecting', room: roomWith() });
		stay.set({ phase: 'in', room: roomWith({ others: [person('sol')] }) });
		vi.advanceTimersByTime(10 * 60_000);
		expect(screen.open).toBe(true);
	});

	it('asks for today’s status again as a game ends, once, and never on a timer', () => {
		const { ask, enter } = setUp();
		const stay = enter(roomWith({ others: [person('sol')] }));
		stay.set({ phase: 'in', room: roomWith({ others: [person('sol')], game: QUIZ }) });
		vi.advanceTimersByTime(10 * 60_000);
		expect(ask).not.toHaveBeenCalled();
		stay.set({ phase: 'in', room: roomWith({ others: [person('sol')] }) });
		stay.set({ phase: 'in', room: roomWith() });
		vi.advanceTimersByTime(10 * 60_000);
		expect(ask).toHaveBeenCalledTimes(1);
	});

	it('asks nothing as a game ends in the room’s audience, where the card never shows', () => {
		const { ask, enter } = setUp();
		const others = [person('sol'), person('caro')];
		const stay = enter(roomWith({ audience: true, others, game: QUIZ }));
		stay.set({ phase: 'in', room: roomWith({ audience: true, others }) });
		expect(ask).not.toHaveBeenCalled();
	});

	it('asks nothing for a stay that ends, nor for the next room’s lobby', () => {
		const { rooms, ask, enter } = setUp();
		const stay = enter(roomWith({ others: [person('sol')], game: QUIZ }));
		stay.set({ phase: 'out', exit: { why: 'left' } });
		rooms.set({ kind: 'finding', way: 'mine' });
		enter(roomWith());
		expect(ask).not.toHaveBeenCalled();
	});
});
