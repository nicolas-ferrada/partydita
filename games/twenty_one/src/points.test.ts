import { readTwentyOneGame, type TwentyOneGame, type TwentyOnePhase } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, VIEWS } from './fixtures';
import { beforeTheHand, handPointsOf, pointsListOf, pointsShown, standingsShown } from './points';

const gameOf = (phase: TwentyOnePhase, change: object = {}): TwentyOneGame => {
	const game = readTwentyOneGame({ phase, view: { ...VIEWS[phase], ...change } });
	if (game === null) throw new Error(phase);
	return game;
};

/** The hand's result in the fixtures, as the protocol reads it. */
const resultOf = (change: object = {}) => {
	const game = gameOf('result', change);
	if (game.phase !== 'result') throw new Error(game.phase);
	return game.view;
};

/** Who's ranked, in order, with their place and total. */
const ranked = (game: TwentyOneGame, turned: boolean): string[] =>
	standingsShown(pointsShown(game, turned)).map(
		({ id, place, total }) => `${place}. ${id} ${total}`,
	);

describe('handPointsOf', () => {
	it('is what the server gave each seat in the hand', () => {
		expect(handPointsOf(resultOf())).toEqual({ [ANA]: 0, [BETO]: 1, [CARO]: 1, [DANI]: 0 });
	});
});

describe('beforeTheHand', () => {
	it('takes the hand’s points out of everyone’s totals, and its win or tie out of their hands won', () => {
		expect(beforeTheHand(resultOf())).toEqual({
			players: [ANA, BETO, CARO, DANI],
			scores: { [ANA]: 2, [BETO]: 1, [CARO]: 1, [DANI]: 0 },
			wins: { [ANA]: 2, [BETO]: 1, [CARO]: 1, [DANI]: 0 },
			winners: [],
		});
	});

	it('takes a doubled hand’s two points out of the totals, and the hand once out of the hands won', () => {
		const view = resultOf({
			double: true,
			scores: { [ANA]: 2, [BETO]: 3, [CARO]: 3, [DANI]: 0 },
			result: {
				outcomes: {
					[ANA]: { outcome: 'lose', points: 0 },
					[BETO]: { outcome: 'push', points: 2 },
					[CARO]: { outcome: 'win', points: 2 },
					[DANI]: { outcome: 'bust', points: 0 },
				},
			},
		});
		expect(beforeTheHand(view)).toMatchObject({
			scores: { [ANA]: 2, [BETO]: 1, [CARO]: 1, [DANI]: 0 },
			wins: { [ANA]: 2, [BETO]: 1, [CARO]: 1, [DANI]: 0 },
		});
	});

	it('reads what the hand gave from the view, even where its outcomes disagree with the cards', () => {
		// Beto's 20 beat Ana's 19, but the server says Ana won: the points follow the server.
		const view = resultOf({
			scores: { [ANA]: 3, [BETO]: 1, [CARO]: 2, [DANI]: 0 },
			wins: { [ANA]: 3, [BETO]: 1, [CARO]: 2, [DANI]: 0 },
			result: {
				outcomes: {
					[ANA]: { outcome: 'win', points: 1 },
					[BETO]: { outcome: 'lose', points: 0 },
					[CARO]: { outcome: 'win', points: 1 },
					[DANI]: { outcome: 'bust', points: 0 },
				},
			},
		});
		expect(beforeTheHand(view)).toMatchObject({
			scores: { [ANA]: 2, [BETO]: 1, [CARO]: 1, [DANI]: 0 },
			wins: { [ANA]: 2, [BETO]: 1, [CARO]: 1, [DANI]: 0 },
		});
	});

	it('leaves one the hand gave nothing as they are, and never reads Object’s own keys', () => {
		const view = resultOf({
			players: [ANA, BETO, 'constructor'],
			scores: { [ANA]: 2, [BETO]: 2, constructor: 4 },
			wins: { [ANA]: 2, [BETO]: 2, constructor: 3 },
			result: {
				outcomes: { [ANA]: { outcome: 'lose', points: 0 }, [BETO]: { outcome: 'win', points: 1 } },
			},
		});
		expect(beforeTheHand(view)).toMatchObject({
			scores: { [ANA]: 2, [BETO]: 1, constructor: 4 },
			wins: { [ANA]: 2, [BETO]: 1, constructor: 3 },
		});
	});
});

describe('pointsShown', () => {
	it('shows where everyone stood before the hand through its result, until it turned', () => {
		expect(pointsShown(gameOf('result'), false).scores).toEqual(beforeTheHand(resultOf()).scores);
	});

	it('shows the server’s once it turned, while a hand is played, and on the podium', () => {
		expect(pointsShown(gameOf('result'), true).scores).toEqual(VIEWS.result.scores);
		for (const phase of ['play', 'game_over'] as const) {
			for (const turned of [false, true]) {
				expect(pointsShown(gameOf(phase), turned).scores, phase).toEqual(VIEWS[phase].scores);
			}
		}
	});
});

describe('standingsShown', () => {
	it('ranks equal totals by more hands won, then the room’s order, as the game’s end does', () => {
		const game = gameOf('play', {
			scores: { [ANA]: 2, [BETO]: 2, [CARO]: 2, [DANI]: 0 },
			wins: { [ANA]: 1, [BETO]: 2, [CARO]: 1, [DANI]: 0 },
		});
		expect(ranked(game, false)).toEqual([
			`1. ${BETO} 2`,
			`1. ${ANA} 2`,
			`1. ${CARO} 2`,
			`4. ${DANI} 0`,
		]);
	});

	it('tells nothing of the hand before it turned, its hands won included', () => {
		// Ana and Beto stood level before the hand, on points and on hands won; Beto won it.
		const game = gameOf('result', {
			players: [ANA, BETO],
			scores: { [ANA]: 1, [BETO]: 2 },
			wins: { [ANA]: 1, [BETO]: 2 },
			hands: { [ANA]: VIEWS.result.hands[ANA], [BETO]: VIEWS.result.hands[BETO] },
			tables: [[ANA, BETO]],
			result: {
				outcomes: { [ANA]: { outcome: 'lose', points: 0 }, [BETO]: { outcome: 'win', points: 1 } },
			},
		});
		expect(ranked(game, false)).toEqual([`1. ${ANA} 1`, `1. ${BETO} 1`]);
		expect(ranked(game, true)).toEqual([`1. ${BETO} 2`, `2. ${ANA} 1`]);
	});
});

describe('pointsListOf', () => {
	it('stands everyone where they were before the hand while it’s played, with nothing to slide', () => {
		const list = pointsListOf(gameOf('play'), false);
		expect(list.after).toEqual(VIEWS.play.scores);
		expect(list.before).toEqual(VIEWS.play.scores);
		expect(list.ids).toEqual([ANA, BETO, CARO, DANI]);
	});

	it('keeps them there through the result until it turned', () => {
		const list = pointsListOf(gameOf('result'), false);
		expect(list.after).toEqual(beforeTheHand(resultOf()).scores);
		expect(list.before).toEqual(list.after);
	});

	it('slides them from where they stood to the server’s totals once it turned', () => {
		const list = pointsListOf(gameOf('result'), true);
		expect(list.before).toEqual(beforeTheHand(resultOf()).scores);
		expect(list.after).toEqual(VIEWS.result.scores);
	});

	it('orders equal totals by the hands won before the hand until it turned, then by the server’s', () => {
		// Ana and Beto stood level on points before the hand, Beto with more hands won. Ana won it,
		// which levels their hands won, so that the room's order goes first.
		const game = gameOf('result', {
			players: [ANA, BETO],
			scores: { [ANA]: 3, [BETO]: 2 },
			wins: { [ANA]: 2, [BETO]: 2 },
			hands: { [ANA]: VIEWS.result.hands[ANA], [BETO]: VIEWS.result.hands[BETO] },
			tables: [[ANA, BETO]],
			result: {
				outcomes: { [ANA]: { outcome: 'win', points: 1 }, [BETO]: { outcome: 'lose', points: 0 } },
			},
		});
		expect(pointsListOf(game, false)).toEqual({
			ids: [BETO, ANA],
			before: { [ANA]: 2, [BETO]: 2 },
			after: { [ANA]: 2, [BETO]: 2 },
		});
		expect(pointsListOf(game, true)).toEqual({
			ids: [ANA, BETO],
			before: { [ANA]: 2, [BETO]: 2 },
			after: { [ANA]: 3, [BETO]: 2 },
		});
	});
});
