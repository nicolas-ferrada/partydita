import type { RoomSnapshot } from '@partydita/core';
import type { ImpostorOptions, RoomPlayer, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { changeImpostor, holdsImpostor, IMPOSTOR, impostorOptionsOf, lobbyOf } from './tableLobby';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const BOT = '@bot:1';

/** The Impostor's options as the room holds them, defaults filled in. */
const HELD: ImpostorOptions = {
	category: 'mix',
	region: '',
	rounds: 0,
	laps: 0,
	turnSec: 0,
	discussionSec: 60,
	voteSec: 30,
	timeScale: 1,
	hideWord: 'auto',
	gamer: false,
};

function player(id: string, name: string, extra: Partial<RoomPlayer> = {}): RoomPlayer {
	return {
		id,
		name,
		role: 'player',
		platform: 'web',
		avatar: null,
		character: null,
		level: 1,
		...extra,
	};
}

/** A lobby Sol hosts, with Luna and a bot, the Impostor picked, and room for 3 bots. */
function view(extra: Partial<RoomView> = {}): RoomView {
	return {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 7,
		step: 0,
		hostId: SOL,
		contentLocale: 'es',
		players: [
			player(SOL, 'Sol'),
			player(LUNA, 'Luna'),
			player(BOT, 'Robotina', { platform: 'bot', level: null }),
		],
		selectedGame: { id: IMPOSTOR, options: HELD },
		game: null,
		lastResult: null,
		audience: { count: 0 },
		bots: { max: 3, seats: 1, humansOnly: [] },
		...extra,
	};
}

/** The room as `you`'s connection keeps it. */
function snapshot(you: string, roomView: RoomView = view()): RoomSnapshot {
	return { you, seq: roomView.seq, view: roomView, private: null, online: [SOL, LUNA] };
}

describe('the lobby at a table', () => {
	it('lets the host pick and start, and tells everyone else who hosts', () => {
		expect(lobbyOf(snapshot(SOL), IMPOSTOR)).toMatchObject({ host: true, hostName: 'Sol' });
		expect(lobbyOf(snapshot(LUNA), IMPOSTOR)).toMatchObject({ host: false, hostName: 'Sol' });
	});

	it('follows the host’s role as the room hands it over', () => {
		const handed = snapshot(LUNA, view({ seq: 8, hostId: LUNA }));
		expect(lobbyOf(handed, IMPOSTOR)).toMatchObject({ host: true, hostName: 'Luna' });
	});

	it('shows the game the room picked, and the language of its words', () => {
		const lobby = lobbyOf(snapshot(LUNA), IMPOSTOR);
		expect(lobby.selected).toBe(IMPOSTOR);
		expect(lobby.contentLocale).toBe('es');
		expect(
			lobbyOf(snapshot(LUNA, view({ selectedGame: null })), IMPOSTOR).selected,
		).toBeUndefined();
	});

	it('lists who’s in the room, bots included', () => {
		const members = lobbyOf(snapshot(LUNA), IMPOSTOR).members;
		expect(members.map((member) => [member.name, member.bot])).toEqual([
			['Sol', false],
			['Luna', false],
			['Robotina', true],
		]);
	});

	it('lets the host add a bot while the room has fewer than it may', () => {
		expect(lobbyOf(snapshot(SOL), IMPOSTOR).bots).toEqual({ more: true, watch: false });
		const full = view({ bots: { max: 1, seats: 1, humansOnly: [] } });
		expect(lobbyOf(snapshot(SOL, full), IMPOSTOR).bots?.more).toBe(false);
	});

	it('says when bots only watch the table’s game', () => {
		const humans = view({ bots: { max: 3, seats: 0, humansOnly: [IMPOSTOR] } });
		expect(lobbyOf(snapshot(SOL, humans), IMPOSTOR).bots?.watch).toBe(true);
	});

	it('has no bots to add or take out once the room tells none, as during a game', () => {
		const { bots, ...during } = view();
		expect(lobbyOf(snapshot(SOL, view()), IMPOSTOR).bots).toBeDefined();
		expect(bots).toBeDefined();
		expect(lobbyOf(snapshot(SOL, during), IMPOSTOR).bots).toBeUndefined();
	});
});

describe('the Impostor’s options', () => {
	it('show the same on every screen, as the room holds them', () => {
		const picked = view({ selectedGame: { id: IMPOSTOR, options: { ...HELD, rounds: 2 } } });
		expect(impostorOptionsOf(snapshot(SOL, picked))).toEqual({ ...HELD, rounds: 2 });
		expect(impostorOptionsOf(snapshot(LUNA, picked))).toEqual({ ...HELD, rounds: 2 });
	});

	it('follow each change the room sends', () => {
		const before = snapshot(LUNA);
		const after = snapshot(
			LUNA,
			view({ seq: 8, selectedGame: { id: IMPOSTOR, options: { ...HELD, category: 'animals' } } }),
		);
		expect(impostorOptionsOf(before)?.category).toBe('mix');
		expect(impostorOptionsOf(after)?.category).toBe('animals');
	});

	it('are none while the room holds another game, or none', () => {
		const quiz = view({ selectedGame: { id: 'quiz', options: {} } });
		expect(impostorOptionsOf(snapshot(LUNA, quiz))).toBeUndefined();
		expect(impostorOptionsOf(snapshot(LUNA, view({ selectedGame: null })))).toBeUndefined();
	});

	it('are none when they’re off the API’s shape', () => {
		const broken = view({ selectedGame: { id: IMPOSTOR, options: { category: 3 } } });
		expect(impostorOptionsOf(snapshot(LUNA, broken))).toBeUndefined();
	});
});

describe('whether the room holds a change already', () => {
	it('is so when it holds the Impostor with every option the change names', () => {
		expect(holdsImpostor(snapshot(SOL), { rounds: 0, category: 'mix' })).toBe(true);
		expect(holdsImpostor(snapshot(SOL), { rounds: 2 })).toBe(false);
		expect(holdsImpostor(snapshot(SOL), { rounds: 0, category: 'animals' })).toBe(false);
	});

	it('isn’t so while it holds another game, or none', () => {
		const quiz = view({ selectedGame: { id: 'quiz', options: {} } });
		expect(holdsImpostor(snapshot(SOL, quiz), { rounds: 0 })).toBe(false);
		expect(holdsImpostor(undefined, { rounds: 0 })).toBe(false);
	});
});

describe('a change to the Impostor’s options', () => {
	it('goes out whole, over what the room holds, since one left out takes its default', () => {
		const action = changeImpostor(snapshot(SOL, view()), { category: 'animals' });
		expect(action?.type).toBe('room.select_game');
		expect(action?.payload).toEqual({
			gameId: IMPOSTOR,
			options: { ...HELD, category: 'animals' },
		});
	});

	it('picks the Impostor with only the change while the room holds another game', () => {
		const quiz = view({ selectedGame: { id: 'quiz', options: {} } });
		expect(changeImpostor(snapshot(SOL, quiz), { rounds: 2 })?.payload).toEqual({
			gameId: IMPOSTOR,
			options: { rounds: 2 },
		});
		expect(changeImpostor(undefined, { rounds: 5 })?.payload).toEqual({
			gameId: IMPOSTOR,
			options: { rounds: 5 },
		});
	});

	it('never goes out with an option the room wouldn’t take', () => {
		expect(changeImpostor(snapshot(SOL), { voteSec: 5 })).toBeNull();
		expect(changeImpostor(snapshot(SOL), { category: 'volcanoes' })).toBeNull();
	});
});
