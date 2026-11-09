import type { StripMoment } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, MOVES, snapshotOf, translatorOf, VIEWS, WORD } from './fixtures';
import { followMoments, momentWords, wordMomentBetween, type WordMoment } from './moment';
import { screenOf } from './screen';
import { en } from './texts/en';
import { es } from './texts/es';

type Phase = keyof typeof VIEWS;

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: Phase, change: object = {}) =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;

/**
 * Word `round`'s result, as it ended: guessed by `by`, finished by them, or the balloon popped by
 * Dani's last miss.
 */
const resultOf = (
	outcome: 'guessed' | 'completed' | 'popped',
	by: string | null = BETO,
	round = 2,
) =>
	gameIn('word_result', {
		round,
		result: { ...VIEWS.word_result.result, round, outcome, by },
		...(outcome === 'popped' ? { last: MOVES.miss.last, misses: 9 } : {}),
	});

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('wordMomentBetween', () => {
	it('moves in on whoever got the word as its result comes, with the word', () => {
		const before = gameIn('turn');
		expect(wordMomentBetween(before, resultOf('guessed'))).toEqual({
			round: 2,
			outcome: 'guessed',
			focus: BETO,
			word: WORD,
		});
		expect(wordMomentBetween(before, resultOf('completed', CARO))).toEqual({
			round: 2,
			outcome: 'completed',
			focus: CARO,
			word: WORD,
		});
	});

	it('moves in on whoever’s mistake popped the balloon', () => {
		expect(wordMomentBetween(gameIn('turn'), resultOf('popped', null))).toEqual({
			round: 2,
			outcome: 'popped',
			focus: DANI,
			word: WORD,
		});
	});

	it('brings none in any other phase', () => {
		expect(wordMomentBetween(gameIn('turn'), gameIn('turn', MOVES.hit))).toBeNull();
		expect(wordMomentBetween(gameIn('word_result'), gameIn('game_over'))).toBeNull();
		expect(wordMomentBetween(gameIn('turn'), gameIn('game_over'))).toBeNull();
	});

	it('brings none on a first screen, nor as the same result comes again', () => {
		expect(wordMomentBetween(null, resultOf('guessed'))).toBeNull();
		expect(wordMomentBetween(resultOf('guessed'), resultOf('guessed'))).toBeNull();
		// The next word's comes after this one's.
		expect(wordMomentBetween(resultOf('guessed'), resultOf('completed', ANA, 3))?.round).toBe(3);
	});
});

describe('momentWords', () => {
	const nameOf = (id: string): string =>
		({ [ANA]: 'Ana', [BETO]: 'Beto', [CARO]: 'Caro', [DANI]: 'Dani' })[id] ?? '?';
	const moment = (outcome: WordMoment['outcome'], focus: string): WordMoment => ({
		round: 2,
		outcome,
		focus,
		word: WORD,
	});

	it('says who got the word, or that the balloon popped, as the production client does', () => {
		const t = translatorOf(en);
		expect(momentWords(t, nameOf, moment('guessed', BETO))).toEqual({
			title: 'Beto guessed it!',
			detail: WORD,
		});
		expect(momentWords(t, nameOf, moment('completed', CARO))).toEqual({
			title: 'Caro finished it!',
			detail: WORD,
		});
		expect(momentWords(t, nameOf, moment('popped', DANI))).toEqual({
			title: 'The balloon popped!',
			detail: WORD,
		});
	});

	it('says it in Spanish too', () => {
		const t = translatorOf(es);
		expect(momentWords(t, nameOf, moment('guessed', BETO)).title).toBe('¡Beto la adivinó!');
		expect(momentWords(t, nameOf, moment('completed', CARO)).title).toBe('¡Caro la completó!');
		expect(momentWords(t, nameOf, moment('popped', DANI)).title).toBe('¡Reventó el globo!');
	});
});

describe('followMoments', () => {
	function setUp() {
		const asked: StripMoment[] = [];
		const gives: (() => void)[] = [];
		const held: boolean[] = [];
		const follow = followMoments(
			{
				moment: (moment) => {
					asked.push(moment);
					return new Promise<void>((resolve) => gives.push(resolve));
				},
			},
			({ focus, outcome, word }: WordMoment) => ({ title: `${focus} ${outcome}`, detail: word }),
			(on) => void held.push(on),
		);
		return { asked, gives, held, follow };
	}

	it('asks for the word’s moment once, until the phase’s end, and holds meanwhile', async () => {
		const { asked, gives, held, follow } = setUp();
		follow(gameIn('turn'), 50_000);
		follow(resultOf('guessed'), 60_000);
		expect(asked).toEqual([{ focus: BETO, title: `${BETO} guessed`, detail: WORD, until: 60_000 }]);
		expect(held).toEqual([true]);
		// The same phase again, as the room opens again, or as someone says they're ready, asks for none.
		follow(resultOf('guessed'), 60_000);
		follow(gameIn('word_result', { ready: [ANA, BETO] }), 60_000);
		expect(asked).toHaveLength(1);
		gives.shift()?.();
		await settled();
		expect(held).toEqual([true, false]);
	});

	it('never plays a word’s moment twice, whatever comes between', () => {
		const { asked, follow } = setUp();
		follow(gameIn('turn'), null);
		follow(resultOf('popped', null), null);
		follow(null, null);
		follow(gameIn('turn'), null);
		follow(resultOf('popped', null), null);
		expect(asked).toHaveLength(1);
		follow(gameIn('turn', { round: 3, turn: 12 }), null);
		follow(resultOf('completed', ANA, 3), null);
		expect(asked.map(({ focus }) => focus)).toEqual([DANI, ANA]);
	});

	it('asks for none on a screen that comes in on the result, and holds nothing back', () => {
		const { asked, held, follow } = setUp();
		follow(resultOf('guessed'), 60_000);
		follow(gameIn('game_over'), 70_000);
		expect(asked).toEqual([]);
		expect(held).toEqual([]);
	});

	it('lets go of what it holds only as the latest moment gives the screen back', async () => {
		const { gives, held, follow } = setUp();
		follow(gameIn('turn'), null);
		follow(resultOf('guessed'), null);
		follow(gameIn('turn', { round: 3, turn: 12 }), null);
		follow(resultOf('popped', null, 3), null);
		gives.shift()?.();
		await settled();
		expect(held).toEqual([true, true]);
		gives.shift()?.();
		await settled();
		expect(held).toEqual([true, true, false]);
	});
});
