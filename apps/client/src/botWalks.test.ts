import type { RoomSnapshot } from '@partydita/core';
import type { Place, SeatRef, Walk } from '@partydita/plaza';
import { seatPlaces, standPlace } from '@partydita/plaza/seats';
import { strollAt, walkedTo } from '@partydita/plaza/stroll';
import type { GameState, RoomPlayer } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { botPlace, botSeats, LONG_AGO, nextBotWalk, type BotWalk } from './botWalks';
import type { GameRegistry } from './gameHost/registry';

const GAMES: GameRegistry = {
	impostor: {
		name: { en: 'A game', es: '[es] A game' },
		load: () => new Promise(() => {}),
		table: 'impostor',
		available: true,
	},
};

const IMPOSTOR: GameState = { id: 'impostor', phase: 'clues', deadline: null, view: {} };
const NOW = Date.UTC(2026, 10, 8, 12);

const member = (id: string): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform: id.startsWith('@bot') ? 'bot' : 'web',
	avatar: null,
	character: null,
	level: 1,
});

/** A room with `ids` in its order, the first hosting, and `game` running, if any. */
function roomOf(ids: readonly string[], game: GameState | null = null): RoomSnapshot {
	return {
		you: 'beto',
		seq: 1,
		view: {
			id: 'room-1',
			code: 'KMRT',
			seq: 1,
			step: 0,
			hostId: ids[0] ?? null,
			players: ids.map(member),
			contentLocale: 'en',
			selectedGame: null,
			game,
			lastResult: null,
			audience: { count: 0 },
		},
		private: null,
		online: ids.filter((id) => !id.startsWith('@bot')),
	};
}

const sitting = (seat: SeatRef): Walk => ({ kind: 'sitting', at: { x: 0, z: 0 }, seat });
const impostor = (seat: number): SeatRef => ({ table: 'impostor', seat });
const walksOf =
	(walks: Readonly<Record<string, Walk>>) =>
	(id: string): Walk | undefined =>
		walks[id];

describe('botSeats', () => {
	const IDS = ['ana', '@bot:1', 'beto', '@bot:2'];

	it('seats the bots as the game running seats them, whoever sits where', () => {
		const seats = botSeats(roomOf(IDS, IMPOSTOR), GAMES, walksOf({ beto: sitting(impostor(1)) }));
		expect(Object.fromEntries(seats)).toEqual({ '@bot:1': impostor(1), '@bot:2': impostor(3) });
	});

	it('seats no bot while a game this app doesn’t have runs, nor while the host stands', () => {
		const other: GameState = { ...IMPOSTOR, id: 'trivia' };
		expect(botSeats(roomOf(IDS, other), GAMES, walksOf({})).size).toBe(0);
		expect(botSeats(roomOf(IDS), GAMES, walksOf({ beto: sitting(impostor(0)) })).size).toBe(0);
	});

	it('seats no bot while the host sits at a table with no game this app has', () => {
		const walks = walksOf({ ana: sitting({ table: 'trivia', seat: 0 }) });
		expect(botSeats(roomOf(IDS), GAMES, walks).size).toBe(0);
	});

	it('seats the bots where the host sits in its lobby, in the seats no person holds', () => {
		const walks = walksOf({
			ana: sitting(impostor(2)),
			beto: sitting(impostor(0)),
			// Another bot's walk counts for nothing: bots give way only to people.
			'@bot:2': sitting(impostor(1)),
		});
		const seats = botSeats(roomOf(IDS), GAMES, walks);
		expect(Object.fromEntries(seats)).toEqual({ '@bot:1': impostor(1), '@bot:2': impostor(3) });
	});

	it('stands the bots by the table past its seats, in the room’s order', () => {
		const people = seatPlaces('impostor').map((_, seat) => `p${seat}`);
		const walks = Object.fromEntries(people.map((id, seat) => [id, sitting(impostor(seat))]));
		const seats = botSeats(roomOf([...people, '@bot:1', '@bot:2']), GAMES, walksOf(walks));
		const past = seatPlaces('impostor').length;
		expect(Object.fromEntries(seats)).toEqual({
			'@bot:1': impostor(past),
			'@bot:2': impostor(past + 1),
		});
	});
});

describe('nextBotWalk', () => {
	const apart = (a: Place, b: Place): number => Math.hypot(a.x - b.x, a.z - b.z);

	it('strolls a bot with no seat, taking each of its stroll’s walks as it sets off', () => {
		const first = nextBotWalk('@bot:1', undefined, undefined, NOW);
		const step = strollAt('@bot:1', NOW);
		expect(first).toEqual({ walk: step.walk, began: step.began, until: step.next });
		expect(nextBotWalk('@bot:1', first, undefined, step.next - 1)).toBe(first);
		const next = strollAt('@bot:1', step.next);
		expect(nextBotWalk('@bot:1', first, undefined, step.next).walk).toEqual(next.walk);
	});

	it('places a bot found with a seat in it, as if it sat down long ago', () => {
		expect(nextBotWalk('@bot:1', undefined, impostor(2), NOW)).toEqual({
			walk: { kind: 'sitting', at: seatPlaces('impostor')[2], seat: impostor(2) },
			began: LONG_AGO,
			until: null,
		});
	});

	it('walks a strolling bot to its seat from where its stroll has it', () => {
		const strolling = nextBotWalk('@bot:1', undefined, undefined, NOW);
		const time = strolling.began + 2_000;
		const seated = nextBotWalk('@bot:1', strolling, impostor(1), time);
		expect(seated.walk.kind).toBe('sitting');
		expect(seated.began).toBe(time);
		expect(seated.until).toBeNull();
		const { at, to } = strolling.walk as { at: Place; to: Place };
		expect(apart(seated.walk.at, walkedTo(at, to, 2))).toBeLessThan(1e-9);
		// In that seat, or on its way there, it goes on.
		expect(nextBotWalk('@bot:1', seated, impostor(1), time + 60_000)).toBe(seated);
	});

	it('walks a seated bot to another seat from its own', () => {
		const seated = nextBotWalk('@bot:1', undefined, impostor(2), NOW);
		const moved = nextBotWalk('@bot:1', seated, impostor(1), NOW);
		expect(moved).toEqual({
			walk: { kind: 'sitting', at: seatPlaces('impostor')[2], seat: impostor(1) },
			began: NOW,
			until: null,
		});
	});

	it('gets a seated bot up and walks it to where its stroll goes, then strolls it', () => {
		const seated = nextBotWalk('@bot:1', undefined, impostor(2), NOW);
		const up = nextBotWalk('@bot:1', seated, undefined, NOW);
		const step = strollAt('@bot:1', NOW);
		expect(up).toEqual({
			walk: { kind: 'walking', at: seatPlaces('impostor')[2], to: step.walk.to },
			began: NOW,
			until: step.next,
		});
		expect(nextBotWalk('@bot:1', up, undefined, step.next - 1)).toBe(up);
		expect(nextBotWalk('@bot:1', up, undefined, step.next).walk).toEqual(
			strollAt('@bot:1', step.next).walk,
		);
	});
});

describe('botPlace', () => {
	it('places a bot by its walk: along a stroll, in a seat, and by a table past its seats', () => {
		const from = { x: -8, z: 6 };
		const to = { x: 10, z: -1 };
		const strolling: BotWalk = { walk: { kind: 'walking', at: from, to }, began: NOW, until: null };
		expect(botPlace(strolling, NOW + 1_500)).toEqual(walkedTo(from, to, 1.5));
		const seated = (seat: number): BotWalk => ({
			walk: { kind: 'sitting', at: from, seat: impostor(seat) },
			began: LONG_AGO,
			until: null,
		});
		expect(botPlace(seated(0), NOW)).toEqual(seatPlaces('impostor')[0]);
		expect(botPlace(seated(seatPlaces('impostor').length), NOW)).toEqual(standPlace('impostor'));
	});
});
