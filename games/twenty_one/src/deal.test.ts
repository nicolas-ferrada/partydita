// How 21's cards come in, as the production client deals them: a hand's first two cards round the
// table in the players' order, one after another, or round the seats whose cards the screen draws,
// and a card hit later at once; only for a hand this screen saw dealt, never on a screen that comes
// in mid-hand, nor as the room opens again.
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { NATURAL_NEWS_MS } from './cheer';
import {
	arrivalOf,
	DEAL_STEP_MS,
	dealDelay,
	dealPlaceOf,
	dealtSeats,
	sawDealt,
	seenOf,
	startedHere,
	type DealPlace,
	type Seen,
} from './deal';
import { ANA, BETO, CARO, snapshotOf, VIEWS } from './fixtures';
import { screenOf } from './screen';

/** A hand's seats, `count` of them, each dealt in. */
function tableOf(count: number): { players: string[]; hands: Record<string, unknown> } {
	const players = Array.from({ length: count }, (_, seat) => `p-${seat + 1}`);
	return { players, hands: Object.fromEntries(players.map((id) => [id, {}])) };
}

/** Every card of the deal's first two to each seat, in the order they fly, with their waits. */
function dealOf(table: ReturnType<typeof tableOf>): { id: string; card: number; wait: number }[] {
	return dealtSeats(table)
		.flatMap((id) => {
			const place = dealPlaceOf(table, id) as DealPlace;
			return [0, 1].map((card) => ({ id, card, wait: dealDelay(place, card) }));
		})
		.sort((one, other) => one.wait - other.wait);
}

describe('the deal', () => {
	it('deals one card at a time, 90 ms apart, as the production client does', () => {
		expect(DEAL_STEP_MS).toBe(90);
	});

	it('goes round two players twice, the first card to each before the second', () => {
		expect(dealOf(tableOf(2))).toEqual([
			{ id: 'p-1', card: 0, wait: 0 },
			{ id: 'p-2', card: 0, wait: 90 },
			{ id: 'p-1', card: 1, wait: 180 },
			{ id: 'p-2', card: 1, wait: 270 },
		]);
	});

	it('goes round a table of three the same way', () => {
		expect(dealOf(tableOf(3))).toEqual([
			{ id: 'p-1', card: 0, wait: 0 },
			{ id: 'p-2', card: 0, wait: 90 },
			{ id: 'p-3', card: 0, wait: 180 },
			{ id: 'p-1', card: 1, wait: 270 },
			{ id: 'p-2', card: 1, wait: 360 },
			{ id: 'p-3', card: 1, wait: 450 },
		]);
	});

	it('goes round twelve, the last second card waiting 2.07 s', () => {
		const table = tableOf(12);
		const deal = dealOf(table);
		expect(deal.map(({ id }) => id)).toEqual([...table.players, ...table.players]);
		expect(deal.map(({ card }) => card)).toEqual([...Array(12).fill(0), ...Array(12).fill(1)]);
		expect(deal.map(({ wait }) => wait)).toEqual(Array.from({ length: 24 }, (_, at) => at * 90));
		expect(deal.at(-1)).toEqual({ id: 'p-12', card: 1, wait: 2070 });
	});

	it('sends a card hit later at once', () => {
		for (const count of [2, 3, 12]) {
			const table = tableOf(count);
			const place = dealPlaceOf(table, table.players.at(-1) ?? '') as DealPlace;
			for (const card of [2, 3, 9]) expect(dealDelay(place, card), `${count}: ${card}`).toBe(0);
		}
	});

	it('goes round the seats dealt into the hand, in the players’ order, the audience’s seat among them', () => {
		const view = {
			players: [ANA, AUDIENCE_SEAT, BETO, CARO],
			hands: { [CARO]: {}, [ANA]: {}, [AUDIENCE_SEAT]: {}, [BETO]: {} },
		};
		expect(dealtSeats(view)).toEqual([ANA, AUDIENCE_SEAT, BETO, CARO]);
		expect(dealPlaceOf(view, BETO)).toEqual({ seat: 2, seats: 4 });
	});

	it('leaves out a player with no hand, and places no one who wasn’t dealt in', () => {
		const view = { players: [ANA, BETO, CARO], hands: { [ANA]: {}, [CARO]: {} } };
		expect(dealtSeats(view)).toEqual([ANA, CARO]);
		expect(dealPlaceOf(view, CARO)).toEqual({ seat: 1, seats: 2 });
		expect(dealPlaceOf(view, BETO)).toBeNull();
		expect(dealPlaceOf(view, 'p-gone')).toBeNull();
		expect(dealPlaceOf(view, 'constructor')).toBeNull();
	});

	it('goes round the seats whose cards the screen draws alone, in the players’ order, where it says which', () => {
		const nine = tableOf(9);
		// The player's own table, three of nine, named out of the room's order.
		const table = ['p-6', 'p-2', 'p-4'];
		expect(table.map((id) => dealPlaceOf(nine, id, table))).toEqual([
			{ seat: 2, seats: 3 },
			{ seat: 0, seats: 3 },
			{ seat: 1, seats: 3 },
		]);
		// Its first two cards go round those three, with no wait for anyone else's.
		const waits = table.flatMap((id) => {
			const place = dealPlaceOf(nine, id, table) as DealPlace;
			return [dealDelay(place, 0), dealDelay(place, 1)];
		});
		expect(waits.sort((one, other) => one - other)).toEqual([0, 90, 180, 270, 360, 450]);
		expect(dealPlaceOf(nine, 'p-1', table)).toBeNull();
		expect(dealPlaceOf(nine, 'p-gone', [...table, 'p-gone'])).toBeNull();
		expect(dealPlaceOf(nine, 'p-2', [])).toBeNull();
	});
});

describe('when a row’s cards come in', () => {
	const place: DealPlace = { seat: 1, seats: 3 };

	it('flies those there as the row shows with the deal, where this screen saw it dealt', () => {
		expect(arrivalOf(0, { shown: 2, place })).toBe(90);
		expect(arrivalOf(1, { shown: 2, place })).toBe(360);
	});

	it('flies a third card there as the row shows at once, as a card hit later', () => {
		expect(arrivalOf(2, { shown: 3, place })).toBe(0);
	});

	it('shows them in place where this screen didn’t see the hand dealt', () => {
		for (const index of [0, 1, 2]) expect(arrivalOf(index, { shown: 3, place: null })).toBeNull();
	});

	it('flies a card that comes after the row showed at once, either way', () => {
		expect(arrivalOf(2, { shown: 2, place })).toBe(0);
		expect(arrivalOf(3, { shown: 2, place: null })).toBe(0);
	});
});

describe('a hand this screen saw dealt', () => {
	const seen = (hand: number | null, change: Partial<Seen> = {}): Seen => ({
		hand,
		live: true,
		started: false,
		...change,
	});

	it('is the next hand, coming on a live screen after another', () => {
		expect(sawDealt(seen(3), seen(4))).toBe(true);
	});

	it('is a hand dealt straight to its result too', () => {
		const before = seenOf(screenOf(snapshotOf('result')), false);
		const now = seenOf(
			screenOf(snapshotOf('result', { view: { ...VIEWS.result, hand: 4 } })),
			false,
		);
		expect(sawDealt(before, now)).toBe(true);
	});

	it('isn’t the same hand as it’s played, hit and settled', () => {
		const play = seenOf(screenOf(snapshotOf('play')), false);
		const result = seenOf(screenOf(snapshotOf('result')), false);
		expect(sawDealt(play, play)).toBe(false);
		expect(sawDealt(play, result)).toBe(false);
		expect(sawDealt(result, result)).toBe(false);
	});

	it('isn’t one the first screen shows, which may come in mid-hand, as on a reconnection', () => {
		expect(sawDealt(null, seen(3))).toBe(false);
		expect(sawDealt(null, seen(3, { started: true }))).toBe(false);
		expect(sawDealt(null, seen(1))).toBe(false);
	});

	it('is the game’s first hand, where the game started on this screen', () => {
		expect(sawDealt(null, seen(1, { started: true }))).toBe(true);
	});

	it('isn’t one that came as the room opened again, nor while it does', () => {
		expect(sawDealt(seen(3, { live: false }), seen(4))).toBe(false);
		expect(sawDealt(seen(3), seen(4, { live: false }))).toBe(false);
		expect(sawDealt(null, seen(1, { started: true, live: false }))).toBe(false);
	});

	it('is none on the podium', () => {
		const result = seenOf(screenOf(snapshotOf('result')), false);
		const over = seenOf(screenOf(snapshotOf('game_over')), false);
		expect(over.hand).toBeNull();
		expect(sawDealt(result, over)).toBe(false);
	});

	it('reads the hand on screen, whether the room is live, and whether the game started on it', () => {
		expect(seenOf(screenOf(snapshotOf('play')), true)).toEqual({
			hand: 3,
			live: true,
			started: true,
		});
		expect(seenOf(screenOf(snapshotOf('play', { live: false })), false)).toEqual({
			hand: 3,
			live: false,
			started: false,
		});
		expect(seenOf(screenOf(snapshotOf('mystery')), false)).toEqual({
			hand: null,
			live: true,
			started: false,
		});
	});
});

describe('whether the game started on this screen, for its deal', () => {
	/** The hand on screen as the game reads it: the first, or the hand `hand`, dealt at `dealtAt`. */
	const handAt = (dealtAt: number, hand = 1) =>
		screenOf(snapshotOf('play', { view: { ...VIEWS.play, hand, totalHands: 1, dealtAt } })).game;
	/** As the room says: a game on its own, and a round of a match, which never says it started. */
	const ON_ITS_OWN = { started: false };
	const STARTED = { started: true };
	const A_ROUND = { started: false, asRound: true };

	it('is what the room said, for a game played on its own, however long ago it was dealt', () => {
		expect(startedHere(STARTED, handAt(0), 60_000)).toBe(true);
		expect(startedHere(STARTED, handAt(0), null)).toBe(true);
		expect(startedHere(ON_ITS_OWN, handAt(0), 0)).toBe(false);
		expect(startedHere({ ...ON_ITS_OWN, asRound: false }, handAt(0), 0)).toBe(false);
	});

	it('is a round’s hand dealt moments ago on the server’s clock, as its round starts', () => {
		expect(startedHere(A_ROUND, handAt(0), 0)).toBe(true);
		expect(startedHere(A_ROUND, handAt(0), 250)).toBe(true);
		expect(startedHere(A_ROUND, handAt(0), NATURAL_NEWS_MS)).toBe(true);
		// A clock a little behind the server's.
		expect(startedHere(A_ROUND, handAt(400), 0)).toBe(true);
	});

	it('isn’t a round’s hand dealt longer ago, on a screen that comes in later in the round', () => {
		expect(startedHere(A_ROUND, handAt(0), NATURAL_NEWS_MS + 1)).toBe(false);
		expect(startedHere(A_ROUND, handAt(0), 15_000)).toBe(false);
	});

	it('isn’t a round’s while the server’s clock isn’t known, nor with nothing to draw', () => {
		expect(startedHere(A_ROUND, handAt(0), null)).toBe(false);
		expect(startedHere(A_ROUND, null, 0)).toBe(false);
	});

	it('deals a round’s hand on the screen’s first, as a game that started on it does, never again', () => {
		const roundAt = (serverNow: number | null, live = true) => {
			const game = handAt(0);
			const screen = screenOf(
				snapshotOf('play', { view: { ...VIEWS.play, hand: 1, dealtAt: 0 }, live }),
			);
			return seenOf(screen, startedHere(A_ROUND, game, serverNow));
		};
		expect(sawDealt(null, roundAt(120))).toBe(true);
		expect(sawDealt(roundAt(120), roundAt(900))).toBe(false);
		// A screen that comes in later in the round, or as the room opens again.
		expect(sawDealt(null, roundAt(12_000))).toBe(false);
		expect(sawDealt(null, roundAt(120, false))).toBe(false);
		// The same hand of a game on its own that didn't start on this screen.
		const own = seenOf(screenOf(snapshotOf('play', { view: { ...VIEWS.play, hand: 1 } })), false);
		expect(sawDealt(null, own)).toBe(false);
	});
});
