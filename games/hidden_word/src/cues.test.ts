import type { StripCues } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { cueStrip, reactionsBetween, turnCueOf } from './cues';
import { ANA, BETO, CARO, DANI, MOVES, snapshotOf, VIEWS } from './fixtures';
import { screenOf } from './screen';

type Phase = keyof typeof VIEWS;

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: Phase, change: object = {}) =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;

const moved = (move: keyof typeof MOVES) => gameIn('turn', MOVES[move]);

/** A word's result, as it ended: guessed by `by`, finished by them, or the balloon popped. */
const resultOf = (outcome: 'guessed' | 'completed' | 'popped', by: string | null = BETO) =>
	gameIn('word_result', { result: { ...VIEWS.word_result.result, outcome, by } });

const EVERYONE = [ANA, BETO, CARO, DANI];

/** A strip that only records what it's asked to show, as the plaza would draw it. */
function fakeStrip() {
	const asked: unknown[] = [];
	const strip: Pick<StripCues, 'turn' | 'react'> = {
		turn: (id) => void asked.push(['turn', id]),
		react: (ids, reaction) => void asked.push(['react', ids, reaction]),
	};
	return { strip, asked };
}

describe('turnCueOf', () => {
	it('stands out whoever plays the turn', () => {
		expect(turnCueOf(gameIn('turn'))).toBe(DANI);
		expect(turnCueOf(moved('hit'))).toBe(ANA);
	});

	it('stands out nobody out of the turns, nor on the audience’s turn', () => {
		expect(turnCueOf(gameIn('word_result'))).toBeNull();
		expect(turnCueOf(gameIn('game_over'))).toBeNull();
		expect(turnCueOf(null)).toBeNull();
		expect(
			turnCueOf(gameIn('turn', { players: [...EVERYONE, AUDIENCE_SEAT], turnOf: AUDIENCE_SEAT })),
		).toBeNull();
	});
});

describe('reactionsBetween', () => {
	it('is glad for whoever asked for a letter that is there', () => {
		expect(reactionsBetween(gameIn('turn'), moved('hit'))).toEqual([
			{ ids: [DANI], reaction: 'joy' },
		]);
	});

	it('surprises everyone at the table as a word risked is wrong', () => {
		expect(reactionsBetween(gameIn('turn'), moved('wrongWord'))).toEqual([
			{ ids: EVERYONE, reaction: 'surprise' },
		]);
	});

	it('brings nothing for a letter that isn’t there, the clock, or a turn with no move', () => {
		for (const move of ['miss', 'timeout', 'skipped'] as const)
			expect(reactionsBetween(gameIn('turn'), moved(move)), move).toEqual([]);
	});

	it('is glad for whoever got the word, and surprises everyone as the balloon pops', () => {
		const before = gameIn('turn');
		expect(reactionsBetween(before, resultOf('guessed'))).toEqual([
			{ ids: [BETO], reaction: 'joy' },
		]);
		expect(reactionsBetween(before, resultOf('completed', CARO))).toEqual([
			{ ids: [CARO], reaction: 'joy' },
		]);
		expect(reactionsBetween(before, resultOf('popped', null))).toEqual([
			{ ids: EVERYONE, reaction: 'surprise' },
		]);
	});

	it("is glad for the game's winners, and for nobody when nobody scored", () => {
		expect(reactionsBetween(gameIn('word_result'), gameIn('game_over'))).toEqual([
			{ ids: [BETO], reaction: 'joy' },
		]);
		expect(reactionsBetween(gameIn('word_result'), gameIn('game_over', { winners: [] }))).toEqual(
			[],
		);
	});

	it('leaves the audience’s seat out, which no one sits in', () => {
		const players = [...EVERYONE, AUDIENCE_SEAT];
		expect(
			reactionsBetween(
				gameIn('turn', { players }),
				gameIn('turn', { ...MOVES.wrongWord, players }),
			),
		).toEqual([{ ids: EVERYONE, reaction: 'surprise' }]);
		const audienceHit = { ...MOVES.hit, last: { ...MOVES.hit.last, by: AUDIENCE_SEAT } };
		expect(reactionsBetween(gameIn('turn'), gameIn('turn', audienceHit))).toEqual([]);
		expect(
			reactionsBetween(gameIn('word_result'), gameIn('game_over', { winners: [AUDIENCE_SEAT] })),
		).toEqual([]);
	});

	it('brings nothing after nothing, nor as the same screen comes back', () => {
		for (const phase of Object.keys(VIEWS) as Phase[]) {
			expect(reactionsBetween(null, gameIn(phase)), phase).toEqual([]);
			expect(reactionsBetween(gameIn(phase), gameIn(phase)), phase).toEqual([]);
			expect(reactionsBetween(gameIn(phase), null), phase).toEqual([]);
		}
		expect(reactionsBetween(moved('hit'), moved('hit'))).toEqual([]);
	});
});

describe('cueStrip', () => {
	it('shows whose turn it is as the game goes, and each reaction once', () => {
		const { strip, asked } = fakeStrip();
		const see = cueStrip(strip);
		see(gameIn('turn'));
		see(moved('hit'));
		// The room opening again with the same turn brings no reaction.
		see(moved('hit'));
		see(resultOf('popped', null));
		see(gameIn('game_over'));
		expect(asked).toEqual([
			['turn', DANI],
			['turn', ANA],
			['react', [DANI], 'joy'],
			['turn', ANA],
			['turn', null],
			['react', EVERYONE, 'surprise'],
			['turn', null],
			['react', [BETO], 'joy'],
		]);
	});
});
