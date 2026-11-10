import { namesOf } from '@partydita/game-kit';
import { AUDIENCE_SEAT, readTwentyOneGame, type TwentyOnePhaseViews } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, kit, SEATS, translatorOf, VIEWS, ZOE } from './fixtures';
import {
	faceOf,
	rowStatusOf,
	sayVerdict,
	seatResultOf,
	streamedHandOf,
	verdictOf,
	type Verdict,
} from './result';
import { rowsOf } from './table';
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

/**
 * The verdict at Beto's table, the hand turned, unless told otherwise: its seats as its rows show
 * them, none for one who watches.
 */
const verdict = (
	view: TwentyOnePhaseViews['result'],
	{ you = BETO, watching = false, turned = true } = {},
): Verdict => verdictOf(view, watching ? [] : [you, ...rowsOf(view, you).rivals], turned);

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

	it('names everyone tied for the hand at the table, in the room’s order, with the total they share', () => {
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
		expect(verdict(resultOf(), { you: ZOE, watching: true })).toEqual({ kind: 'goal' });
		expect(verdict(resultOf(), { watching: true })).toEqual({ kind: 'goal' });
		const alone = resultOf({ tables: [[BETO], [ANA, CARO, DANI]] });
		expect(verdict(alone)).toEqual({ kind: 'goal' });
		expect(verdict(alone, { turned: false })).toEqual({ kind: 'goal' });
	});

	it('gives the player whose rival left as the hand settled the goal, as their rows do', () => {
		// Ana left as the hand settled: the tables still name her, but her hand and her row are gone.
		const hands = Object.fromEntries(
			Object.entries(VIEWS.result.hands).filter(([id]) => id !== ANA),
		);
		for (const [ana, beto] of [
			[
				['win', 1],
				['lose', 0],
			],
			[
				['push', 1],
				['push', 1],
			],
			[
				['lose', 0],
				['win', 1],
			],
		] as [[string, number], [string, number]][]) {
			const left = resultOf({ players: [BETO, CARO, DANI], hands, ...outcomes(ana, beto) });
			expect(verdict(left), ana[0]).toEqual({ kind: 'goal' });
		}
	});

	it('names the audience’s seat as one more at the table', () => {
		const view = resultOf({
			players: [ANA, AUDIENCE_SEAT, BETO, CARO, DANI],
			tables: [
				[AUDIENCE_SEAT, BETO],
				[ANA, CARO, DANI],
			],
			hands: { ...VIEWS.result.hands, [AUDIENCE_SEAT]: { cards: ['10H', '9C'], done: true } },
			result: {
				outcomes: {
					...VIEWS.result.result.outcomes,
					[AUDIENCE_SEAT]: { outcome: 'push', points: 1 },
					[BETO]: { outcome: 'push', points: 1 },
				},
			},
		});
		expect(verdict(view)).toEqual({ kind: 'won', ids: [AUDIENCE_SEAT, BETO], total: 19 });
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
		expect(faceOf(hand, false)).toEqual({ cards: ['9S'], hidden: 2, done: false });
		expect(faceOf(hand, true)).toEqual({ cards: ['9S'], hidden: 2, done: false });
	});

	it('keeps a settled hand face down but its first card until the turn, then every card', () => {
		const hand = resultOf().hands[DANI];
		if (hand === undefined) throw new Error('no hand');
		expect(faceOf(hand, false)).toEqual({ cards: ['5C'], hidden: 2, done: false });
		expect(faceOf(hand, true)).toEqual({ cards: ['5C', '10S', '9D'], hidden: 0, done: false });
	});
});

describe('streamedHandOf', () => {
	it('shows the player’s hand being played as the table shows anyone’s, their first card and backs', () => {
		const game = readTwentyOneGame({ phase: 'play', view: VIEWS.play });
		if (game?.phase !== 'play') throw new Error('not a hand in play');
		expect(streamedHandOf(game.view, BETO)).toEqual({ cards: ['9S'], hidden: 2, done: false });
		expect(streamedHandOf(game.view, CARO)).toEqual({ cards: ['AH'], hidden: 1, done: true });
	});

	it('keeps the player’s settled hand face down but its first card, as anyone’s until the turn', () => {
		expect(streamedHandOf(resultOf(), BETO)).toEqual({ cards: ['9S'], hidden: 2, done: true });
	});

	it('gives nothing for one who wasn’t dealt in, nor for an id that is one of Object’s own keys', () => {
		expect(streamedHandOf(resultOf(), ZOE)).toBeNull();
		expect(streamedHandOf(resultOf(), 'constructor')).toBeNull();
	});
});

describe('rowStatusOf', () => {
	const t = LANGUAGES.en;
	const shown = (hand: string) => {
		const found = resultOf().hands[hand];
		if (found === undefined) throw new Error('no hand');
		return found;
	};

	it('says how a row’s hand ended once every hand turned, with the points it scored, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const statusOf = (id: string) =>
				rowStatusOf(texts, kit, faceOf(shown(id), true), seatResultOf(resultOf(), id), false);
			expect(statusOf(CARO), language).toEqual({
				text: `${texts('outcome.win')} ${kit('kit.gained', { points: 1 })}`,
				tone: 'scored',
			});
			expect(statusOf(ANA), language).toEqual({ text: texts('outcome.lose'), tone: 'missed' });
			expect(statusOf(DANI), language).toEqual({ text: texts('outcome.bust'), tone: 'missed' });
		}
		const push = { outcome: 'push', points: 2 } as const;
		expect(rowStatusOf(t, kit, faceOf(shown(ANA), true), push, false)).toEqual({
			text: `${t('outcome.push')} ${kit('kit.gained', { points: 2 })}`,
			tone: 'scored',
		});
	});

	it('says every row stood before the turn, a bust or a 21 included, and how a hand stands while it’s played', () => {
		for (const id of [ANA, CARO, DANI]) {
			expect(rowStatusOf(t, kit, faceOf(shown(id), false), null, false), id).toEqual({
				text: t('state.stood'),
				tone: null,
			});
		}
		const game = readTwentyOneGame({ phase: 'play', view: VIEWS.play });
		const hand = game?.view.hands[DANI];
		if (hand === undefined) throw new Error('no hand');
		expect(rowStatusOf(t, kit, faceOf(hand, false), null, true)).toEqual({
			text: t('state.thinking'),
			tone: null,
		});
	});

	it('follows the server’s outcome where it disagrees with the cards', () => {
		// Dani went over by the cards; the server says Dani won.
		const won = { outcome: 'win', points: 1 } as const;
		expect(rowStatusOf(t, kit, faceOf(shown(DANI), true), won, false).tone).toBe('scored');
	});
});
