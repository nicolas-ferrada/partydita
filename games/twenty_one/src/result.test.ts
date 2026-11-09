import { namesOf } from '@partydita/game-kit';
import { AUDIENCE_SEAT, readTwentyOneGame, type TwentyOnePhaseViews } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, kit, SEATS, translatorOf, VIEWS, ZOE } from './fixtures';
import { faceOf, sayVerdict, seatResultOf, verdictOf, type Verdict } from './result';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;

/** The fixtures' hand settled, changed by `change`, as the protocol reads it. */
const resultOf = (change: object = {}): TwentyOnePhaseViews['result'] => {
	const game = readTwentyOneGame({ phase: 'result', view: { ...VIEWS.result, ...change } });
	if (game?.phase !== 'result') throw new Error('not a result');
	return game.view;
};

const seats = new Map(SEATS.map((seat) => [seat.id, seat]));
const { nameOf } = namesOf(kit, () => ({ you: BETO, seats }));

/** The verdict at Beto's table, the hand turned, unless told otherwise. */
const verdict = (
	view: TwentyOnePhaseViews['result'],
	{ you = BETO, watching = false, turned = true } = {},
): Verdict => verdictOf(view, you, { watching, turned });

/** The outcomes of a hand at Ana and Beto's table, Caro and Dani's as in the fixtures. */
const outcomes = (ana: [string, number], beto: [string, number]) => ({
	result: {
		outcomes: {
			...VIEWS.result.result.outcomes,
			[ANA]: { outcome: ana[0], points: ana[1] },
			[BETO]: { outcome: beto[0], points: beto[1] },
		},
	},
});

describe('seatResultOf', () => {
	it('reads how each seat’s hand ended, as the server says', () => {
		expect(seatResultOf(resultOf(), BETO)).toEqual({ outcome: 'win', points: 1 });
		expect(seatResultOf(resultOf(), DANI)).toEqual({ outcome: 'bust', points: 0 });
	});

	it('is none for one the hand didn’t deal in, and never Object’s own keys', () => {
		expect(seatResultOf(resultOf(), ZOE)).toBeNull();
		expect(seatResultOf(resultOf(), 'constructor')).toBeNull();
	});
});

describe('verdictOf', () => {
	it('names who won at the player’s table, with their total, once the hand turned', () => {
		expect(verdict(resultOf())).toEqual({ kind: 'won', ids: [BETO], total: 20 });
	});

	it('says only “Let’s see the cards!” before the turn', () => {
		expect(verdict(resultOf(), { turned: false })).toEqual({ kind: 'flipping' });
	});

	it('names everyone tied for the hand at the table, in its order, with the total they share', () => {
		const view = resultOf({
			hands: { ...VIEWS.result.hands, [ANA]: { cards: ['KD', 'QH'], done: true } },
			...outcomes(['push', 1], ['push', 1]),
		});
		expect(verdict(view)).toEqual({ kind: 'won', ids: [ANA, BETO], total: 20 });
	});

	it('says everyone went over where every hand at the table did', () => {
		const view = resultOf({
			hands: {
				...VIEWS.result.hands,
				[ANA]: { cards: ['KD', '9H', '5S'], done: false },
				[BETO]: { cards: ['9S', '7D', 'KH'], done: false },
			},
			...outcomes(['bust', 0], ['bust', 0]),
		});
		expect(verdict(view)).toEqual({ kind: 'allBust' });
	});

	it('follows the server’s outcomes where they disagree with the cards', () => {
		// Beto's 20 beats Ana's 19 by the cards, but the server says Ana won the hand.
		const view = resultOf(outcomes(['win', 1], ['lose', 0]));
		expect(verdict(view)).toEqual({ kind: 'won', ids: [ANA], total: 19 });
		// Nobody scored, though neither went over, by the cards: no verdict the server didn't give.
		const none = resultOf(outcomes(['lose', 0], ['lose', 0]));
		expect(verdict(none)).toEqual({ kind: 'goal' });
	});

	it('names the doubled hand’s winners as any other', () => {
		const view = resultOf({ double: true, ...outcomes(['lose', 0], ['win', 2]) });
		expect(verdict(view)).toEqual({ kind: 'won', ids: [BETO], total: 20 });
	});

	it('reads only the player’s own table, as at a table of three', () => {
		const view = resultOf({
			tables: [[ANA, BETO, CARO], [DANI]],
			result: {
				outcomes: {
					[ANA]: { outcome: 'push', points: 1 },
					[BETO]: { outcome: 'lose', points: 0 },
					[CARO]: { outcome: 'push', points: 1 },
					[DANI]: { outcome: 'win', points: 1 },
				},
			},
			hands: { ...VIEWS.result.hands, [CARO]: { cards: ['AH', '8S'], done: true } },
		});
		expect(verdict(view)).toEqual({ kind: 'won', ids: [ANA, CARO], total: 19 });
	});

	it('gives one who watches, or one alone at their table, the game’s goal', () => {
		expect(verdict(resultOf(), { you: ZOE })).toEqual({ kind: 'goal' });
		expect(verdict(resultOf(), { watching: true })).toEqual({ kind: 'goal' });
		const alone = resultOf({ tables: [[BETO], [ANA, CARO, DANI]] });
		expect(verdict(alone)).toEqual({ kind: 'goal' });
		expect(verdict(alone, { turned: false })).toEqual({ kind: 'goal' });
	});

	it('takes the total from a winner whose hand is still on the table', () => {
		// Ana won and left as the hand settled: her hand is gone, and her total with it.
		const hands = Object.fromEntries(
			Object.entries(VIEWS.result.hands).filter(([id]) => id !== ANA),
		);
		const left = resultOf({
			players: [BETO, CARO, DANI],
			hands,
			...outcomes(['win', 1], ['lose', 0]),
		});
		expect(verdict(left)).toEqual({ kind: 'goal' });
		const tied = resultOf({
			players: [BETO, CARO, DANI],
			hands,
			...outcomes(['push', 1], ['push', 1]),
		});
		expect(verdict(tied)).toEqual({ kind: 'won', ids: [ANA, BETO], total: 20 });
	});
});

describe('sayVerdict', () => {
	it('says the verdict in each language, its names joined by the language’s “and”', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const say = (said: Verdict): string => sayVerdict(t, nameOf, said);
			expect(say({ kind: 'won', ids: [BETO], total: 20 }), language).toBe(
				t('table.wins', { names: 'Beto', total: 20 }),
			);
			expect(say({ kind: 'won', ids: [ANA, BETO], total: 20 }), language).toBe(
				t('table.tie', { names: `Ana ${t('and')} Beto`, total: 20 }),
			);
			expect(say({ kind: 'allBust' }), language).toBe(t('table.allBust'));
			expect(say({ kind: 'flipping' }), language).toBe(t('table.flipping'));
			expect(say({ kind: 'goal' }), language).toBe(t('table.goal'));
		}
		expect(sayVerdict(LANGUAGES.en, nameOf, { kind: 'won', ids: [BETO], total: 20 })).toBe(
			'Beto wins the hand with 20',
		);
		expect(sayVerdict(LANGUAGES.es, nameOf, { kind: 'won', ids: [BETO], total: 20 })).toBe(
			es['table.wins'].replace('{names}', 'Beto').replace('{total}', '20'),
		);
	});

	it('names the audience’s seat and one who left as game-kit does', () => {
		const said = sayVerdict(LANGUAGES.en, nameOf, {
			kind: 'won',
			ids: [AUDIENCE_SEAT, 'p-gone'],
			total: 18,
		});
		expect(said).toBe(`${kit('scoreboard.audience')} and ${kit('scoreboard.gone')} tie with 18`);
	});
});

describe('faceOf', () => {
	it('shows a hand played as the table sees it: its first card, and the rest face down', () => {
		const game = readTwentyOneGame({ phase: 'play', view: VIEWS.play });
		const hand = game?.view.hands[BETO];
		if (hand === undefined) throw new Error('no hand');
		expect(faceOf(hand, false)).toEqual({ cards: ['9S'], hidden: 2 });
		expect(faceOf(hand, true)).toEqual({ cards: ['9S'], hidden: 2 });
	});

	it('keeps a settled hand face down but its first card until the turn, then every card', () => {
		const hand = resultOf().hands[DANI];
		if (hand === undefined) throw new Error('no hand');
		expect(faceOf(hand, false)).toEqual({ cards: ['5C'], hidden: 2 });
		expect(faceOf(hand, true)).toEqual({ cards: ['5C', '10S', '9D'], hidden: 0 });
	});
});
