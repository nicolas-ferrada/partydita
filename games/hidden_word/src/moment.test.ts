import { followMoments, type StripMoment } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, MOVES, snapshotOf, translatorOf, VIEWS, WORD } from './fixtures';
import { momentWords, wordMomentBetween, type WordMoment } from './moment';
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
	change: object = {},
) =>
	gameIn('word_result', {
		round,
		result: { ...VIEWS.word_result.result, round, outcome, by },
		...(outcome === 'popped' ? { last: MOVES.miss.last, misses: 9 } : {}),
		...change,
	});

/** The balloon popped by the audience's seat's miss, with the seat at the table. */
const poppedByTheAudience = () =>
	resultOf('popped', null, 2, {
		players: [ANA, BETO, CARO, DANI, AUDIENCE_SEAT],
		last: { kind: 'letter', by: AUDIENCE_SEAT, letter: 'z', hits: 0 },
	});

/** The stunts a word's moment plays, by name and on whom. */
const stuntsIn = (moment: WordMoment | null) =>
	moment?.stunts?.map(({ stunt, ids }) => `${stunt} ${ids.join(' ')}`);

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('wordMomentBetween', () => {
	it('moves in on whoever got the word as its result comes, with the word, floating them up', () => {
		const before = gameIn('turn');
		expect(wordMomentBetween(before, resultOf('guessed'))).toEqual({
			round: 2,
			outcome: 'guessed',
			focus: BETO,
			word: WORD,
			stunts: [{ stunt: 'floated', ids: [BETO] }],
		});
		expect(wordMomentBetween(before, resultOf('completed', CARO))).toEqual({
			round: 2,
			outcome: 'completed',
			focus: CARO,
			word: WORD,
			stunts: [{ stunt: 'floated', ids: [CARO] }],
		});
	});

	it('moves in on whoever’s mistake popped the balloon, which bursts in their face', () => {
		expect(wordMomentBetween(gameIn('turn'), resultOf('popped', null))).toEqual({
			round: 2,
			outcome: 'popped',
			focus: DANI,
			word: WORD,
			stunts: [
				{ stunt: 'blownBack', ids: [DANI] },
				{ stunt: 'scorched', ids: [DANI] },
			],
		});
		// Whatever the mistake was: a wrong word, or the clock.
		for (const last of [MOVES.wrongWord.last, MOVES.timeout.last]) {
			const moment = wordMomentBetween(gameIn('turn'), resultOf('popped', null, 2, { last }));
			expect(stuntsIn(moment)).toEqual([`blownBack ${DANI}`, `scorched ${DANI}`]);
		}
	});

	it('plays no stunt on whoever isn’t sitting at the table, though it still moves in', () => {
		const before = gameIn('turn');
		const withTheSeat = { players: [ANA, BETO, CARO, DANI, AUDIENCE_SEAT] };
		// The audience's seat, which no one sits in, whether its letter popped the balloon or got the word.
		const popped = wordMomentBetween(before, poppedByTheAudience());
		expect(popped?.focus).toBe(AUDIENCE_SEAT);
		expect(stuntsIn(popped)).toEqual([]);
		const got = wordMomentBetween(before, resultOf('completed', AUDIENCE_SEAT, 2, withTheSeat));
		expect(got?.focus).toBe(AUDIENCE_SEAT);
		expect(stuntsIn(got)).toEqual([]);
		// One who left since: Dani, whose miss popped it, or Beto, who got it.
		const popper = wordMomentBetween(before, resultOf('popped', null, 2, { players: [ANA, BETO] }));
		expect(popper?.focus).toBe(DANI);
		expect(stuntsIn(popper)).toEqual([]);
		const getter = wordMomentBetween(
			before,
			resultOf('guessed', BETO, 2, { players: [ANA, DANI] }),
		);
		expect(getter?.focus).toBe(BETO);
		expect(stuntsIn(getter)).toEqual([]);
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

describe('the word’s moment, followed', () => {
	it('asks for it once, on whoever got the word, with its stunt, until the phase’s end, and holds meanwhile', async () => {
		const asked: StripMoment[] = [];
		const gives: (() => void)[] = [];
		const held: boolean[] = [];
		const follow = followMoments(
			wordMomentBetween,
			{
				moment: (moment) => {
					asked.push(moment);
					return new Promise<void>((resolve) => gives.push(resolve));
				},
			},
			({ focus, outcome, word }: WordMoment) => ({ title: `${focus} ${outcome}`, detail: word }),
			(on) => void held.push(on),
		);
		follow(gameIn('turn'), 50_000);
		follow(resultOf('guessed'), 60_000);
		expect(asked).toEqual([
			{
				focus: BETO,
				title: `${BETO} guessed`,
				detail: WORD,
				until: 60_000,
				stunts: [{ stunt: 'floated', ids: [BETO] }],
			},
		]);
		expect(held).toEqual([true]);
		// The same phase again, as the room opens again, or as someone says they're ready, asks for none.
		follow(resultOf('guessed'), 60_000);
		follow(gameIn('word_result', { ready: [ANA, BETO] }), 60_000);
		expect(asked).toHaveLength(1);
		gives.shift()?.();
		await settled();
		expect(held).toEqual([true, false]);
	});

	/** What the strip is asked for as the screen draws each of `games`, with the phase's deadline. */
	const askedFor = (...games: Parameters<typeof wordMomentBetween>[1][]): StripMoment[] => {
		const asked: StripMoment[] = [];
		const follow = followMoments(
			wordMomentBetween,
			{
				moment: (moment) => {
					asked.push(moment);
					return Promise.resolve();
				},
			},
			({ outcome, word }: WordMoment) => ({ title: outcome, detail: word }),
			() => {},
		);
		for (const game of games) follow(game, 60_000);
		return asked;
	};

	it('asks for the balloon in the face of whoever popped it, as its result comes', () => {
		expect(askedFor(gameIn('turn'), gameIn('turn', MOVES.miss), resultOf('popped', null))).toEqual([
			{
				focus: DANI,
				title: 'popped',
				detail: WORD,
				until: 60_000,
				stunts: [
					{ stunt: 'blownBack', ids: [DANI] },
					{ stunt: 'scorched', ids: [DANI] },
				],
			},
		]);
	});

	it('asks for no stunt before the result, nor on a screen that comes in on it', () => {
		// The miss that pops it is a turn's news, not yet the word's result.
		expect(askedFor(gameIn('turn'), gameIn('turn', MOVES.miss))).toEqual([]);
		expect(askedFor(resultOf('popped', null))).toEqual([]);
		expect(askedFor(resultOf('guessed'), resultOf('guessed'))).toEqual([]);
		expect(askedFor(resultOf('guessed'), gameIn('game_over'))).toEqual([]);
	});

	it('asks for the moment without a stunt where its player isn’t at the table', () => {
		const [moment] = askedFor(gameIn('turn'), poppedByTheAudience());
		expect(moment?.focus).toBe(AUDIENCE_SEAT);
		expect(moment).not.toHaveProperty('stunts');
	});
});
