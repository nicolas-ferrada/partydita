import type { GameSeat } from '@partydita/game-kit';
import { AUDIENCE_SEAT, readShuffleGame, type ShuffleGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, SEATS, snapshotOf, translatorOf, VIEWS, ZOE } from './fixtures';
import {
	followable,
	followLineOf,
	followNow,
	followResultOf,
	followTap,
	placeKeyOf,
	type Follower,
} from './follow';
import { en } from './texts/en';
import { es } from './texts/es';

const seats = new Map(SEATS.map((seat) => [seat.id, seat]));

/** Zoe, who came in since the last spin, watching. */
const ZOE_WATCHING: Follower = { you: ZOE, watching: true, inAudience: false, seats };

/** The match in `phase`, as the screen reads it from the fixtures, with `view` where given. */
function gameOf(phase: 'spin' | 'round' | 'standings' | 'game_over', view?: unknown): ShuffleGame {
	const game = readShuffleGame(snapshotOf(phase, view === undefined ? {} : { view }));
	if (game === null) throw new Error(`The fixtures' ${phase} doesn't read.`);
	return game;
}

/** Draws that land on each of `count` people in turn, from the first. */
const draws = (count: number): number[] => Array.from({ length: count }, (_, i) => i / count);

describe('whom one who watches may follow', () => {
	it('is the round’s people in the room’s order, never the player nor the audience’s seat', () => {
		expect(followable([ANA, BETO, CARO, DANI], ZOE_WATCHING)).toEqual([ANA, BETO, CARO, DANI]);
		expect(followable([ANA, BETO, ZOE, AUDIENCE_SEAT], ZOE_WATCHING)).toEqual([ANA, BETO]);
	});

	it('is its persons, and its bots only where no person plays', () => {
		const bot = (seat: GameSeat): GameSeat => ({ ...seat, bot: true });
		const withBots = new Map(
			SEATS.map((seat) => [seat.id, seat.id === ANA || seat.id === CARO ? bot(seat) : seat]),
		);
		const watching = { ...ZOE_WATCHING, seats: withBots };
		expect(followable([ANA, BETO, CARO], watching)).toEqual([BETO]);
		expect(followable([ANA, CARO], watching)).toEqual([ANA, CARO]);
	});

	it('leaves out one with no seat in the room', () => {
		expect(followable([ANA, 'p-gone'], ZOE_WATCHING)).toEqual([ANA]);
		expect(followable(['p-gone'], ZOE_WATCHING)).toEqual([]);
	});
});

describe('whom one who watches follows', () => {
	const round = gameOf('round');

	it('is drawn at random among the round’s people, never the player', () => {
		const drawn = draws(4).map((at) => followNow(null, ZOE_WATCHING, round, () => at));
		expect(drawn).toEqual([ANA, BETO, CARO, DANI]);
		// The highest draw short of 1 lands on the last.
		expect(followNow(null, ZOE_WATCHING, round, () => 0.999_999)).toBe(DANI);
		// Beto watching, as the room says, never follows himself.
		const beto = { ...ZOE_WATCHING, you: BETO };
		for (const at of draws(10)) expect(followNow(null, beto, round, () => at)).not.toBe(BETO);
	});

	it('keeps the one followed through the round, and draws again only once they’ve left it', () => {
		const never = () => {
			throw new Error('drew again');
		};
		expect(followNow(CARO, ZOE_WATCHING, round, never)).toBe(CARO);
		const caroLeft = gameOf('round', { ...VIEWS.round, players: [ANA, BETO, DANI] });
		expect(followNow(CARO, ZOE_WATCHING, caroLeft, () => 0)).toBe(ANA);
	});

	it('keeps them between rounds, for the standings to tell, and follows nobody new there', () => {
		for (const phase of ['standings', 'spin', 'game_over'] as const) {
			expect(
				followNow(CARO, ZOE_WATCHING, gameOf(phase), () => 0),
				phase,
			).toBe(CARO);
			expect(
				followNow(null, ZOE_WATCHING, gameOf(phase), () => 0),
				phase,
			).toBeNull();
		}
	});

	it('is nobody once the player plays, nor for the room’s audience, nor with nothing to read', () => {
		expect(followNow(CARO, { ...ZOE_WATCHING, watching: false }, round, () => 0)).toBeNull();
		const audience = { ...ZOE_WATCHING, you: AUDIENCE_SEAT, inAudience: true };
		expect(followNow(null, audience, round, () => 0)).toBeNull();
		expect(followNow(CARO, ZOE_WATCHING, null, () => 0)).toBeNull();
	});

	it('is whoever a tap asks for, where they’re one of the round’s people', () => {
		const people = [ANA, BETO, CARO, DANI];
		expect(followTap(CARO, DANI, people)).toBe(DANI);
		expect(followTap(CARO, CARO, people)).toBe(CARO);
		expect(followTap(CARO, ZOE, people)).toBe(CARO);
	});
});

describe('how the one followed did in the round', () => {
	// Trivia's: Beto first, Ana and Caro tied second, Dani with nothing.
	const quiz = VIEWS.standings.history[1];

	it('is read from its places: a win, a place, or none', () => {
		expect(followResultOf(quiz, BETO)).toEqual({ kind: 'won' });
		expect(followResultOf(quiz, ANA)).toEqual({ kind: 'placed', place: 2 });
		expect(followResultOf(quiz, DANI)).toEqual({ kind: 'none' });
		// One it never placed, as one who left the room.
		expect(followResultOf(quiz, ZOE)).toEqual({ kind: 'none' });
	});

	it('says so, with English’s ordinal ending, in each language', () => {
		const said = (texts: typeof en | typeof es) => {
			const t = translatorOf(texts);
			return [
				followLineOf(t, 'Beto', { kind: 'won' }),
				followLineOf(t, 'Ana', { kind: 'placed', place: 2 }),
				followLineOf(t, 'Caro', { kind: 'placed', place: 3 }),
				followLineOf(t, 'Dani', { kind: 'placed', place: 4 }),
				followLineOf(t, 'Zoe', { kind: 'none' }),
			];
		};
		expect(said(en)).toEqual([
			'Beto won the round!',
			'Ana came 2nd',
			'Caro came 3rd',
			'Dani came 4th',
			'Zoe got no points this round',
		]);
		expect(said(es)).toEqual([
			'¡Beto ganó la ronda!',
			'Ana quedó 2.º',
			'Caro quedó 3.º',
			'Dani quedó 4.º',
			'Zoe no sumó puntos en esta ronda',
		]);
	});

	it('picks English’s ordinal ending by the place', () => {
		const endings = [1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map(placeKeyOf);
		expect(endings).toEqual([
			'follow.placeSt',
			'follow.placeNd',
			'follow.placeRd',
			'follow.placeTh',
			'follow.placeTh',
			'follow.placeTh',
			'follow.placeTh',
			'follow.placeSt',
			'follow.placeNd',
			'follow.placeRd',
			'follow.placeSt',
			'follow.placeTh',
		]);
	});
});
