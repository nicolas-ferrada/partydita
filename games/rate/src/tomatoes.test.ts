// Rate's tomatoes: at the author of the round's missed but, at the table, as the result comes, or
// once the round's moment gives the screen back; over by the result's end; once, and only as news.
import { followMoments, type StripCues, type StripStunt } from '@partydita/game-kit';
import {
	AUDIENCE_SEAT,
	RATE_PHASES,
	type RateGame,
	type RatedBut,
	type RatePhase,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, snapshotOf, translatorOf, VIEWS } from './fixtures';
import { momentWords, roundMomentBetween } from './moment';
import { screenOf } from './screen';
import { en } from './texts/en';
import { followTomatoes, tomatoesBetween } from './tomatoes';

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
function gameIn(phase: RatePhase, change: object = {}): RateGame {
	const { game } = screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } }));
	if (game === null) throw new Error(`The ${phase} view is off the API’s shape`);
	return game;
}

/** A revealed but of the round, by `by`. */
const but = (id: number, by: string, text: string): RatedBut => ({
	id,
	text,
	by,
	target: 5,
	guesses: {},
	average: null,
	miss: null,
	points: {},
	writer: 0,
});

const RATED = [
	but(0, CARO, 'snores like a tractor'),
	but(1, ANA, 'claps when the plane lands'),
	but(2, BETO, 'tips the waiter in coins'),
];

/**
 * Round `round`'s result, its clearest buts `clear` and the one missed most `missed`, with its view
 * changed by `view`.
 */
const resultOf = (
	clear: readonly number[],
	missed: number | null,
	view: object = {},
	round = 1,
): RateGame =>
	gameIn('round_result', {
		round,
		rated: RATED,
		result: { ...VIEWS.round_result.result, round, clear, missed },
		...view,
	});

const pelted = (id: string): StripStunt => ({ stunt: 'tomatoes', ids: [id] });

describe('tomatoesBetween', () => {
	it('throws them at the author of the but the table missed most, as the result comes', () => {
		expect(tomatoesBetween(gameIn('reveal'), resultOf([0], 2))).toEqual(pelted(BETO));
		expect(tomatoesBetween(gameIn('reveal'), resultOf([], 1))).toEqual(pelted(ANA));
	});

	it('throws none in a round with no missed but, or one the round’s revealed buts don’t hold', () => {
		expect(tomatoesBetween(gameIn('reveal'), resultOf([0], null))).toBeNull();
		expect(tomatoesBetween(gameIn('reveal'), resultOf([0], 7))).toBeNull();
		expect(
			tomatoesBetween(gameIn('writing'), resultOf([], null, { rated: [], index: 0, total: 0 })),
		).toBeNull();
	});

	it('throws none at an author who isn’t at the table: one who left, or the audience’s seat', () => {
		expect(
			tomatoesBetween(gameIn('reveal'), resultOf([0], 2, { players: [ANA, CARO, DANI] })),
		).toBeNull();
		const audience = {
			players: [ANA, BETO, AUDIENCE_SEAT],
			rated: [...RATED, but(3, AUDIENCE_SEAT, 'hums in the lift')],
		};
		expect(tomatoesBetween(gameIn('reveal'), resultOf([0], 3, audience))).toBeNull();
	});

	it('throws none in any other phase, on a first screen, or as the same result comes again', () => {
		for (const phase of RATE_PHASES.filter((each) => each !== 'round_result'))
			expect(tomatoesBetween(gameIn('reveal'), gameIn(phase)), phase).toBeNull();
		expect(tomatoesBetween(null, resultOf([0], 2))).toBeNull();
		expect(tomatoesBetween(resultOf([0], 2), resultOf([0], 2, { ready: [CARO] }))).toBeNull();
		// The next round's comes after this one's.
		expect(tomatoesBetween(resultOf([0], 2), resultOf([0], 1, {}, 2))).toEqual(pelted(ANA));
	});
});

describe('followTomatoes', () => {
	/** A strip that records the stunts it's asked for, with when they're over by. */
	function fakeStrip() {
		const asked: unknown[] = [];
		const strip: Pick<StripCues, 'stunt'> = {
			stunt: (stunt, until) => void asked.push([stunt, until]),
		};
		return { strip, asked };
	}

	it('throws them at once as the result comes where no moment holds the screen, over by its end', () => {
		const { strip, asked } = fakeStrip();
		const follow = followTomatoes(strip);
		follow(gameIn('reveal'), 50_000, false);
		follow(resultOf([], 2), 60_000, false);
		expect(asked).toEqual([[pelted(BETO), 60_000]]);
		// Once: not again as the same result comes back, nor as its view changes.
		follow(resultOf([], 2, { ready: [CARO] }), 60_000, false);
		expect(asked).toHaveLength(1);
	});

	it('waits for the round’s moment to give the screen back, then throws them', () => {
		const { strip, asked } = fakeStrip();
		const follow = followTomatoes(strip);
		follow(gameIn('reveal'), 50_000, false);
		follow(resultOf([0], 2), 60_000, true);
		follow(resultOf([0], 2, { ready: [CARO] }), 60_000, true);
		expect(asked).toEqual([]);
		follow(resultOf([0], 2, { ready: [CARO] }), 60_000, false);
		expect(asked).toEqual([[pelted(BETO), 60_000]]);
		follow(resultOf([0], 2, { ready: [CARO] }), 60_000, false);
		expect(asked).toHaveLength(1);
	});

	it('drops those still waiting as the result goes, with the moment', () => {
		const { strip, asked } = fakeStrip();
		const follow = followTomatoes(strip);
		follow(gameIn('reveal'), 50_000, false);
		follow(resultOf([0], 2), 60_000, true);
		follow(gameIn('writing', { round: 2 }), 90_000, false);
		follow(gameIn('game_over'), null, false);
		expect(asked).toEqual([]);
	});

	it('throws none on a screen that comes in on the result', () => {
		const { strip, asked } = fakeStrip();
		const follow = followTomatoes(strip);
		follow(resultOf([], 2), 60_000, false);
		follow(resultOf([], 2), 60_000, false);
		expect(asked).toEqual([]);
	});

	it('follows the round’s moment as the screen does: after it, on every result that brings one', async () => {
		const { strip, asked } = fakeStrip();
		const gives: (() => void)[] = [];
		let held = false;
		const moments = followMoments(
			roundMomentBetween,
			{ moment: () => new Promise<void>((resolve) => gives.push(resolve)) },
			(moment) => momentWords(translatorOf(en), (id) => id, moment),
			(on) => (held = on),
		);
		const tomatoes = followTomatoes(strip);
		const show = (game: RateGame, deadline: number) => {
			moments(game, deadline);
			tomatoes(game, deadline, held);
		};
		show(gameIn('reveal'), 50_000);
		show(resultOf([0], 2), 60_000);
		expect(asked).toEqual([]);
		gives.shift()?.();
		await new Promise((resolve) => setTimeout(resolve, 0));
		tomatoes(resultOf([0], 2), 60_000, held);
		expect(asked).toEqual([[pelted(BETO), 60_000]]);
	});
});
