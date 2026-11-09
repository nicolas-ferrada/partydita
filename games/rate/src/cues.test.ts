import type { StripCues } from '@partydita/game-kit';
import {
	AUDIENCE_SEAT,
	RATE_GUESS_POINTS,
	RATE_PHASES,
	type RateGame,
	type RatePhase,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { cueStrip, reactionsBetween, turnCueOf } from './cues';
import { ANA, BETO, CARO, DANI, snapshotOf, VIEWS } from './fixtures';
import { screenOf } from './screen';

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
function gameIn(phase: RatePhase, change: object = {}): RateGame {
	const { game } = screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } }));
	if (game === null) throw new Error(`The ${phase} view is off the API’s shape`);
	return game;
}

/** The rating of the round's but at `index`, with its view changed by `change`. */
const ratingAt = (index: number, change: object = {}) =>
	gameIn('rating', { index, current: { id: index, text: `but ${index}` }, ...change });

/**
 * The reveal of the fixtures' second but, Ana's, its number 9, guessed 8 by Beto, 9 by Caro and 6
 * by Dani, which gave Ana 2: changed by `change`, with the view changed by `view`.
 */
const revealing = (change: object = {}, view: object = {}) => {
	const [first, onScreen] = VIEWS.reveal.rated;
	return gameIn('reveal', { rated: [first, { ...onScreen, ...change }], ...view });
};

/** The round's result, with the round's points changed to `points`. */
const resultWith = (points: Readonly<Record<string, number>>, view: object = {}) =>
	gameIn('round_result', { result: { ...VIEWS.round_result.result, points }, ...view });

/** A strip that only records what it's asked to show, as the plaza would draw it. */
function fakeStrip() {
	const asked: unknown[] = [];
	const strip: StripCues = {
		point: (pointing) => void asked.push(['point', pointing]),
		turn: (id) => void asked.push(['turn', id]),
		react: (ids, reaction) => void asked.push(['react', ids, reaction]),
		moment: (moment) => {
			asked.push(['moment', moment]);
			return Promise.resolve();
		},
	};
	return { strip, asked };
}

/** Views of the writing and the rating as full of news as they get: who wrote, who guessed. */
const WRITING_NEWS = [
	gameIn('writing'),
	gameIn('writing', { ready: [ANA, BETO, CARO, DANI] }),
	gameIn('writing', { round: 2, ready: [] }),
];
const RATING_NEWS = [
	ratingAt(0, { raters: [], guessed: 0 }),
	ratingAt(0, { raters: [BETO, CARO], guessed: 2 }),
	ratingAt(0, { raters: [BETO, CARO, DANI], guessed: 3 }),
	ratingAt(2, { raters: [ANA] }),
];

describe('turnCueOf', () => {
	it('stands out the revealed but’s author while the reveal shows', () => {
		expect(turnCueOf(revealing())).toBe(ANA);
		expect(turnCueOf(revealing({ by: DANI }))).toBe(DANI);
	});

	it('stands out nobody while everyone writes or a but is guessed, whatever the view holds', () => {
		for (const game of [...WRITING_NEWS, ...RATING_NEWS]) expect(turnCueOf(game)).toBeNull();
	});

	it('stands out nobody at the round’s result, at the game’s end or with nothing to draw', () => {
		expect(turnCueOf(gameIn('round_result'))).toBeNull();
		expect(turnCueOf(gameIn('game_over'))).toBeNull();
		expect(turnCueOf(null)).toBeNull();
	});

	it('stands out nobody for an author who isn’t at the table, nor for the audience’s seat', () => {
		expect(turnCueOf(revealing({ by: 'p-gone' }))).toBeNull();
		expect(
			turnCueOf(revealing({ by: AUDIENCE_SEAT }, { players: [ANA, BETO, AUDIENCE_SEAT] })),
		).toBeNull();
	});
});

describe('reactionsBetween', () => {
	it('brings nothing on the first screen, which may come mid-phase', () => {
		for (const phase of RATE_PHASES)
			expect(reactionsBetween(null, gameIn(phase)), phase).toEqual([]);
		expect(reactionsBetween(null, revealing())).toEqual([]);
	});

	it('brings nothing while everyone writes or a but is guessed, whatever the view holds', () => {
		const all = [...WRITING_NEWS, ...RATING_NEWS];
		for (const before of [null, ...all, revealing(), gameIn('round_result')])
			for (const now of all) expect(reactionsBetween(before, now)).toEqual([]);
	});

	it('is glad for whoever guessed the number exactly, and for the author the table read, in the room’s order', () => {
		expect(reactionsBetween(gameIn('rating'), revealing())).toEqual([
			{ ids: [ANA, CARO], reaction: 'joy' },
		]);
		const both = { guesses: { [DANI]: 9, [BETO]: 8, [CARO]: 9 } };
		expect(reactionsBetween(gameIn('rating'), revealing({ ...both, writer: 1 }))).toEqual([
			{ ids: [CARO, DANI], reaction: 'joy' },
		]);
	});

	it('is glad for the author where their points reach what a guess one away scores, as the API documents it', () => {
		const { oneAway } = RATE_GUESS_POINTS;
		const noneExact = { guesses: { [BETO]: 8, [CARO]: 8 } };
		expect(
			reactionsBetween(gameIn('rating'), revealing({ ...noneExact, writer: oneAway })),
		).toEqual([{ ids: [ANA], reaction: 'joy' }]);
		expect(
			reactionsBetween(gameIn('rating'), revealing({ ...noneExact, writer: oneAway - 1 })),
		).toEqual([]);
	});

	it('is surprised for the author the table missed, though someone guessed', () => {
		expect(
			reactionsBetween(
				gameIn('rating'),
				revealing({ guesses: { [BETO]: 2, [CARO]: 9 }, writer: 0 }),
			),
		).toEqual([
			{ ids: [CARO], reaction: 'joy' },
			{ ids: [ANA], reaction: 'surprise' },
		]);
		expect(
			reactionsBetween(gameIn('rating'), revealing({ guesses: { [BETO]: 2 }, writer: 0 })),
		).toEqual([{ ids: [ANA], reaction: 'surprise' }]);
	});

	it('brings nothing where nobody guessed', () => {
		expect(
			reactionsBetween(
				gameIn('rating'),
				revealing({ guesses: {}, points: {}, average: null, writer: 0 }),
			),
		).toEqual([]);
	});

	it('never reacts for the audience’s seat, nor for one who left the table', () => {
		const players = [ANA, BETO, CARO, AUDIENCE_SEAT];
		const guesses = { [AUDIENCE_SEAT]: 9, [DANI]: 9, [BETO]: 2 };
		expect(
			reactionsBetween(gameIn('rating'), revealing({ guesses, writer: 1 }, { players })),
		).toEqual([]);
		expect(
			reactionsBetween(gameIn('rating'), revealing({ by: 'p-gone', guesses, writer: 0 })),
		).toEqual([{ ids: [DANI], reaction: 'joy' }]);
	});

	it('brings the reveal’s reactions once, and again only for the next but', () => {
		expect(reactionsBetween(revealing(), revealing())).toEqual([]);
		expect(reactionsBetween(revealing(), revealing({}, { raters: [] }))).toEqual([]);
		const next = revealing({ id: 2 }, { index: 2, current: { id: 2, text: 'hums in elevators' } });
		expect(reactionsBetween(revealing(), next)).toEqual([{ ids: [ANA, CARO], reaction: 'joy' }]);
	});

	it('is glad for the round’s best at the table, a tie included', () => {
		expect(reactionsBetween(revealing(), gameIn('round_result'))).toEqual([
			{ ids: [CARO], reaction: 'joy' },
		]);
		const tie = { [ANA]: 7, [BETO]: 2, [CARO]: 7 };
		expect(reactionsBetween(revealing(), resultWith(tie))).toEqual([
			{ ids: [ANA, CARO], reaction: 'joy' },
		]);
	});

	it('is glad for nobody where nobody scored, or the audience’s seat scored the most', () => {
		expect(reactionsBetween(revealing(), resultWith({ [ANA]: 0, [BETO]: 0 }))).toEqual([]);
		const audience = { [AUDIENCE_SEAT]: 9, [CARO]: 7 };
		expect(
			reactionsBetween(
				revealing(),
				resultWith(audience, { players: [ANA, BETO, CARO, AUDIENCE_SEAT] }),
			),
		).toEqual([]);
	});

	it('is glad for the game’s winners at the table', () => {
		expect(reactionsBetween(gameIn('round_result'), gameIn('game_over'))).toEqual([
			{ ids: [BETO], reaction: 'joy' },
		]);
		expect(
			reactionsBetween(
				gameIn('round_result'),
				gameIn('game_over', {
					players: [ANA, BETO, AUDIENCE_SEAT],
					winners: [AUDIENCE_SEAT, ANA, 'p-gone'],
				}),
			),
		).toEqual([{ ids: [ANA], reaction: 'joy' }]);
	});

	it('brings the result’s and the end’s reactions once, not as they come again', () => {
		expect(reactionsBetween(gameIn('round_result'), gameIn('round_result'))).toEqual([]);
		expect(reactionsBetween(gameIn('game_over'), gameIn('game_over'))).toEqual([]);
	});
});

describe('cueStrip', () => {
	it('shows only whom it stands out and its reactions, and never points', () => {
		const { strip, asked } = fakeStrip();
		const cue = cueStrip(strip);
		for (const game of [
			gameIn('writing'),
			gameIn('writing', { ready: [CARO] }),
			ratingAt(0),
			ratingAt(0, { raters: [CARO, DANI], guessed: 2 }),
			revealing(),
			gameIn('round_result'),
		])
			cue(game);
		expect(asked).toEqual([
			['turn', null],
			['turn', null],
			['turn', null],
			['turn', null],
			['turn', ANA],
			['react', [ANA, CARO], 'joy'],
			['turn', null],
			['react', [CARO], 'joy'],
		]);
	});

	it('stands out the author of a reveal it comes in on, with no reaction', () => {
		const { strip, asked } = fakeStrip();
		cueStrip(strip)(revealing());
		expect(asked).toEqual([['turn', ANA]]);
	});
});
