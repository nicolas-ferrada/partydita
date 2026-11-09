import type { GameSeat } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type TuttiFruttiReviewCategory } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, SEATS } from './fixtures';
import {
	gainedOf,
	highlightsOf,
	readyOf,
	totalsBefore,
	yourRoundOf,
	type RoundAnswer,
} from './result';

const players = [ANA, BETO, CARO, DANI];

describe('totalsBefore', () => {
	it('takes what the round gave each one off the server’s totals, the audience’s seat included', () => {
		const scores = { [ANA]: 31, [BETO]: 47, [CARO]: 9, [DANI]: 0, [AUDIENCE_SEAT]: 13 };
		const points = { [ANA]: 6, [BETO]: 17, [CARO]: 0, [AUDIENCE_SEAT]: 13 };
		expect(totalsBefore([...players, AUDIENCE_SEAT], { scores }, { points })).toEqual({
			[ANA]: 25,
			[BETO]: 30,
			[CARO]: 9,
			[DANI]: 0,
			[AUDIENCE_SEAT]: 0,
		});
	});

	it('counts one the view has no total for as none, and never reads Object’s own keys', () => {
		expect(totalsBefore(['constructor', ANA], { scores: {} }, { points: {} })).toEqual({
			constructor: 0,
			[ANA]: 0,
		});
	});
});

describe('gainedOf', () => {
	const result = { points: { [ANA]: 12, [BETO]: 0 } };

	it('gives what the round gave each one the result names, none included', () => {
		expect(gainedOf(result, ANA)).toBe(12);
		expect(gainedOf(result, BETO)).toBe(0);
	});

	it('gives nothing for one the result doesn’t name, nor for Object’s own keys', () => {
		expect(gainedOf(result, CARO)).toBeNull();
		expect(gainedOf(result, 'constructor')).toBeNull();
		expect(gainedOf(result, '__proto__')).toBeNull();
	});
});

describe('readyOf', () => {
	const seat = (id: string, extra: Partial<GameSeat> = {}): GameSeat => ({
		...(SEATS.find((one) => one.id === id) ?? { id, name: id, avatar: null }),
		bot: false,
		away: false,
		...extra,
	});
	const seatsOf =
		(seats: readonly GameSeat[]) =>
		(id: string): GameSeat | undefined =>
			seats.find((one) => one.id === id);

	it('counts the people at the table who are here, and who of them is ready', () => {
		const seats = seatsOf(players.map((id) => seat(id)));
		expect(readyOf({ players, ready: [ANA, CARO] }, seats)).toEqual({ ready: 2, total: 4 });
	});

	it('never counts a bot, which the result doesn’t wait for', () => {
		const seats = seatsOf([seat(ANA), seat(BETO), seat(CARO, { bot: true }), seat(DANI)]);
		expect(readyOf({ players, ready: [ANA] }, seats)).toEqual({ ready: 1, total: 3 });
	});

	it('leaves out one who’s away, unless they said they’re ready first', () => {
		const seats = seatsOf([
			seat(ANA, { away: true }),
			seat(BETO),
			seat(CARO, { away: true }),
			seat(DANI),
		]);
		expect(readyOf({ players, ready: [CARO] }, seats)).toEqual({ ready: 1, total: 3 });
	});

	it('leaves out one who left the room, and anyone ready who isn’t at the table', () => {
		const seats = seatsOf([seat(ANA), seat(BETO), seat(CARO)]);
		expect(readyOf({ players, ready: [DANI, 'p-gone', ANA] }, seats)).toEqual({
			ready: 1,
			total: 3,
		});
	});
});

describe('highlightsOf', () => {
	const categories = [
		{ id: 'animal', name: 'Animal' },
		{ id: 'player_1', name: 'A Simpsons character', by: CARO },
	];
	const review = [{ id: 'color', name: 'Color' }];

	it('names each highlight’s category, with the points the view gives it', () => {
		const result = {
			highlights: [
				{ playerId: BETO, categoryId: 'player_1', text: 'Moe', points: 20 },
				{ playerId: ANA, categoryId: 'color', text: 'Mauve', points: 13 },
			],
		};
		expect(highlightsOf({ categories, review }, result)).toEqual([
			{ playerId: BETO, category: 'A Simpsons character', text: 'Moe', points: 20 },
			{ playerId: ANA, category: 'Color', text: 'Mauve', points: 13 },
		]);
	});

	it('leaves out one whose category the view doesn’t name', () => {
		const result = {
			highlights: [{ playerId: BETO, categoryId: 'job', text: 'Mason', points: 20 }],
		};
		expect(highlightsOf({ categories, review }, result)).toEqual([]);
	});
});

describe('yourRoundOf', () => {
	const category = (
		id: string,
		extra: Partial<TuttiFruttiReviewCategory> = {},
	): TuttiFruttiReviewCategory => ({
		id,
		name: id.toUpperCase(),
		groups: [],
		wrongLetter: [],
		blocked: [],
		empty: [],
		answered: 0,
		votable: true,
		resolved: true,
		...extra,
	});
	const group = (id: number, text: string, authors: readonly string[], valid: boolean | null) => ({
		id,
		text,
		authors,
		flag: null,
		objectors: [],
		valid,
		points: null,
	});
	it('gives each category in the round’s order, with the player’s answer and its points', () => {
		const rows = yourRoundOf(
			[
				category('animal', {
					groups: [group(0, 'Moose', [ANA], true), group(1, 'Monkey', [BETO, CARO], true)],
				}),
				category('color', { groups: [group(0, 'Magenta', [BETO], true)] }),
			],
			{ byCategory: { [BETO]: { animal: 7, color: 23 }, [ANA]: { animal: 11 } } },
			BETO,
		);
		expect(rows).toEqual<RoundAnswer[]>([
			{
				id: 'animal',
				name: 'ANIMAL',
				written: false,
				text: 'Monkey',
				blocked: false,
				struck: false,
				points: 7,
			},
			{
				id: 'color',
				name: 'COLOR',
				written: false,
				text: 'Magenta',
				blocked: false,
				struck: false,
				points: 23,
			},
		]);
	});

	it('strikes an answer the review rejected, one with the wrong letter, and a word not allowed', () => {
		const rows = yourRoundOf(
			[
				category('animal', { groups: [group(0, 'Mouse', [BETO], false)] }),
				category('color', { wrongLetter: [{ playerId: BETO, text: 'Red' }] }),
				category('country', { blocked: [BETO] }),
			],
			{ byCategory: {} },
			BETO,
		);
		expect(
			rows.map(({ text, blocked, struck, points }) => ({ text, blocked, struck, points })),
		).toEqual([
			{ text: 'Mouse', blocked: false, struck: true, points: 0 },
			{ text: 'Red', blocked: false, struck: true, points: 0 },
			{ text: null, blocked: true, struck: true, points: 0 },
		]);
	});

	it('gives no answer where the player wrote none, unstruck, and only the player’s own', () => {
		const rows = yourRoundOf(
			[
				category('animal', { empty: [BETO], groups: [group(0, 'Moose', [ANA], true)] }),
				category('color', { wrongLetter: [{ playerId: ANA, text: 'Red' }], blocked: [CARO] }),
			],
			{ byCategory: { [ANA]: { animal: 10 } } },
			BETO,
		);
		expect(
			rows.map(({ text, blocked, struck, points }) => ({ text, blocked, struck, points })),
		).toEqual([
			{ text: null, blocked: false, struck: false, points: 0 },
			{ text: null, blocked: false, struck: false, points: 0 },
		]);
	});

	it('tells a player’s or the host’s own category from the deck’s', () => {
		const rows = yourRoundOf(
			[category('animal'), category('player_2'), category('custom_1')],
			{ byCategory: {} },
			BETO,
		);
		expect(rows.map(({ written }) => written)).toEqual([false, true, true]);
	});

	it('never reads Object’s own keys as points', () => {
		const rows = yourRoundOf([category('constructor')], { byCategory: {} }, '__proto__');
		expect(rows[0]?.points).toBe(0);
	});
});
