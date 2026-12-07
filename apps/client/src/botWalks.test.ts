import type { RoomSnapshot } from '@partydita/core';
import type { Place, SeatRef, Walk } from '@partydita/plaza';
import { seatPlaces, standPlace } from '@partydita/plaza/seats';
import { strollAt, walkedTo } from '@partydita/plaza/stroll';
import type { GameState, RoomPlayer } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { botPlace, botSeats, LONG_AGO, nextBotWalk, type BotWalk } from './botWalks';
import { fakeCard } from './gameHost/fakeCard';
import type { GameRegistry } from './gameHost/registry';

const GAMES: GameRegistry = {
	impostor: {
		name: { en: 'A game', es: '[es] A game', pt: '[pt] A game' },
		card: fakeCard(),
		load: () => new Promise(() => {}),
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
		online: ids.filter((id) => !id.startsWith('@bot')),
	};
}

const sitting = (seat: SeatRef): Walk => ({ kind: 'sitting', at: { x: 0, z: 0 }, seat });
const impostor = (seat: number): SeatRef => ({ table: 'games', seat });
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

	it('seats no bot while the host sits at the table and this app has no game', () => {
		const walks = walksOf({ ana: sitting({ table: 'games', seat: 0 }) });
		expect(botSeats(roomOf(IDS), {}, walks).size).toBe(0);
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
		const people = seatPlaces('games').map((_, seat) => `p${seat}`);
		const walks = Object.fromEntries(people.map((id, seat) => [id, sitting(impostor(seat))]));
		const seats = botSeats(roomOf([...people, '@bot:1', '@bot:2']), GAMES, walksOf(walks));
		const past = seatPlaces('games').length;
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
			walk: { kind: 'sitting', at: seatPlaces('games')[2], seat: impostor(2) },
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
			walk: { kind: 'sitting', at: seatPlaces('games')[2], seat: impostor(1) },
			began: NOW,
			until: null,
		});
	});

	it('gets a seated bot up and walks it to where its stroll goes, until it gets there', () => {
		const seated = nextBotWalk('@bot:1', undefined, impostor(1), NOW);
		// Just before the stroll's next walk sets off, which it can't be on yet.
		const time = strollAt('@bot:1', NOW).next - 10;
		const step = strollAt('@bot:1', time);
		const up = nextBotWalk('@bot:1', seated, undefined, time);
		expect(up.walk).toEqual({ kind: 'walking', at: seatPlaces('games')[1], to: step.walk.to });
		expect(up.began).toBe(time);
		expect(up.until).not.toBeNull();
		const arrives = up.until ?? 0;
		expect(apart(botPlace(up, arrives), step.walk.to)).toBeLessThan(1e-6);
		expect(nextBotWalk('@bot:1', up, undefined, arrives - 1)).toBe(up);
	});

	it.each([1, 2, 3])(
		'never makes bot %i jump as it gets up and back on its stroll, however near its next walk',
		(bot) => {
			const id = `@bot:${bot}`;
			for (let k = 0; k < 12; k++) {
				const seated = nextBotWalk(id, undefined, impostor(bot), NOW);
				const from = strollAt(id, NOW + k * 7_919).next;
				// Getting up from just before the stroll's next walk to just after it.
				for (const time of [from - 10, from - 1_000, from + 10]) {
					let walk = nextBotWalk(id, seated, undefined, time);
					let where = botPlace(walk, time);
					expect(apart(where, seatPlaces('games')[bot]!)).toBeLessThan(1e-9);
					for (let t = time + 100; t <= time + 60_000; t += 100) {
						walk = nextBotWalk(id, walk, undefined, t);
						const here = botPlace(walk, t);
						// No faster than twice a member's pace: a jump would be metres.
						expect(apart(here, where)).toBeLessThan(0.52);
						where = here;
					}
					// Back on its stroll by then.
					expect(walk.walk).toEqual(strollAt(id, time + 60_000).walk);
				}
			}
		},
	);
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
		expect(botPlace(seated(0), NOW)).toEqual(seatPlaces('games')[0]);
		expect(botPlace(seated(seatPlaces('games').length), NOW)).toEqual(standPlace('games'));
	});

	it('places a bot on its way to sit along the paths any walk to a seat takes, into it', () => {
		// From before the table to its middle seat, behind it: a stroll's paths keep off that seat.
		const from = { x: -1.6, z: 2.6 };
		const seat = seatPlaces('games')[0] ?? from;
		const sitting: BotWalk = {
			walk: { kind: 'sitting', at: from, seat: impostor(0) },
			began: NOW,
			until: null,
		};
		const apartFromStroll: number[] = [];
		for (let second = 1; second <= 15; second++) {
			const here = botPlace(sitting, NOW + second * 1_000);
			expect(here).toEqual(walkedTo(from, seat, second, false));
			const strolled = walkedTo(from, seat, second);
			apartFromStroll.push(Math.hypot(here.x - strolled.x, here.z - strolled.z));
		}
		expect(botPlace(sitting, NOW + 60_000)).toEqual(seat);
		expect(Math.max(...apartFromStroll)).toBeGreaterThan(0.1);
	});
});
