import type { StripCues } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { cueStrip, reactionsBetween } from './cues';
import { ANA, BETO, CARO, DANI, snapshotOf, VIEWS, ZOE } from './fixtures';
import { screenOf } from './screen';

type Phase = keyof typeof VIEWS;

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: Phase, change: object = {}) =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;

/** A reveal where each of `choices` answered as it says: Canberra, 1, is right. */
const revealOf = (choices: Readonly<Record<string, number | null>>, change: object = {}) =>
	gameIn('reveal', { result: { ...VIEWS.reveal.result, choices }, ...change });

/** The next question, open, with nobody's answer in yet. */
const NEXT = { index: 4, answered: [], correct: null, result: null };

/** Whatever a question's view may hold as it goes: answers coming in, its opening, a double. */
const QUESTIONS = [
	gameIn('question', NEXT),
	gameIn('question', { ...NEXT, answered: [ANA] }),
	gameIn('question', { ...NEXT, answered: [ANA, BETO, CARO, DANI] }),
	gameIn('question', { ...NEXT, opensAt: 0 }),
	gameIn('question', { ...NEXT, index: 9, question: { ...VIEWS.question.question, double: true } }),
	gameIn('question', { ...NEXT, players: [ANA, BETO, CARO, DANI, ZOE], answered: [ZOE] }),
];

/** A strip that records everything it's asked, as the plaza would draw it. */
function fakeStrip() {
	const asked: unknown[] = [];
	const strip: StripCues = {
		point: (pointing) => void asked.push(['point', pointing]),
		turn: (id) => void asked.push(['turn', id]),
		react: (ids, reaction) => void asked.push(['react', ids, reaction]),
		moment(moment) {
			asked.push(['moment', moment]);
			return Promise.resolve();
		},
	};
	return { strip, asked };
}

describe('reactionsBetween', () => {
	it('is glad for those at the table who got the question right, as it is revealed', () => {
		expect(reactionsBetween(gameIn('question'), gameIn('reveal'))).toEqual([
			{ ids: [ANA], reaction: 'joy' },
		]);
		expect(
			reactionsBetween(gameIn('question'), revealOf({ [ANA]: 1, [BETO]: 1, [CARO]: 3, [DANI]: 1 })),
		).toEqual([{ ids: [ANA, BETO, DANI], reaction: 'joy' }]);
	});

	it('brings nothing at a reveal nobody got right', () => {
		expect(
			reactionsBetween(
				gameIn('question'),
				revealOf({ [ANA]: 0, [BETO]: 2, [CARO]: null, [DANI]: null }),
			),
		).toEqual([]);
	});

	it('brings nothing during a question, whatever its view holds', () => {
		const before = [null, gameIn('reveal'), gameIn('question'), ...QUESTIONS];
		for (const was of before)
			for (const now of QUESTIONS) expect(reactionsBetween(was, now)).toEqual([]);
	});

	it("is glad for the game's winners at the table, and for nobody when there are none", () => {
		expect(reactionsBetween(gameIn('reveal'), gameIn('game_over'))).toEqual([
			{ ids: [ANA], reaction: 'joy' },
		]);
		expect(
			reactionsBetween(gameIn('reveal'), gameIn('game_over', { winners: [ANA, CARO] })),
		).toEqual([{ ids: [ANA, CARO], reaction: 'joy' }]);
		expect(reactionsBetween(gameIn('reveal'), gameIn('game_over', { winners: [] }))).toEqual([]);
		// The game cut short mid-question.
		const early = { result: null, winners: [BETO], endReason: 'not_enough_players' };
		expect(reactionsBetween(gameIn('question'), gameIn('game_over', early))).toEqual([
			{ ids: [BETO], reaction: 'joy' },
		]);
	});

	it('leaves out the audience’s seat, which no one sits in, and whoever left the table', () => {
		const players = [ANA, BETO, CARO, AUDIENCE_SEAT];
		const choices = { [ANA]: 1, [BETO]: 0, [CARO]: null, [AUDIENCE_SEAT]: 1, [DANI]: 1 };
		expect(reactionsBetween(gameIn('question'), revealOf(choices, { players }))).toEqual([
			{ ids: [ANA], reaction: 'joy' },
		]);
		expect(
			reactionsBetween(
				gameIn('reveal'),
				gameIn('game_over', { players, winners: [AUDIENCE_SEAT, DANI] }),
			),
		).toEqual([]);
	});

	it('brings nothing after nothing, nor as the same screen comes back', () => {
		for (const phase of Object.keys(VIEWS) as Phase[]) {
			expect(reactionsBetween(null, gameIn(phase)), phase).toEqual([]);
			expect(reactionsBetween(gameIn(phase), gameIn(phase)), phase).toEqual([]);
			expect(reactionsBetween(gameIn(phase), null), phase).toEqual([]);
		}
	});

	it('brings a reveal that came while the room was opening again, once', () => {
		const later = { index: 5 };
		expect(reactionsBetween(gameIn('reveal'), gameIn('reveal', later))).toEqual([
			{ ids: [ANA], reaction: 'joy' },
		]);
	});
});

describe('cueStrip', () => {
	it('reacts at each reveal and at the game’s end, once, and asks the strip nothing else', () => {
		const { strip, asked } = fakeStrip();
		const see = cueStrip(strip);
		see(gameIn('question'));
		for (const question of QUESTIONS) see(question);
		see(gameIn('reveal'));
		// The room opening again on the same reveal brings nothing.
		see(gameIn('reveal'));
		see(gameIn('question', NEXT));
		see(revealOf({ [ANA]: 0, [BETO]: 1, [CARO]: 1, [DANI]: null }, { index: 4 }));
		see(gameIn('game_over'));
		expect(asked).toEqual([
			['react', [ANA], 'joy'],
			['react', [BETO, CARO], 'joy'],
			['react', [ANA], 'joy'],
		]);
	});
});
