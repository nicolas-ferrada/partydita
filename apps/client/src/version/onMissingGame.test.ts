import type { RoomConnection, RoomConnectionState, RoomSnapshot } from '@partydita/core';
import type { RoomRef, RoomView } from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import { fakeCard } from '../gameHost/fakeCard';
import type { GameEntry, GameRegistry } from '../gameHost/registry';
import type { RoomsState } from '../rooms';
import { checkVersionOnMissingGame } from './onMissingGame';

const LUNA = 'p-5b0f3c2e';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

const QUIZ: GameEntry = {
	name: { en: 'Trivia night', es: '[es] Trivia night', pt: '[pt] Trivia night' },
	card: fakeCard(),
	load: () => new Promise(() => {}),
	available: true,
};

// This app has Trivia alone.
const REGISTRY: GameRegistry = { quiz: QUIZ };

const LOBBY: RoomView = {
	id: ROOM.roomId,
	code: ROOM.code,
	seq: 1,
	step: 0,
	hostId: LUNA,
	players: [
		{
			id: LUNA,
			name: 'Luna',
			role: 'player',
			platform: 'web',
			avatar: null,
			character: null,
			level: 1,
		},
	],
	contentLocale: 'en',
	selectedGame: { id: 'quiz', options: {} },
	game: null,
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
};

/** The room as the stay has it, `phase` in it, with its view changed by `view`. */
const stayWith = (
	view: Partial<RoomView>,
	phase: 'in' | 'reconnecting' = 'in',
): RoomConnectionState => {
	const room: RoomSnapshot = {
		you: LUNA,
		seq: 1,
		view: { ...LOBBY, ...view },
		private: null,
		online: [LUNA],
	};
	return { phase, room };
};

const running = (id: string): Partial<RoomView> => ({
	game: { id, phase: 'play', deadline: null, view: {} },
});

/** A store the test moves along, as the rooms or a stay's connection. */
function store<T>(initial: T) {
	let state = initial;
	const runs = new Set<(state: T) => void>();
	return {
		subscribe(run: (state: T) => void) {
			runs.add(run);
			run(state);
			return () => {
				runs.delete(run);
			};
		},
		set(next: T) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

/** A player in a room's lobby, and the version watch's checks now. */
function setUp(first: RoomConnectionState = stayWith({})) {
	const stay = store<RoomConnectionState>(first);
	const connection = stay as unknown as RoomConnection;
	const rooms = store<RoomsState>({ kind: 'room', room: ROOM, way: 'code', connection });
	const checkNow = vi.fn();
	checkVersionOnMissingGame(rooms, REGISTRY, { checkNow });
	return { stay, rooms, connection, checkNow };
}

describe('checkVersionOnMissingGame', () => {
	it('checks nothing while the room names only games this app has', () => {
		const { stay, checkNow } = setUp();
		stay.set(stayWith(running('quiz')));
		stay.set(stayWith({ selectedGame: null }));
		expect(checkNow).not.toHaveBeenCalled();
	});

	it('checks at once as the room runs a game this app doesn’t have, mid-game included', () => {
		const { stay, checkNow } = setUp(stayWith(running('quiz')));
		stay.set(stayWith(running('a_newer_game')));
		expect(checkNow).toHaveBeenCalledOnce();
	});

	it('checks at once as the room picks a game this app doesn’t have', () => {
		const { stay, checkNow } = setUp();
		stay.set(stayWith({ selectedGame: { id: 'a_newer_game', options: {} } }));
		expect(checkNow).toHaveBeenCalledOnce();
	});

	it('checks at once for a room the player comes into that names one already', () => {
		const { checkNow } = setUp(stayWith(running('a_newer_game')));
		expect(checkNow).toHaveBeenCalledOnce();
	});

	it('checks once while the room goes on naming it, and again once it names one anew', () => {
		const { stay, checkNow } = setUp();
		stay.set(stayWith(running('a_newer_game')));
		stay.set(stayWith(running('a_newer_game'), 'reconnecting'));
		stay.set(
			stayWith({ ...running('a_newer_game'), selectedGame: { id: 'dilemma', options: {} } }),
		);
		expect(checkNow).toHaveBeenCalledOnce();
		stay.set(stayWith({}));
		stay.set(stayWith({ selectedGame: { id: 'dilemma', options: {} } }));
		expect(checkNow).toHaveBeenCalledTimes(2);
	});

	it('checks anew in the next stay', () => {
		const { stay, rooms, connection, checkNow } = setUp(stayWith(running('a_newer_game')));
		rooms.set({ kind: 'finding', way: 'mine' });
		rooms.set({ kind: 'room', room: ROOM, way: 'code', connection });
		stay.set(stayWith(running('a_newer_game')));
		expect(checkNow).toHaveBeenCalledTimes(2);
	});
});
