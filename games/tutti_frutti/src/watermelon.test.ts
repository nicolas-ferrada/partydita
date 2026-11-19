// Tutti Frutti's watermelon: on whoever called STOP! too soon, at the table, as the result comes, or
// once the round's moment gives the screen back; over by the result's end; once, and only as news.
import { followMoments, type StripCues, type StripStunt } from '@partydita/game-kit';
import {
	AUDIENCE_SEAT,
	TUTTI_FRUTTI_PHASES,
	type TuttiFruttiGame,
	type TuttiFruttiPhase,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, snapshotOf, translatorOf, VIEWS } from './fixtures';
import { momentWords, roundMomentBetween } from './moment';
import { screenOf } from './screen';
import { en } from './texts/en';
import { followWatermelon, watermelonBetween } from './watermelon';

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
function gameIn(phase: TuttiFruttiPhase, change: object = {}): TuttiFruttiGame {
	const { game } = screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } }));
	if (game === null) throw new Error(`The ${phase} view is off the API’s shape`);
	return game;
}

/**
 * Round `round`'s result, where `penalized` called STOP! too soon and scored nothing for it, or
 * nobody did, with its view changed by `view`. Beto scores the most either way.
 */
const resultOf = (penalized: string | null, view: object = {}, round = 2): TuttiFruttiGame => {
	const { result } = VIEWS.round_result as { result: { points: object } };
	return gameIn('round_result', {
		round,
		result: {
			...result,
			round,
			bastaBy: penalized ?? BETO,
			bastaPenalty: penalized,
			points: { ...result.points, ...(penalized === null ? {} : { [penalized]: 0 }) },
		},
		...view,
	});
};

const dropped = (id: string): StripStunt => ({ stunt: 'watermelon', ids: [id] });

describe('watermelonBetween', () => {
	it('drops it on whoever called STOP! too soon, as the result comes', () => {
		expect(watermelonBetween(gameIn('review'), resultOf(CARO))).toEqual(dropped(CARO));
		expect(watermelonBetween(gameIn('review'), resultOf(DANI))).toEqual(dropped(DANI));
	});

	it('drops none in a round with no penalty', () => {
		expect(watermelonBetween(gameIn('review'), resultOf(null))).toBeNull();
	});

	it('drops none on one who isn’t at the table: one who left, or the audience’s seat', () => {
		expect(
			watermelonBetween(gameIn('review'), resultOf(CARO, { players: [ANA, BETO, DANI] })),
		).toBeNull();
		const audience = { players: [ANA, BETO, CARO, DANI, AUDIENCE_SEAT] };
		expect(watermelonBetween(gameIn('review'), resultOf(AUDIENCE_SEAT, audience))).toBeNull();
	});

	it('drops none in any other phase, on a first screen, or as the same result comes again', () => {
		for (const phase of TUTTI_FRUTTI_PHASES.filter((each) => each !== 'round_result'))
			expect(watermelonBetween(gameIn('review'), gameIn(phase)), phase).toBeNull();
		expect(watermelonBetween(null, resultOf(CARO))).toBeNull();
		expect(watermelonBetween(resultOf(CARO), resultOf(CARO, { ready: [ANA] }))).toBeNull();
		// The next round's comes after this one's.
		expect(watermelonBetween(resultOf(CARO), resultOf(ANA, {}, 3))).toEqual(dropped(ANA));
	});
});

describe('followWatermelon', () => {
	/** A strip that records the stunts it's asked for, with when they're over by. */
	function fakeStrip() {
		const asked: unknown[] = [];
		const strip: Pick<StripCues, 'stunt'> = {
			stunt: (stunt, until) => void asked.push([stunt, until]),
		};
		return { strip, asked };
	}

	it('drops it at once as the result comes where no moment holds the screen, over by its end', () => {
		const { strip, asked } = fakeStrip();
		const follow = followWatermelon(strip);
		follow(gameIn('review'), 50_000, false);
		follow(resultOf(CARO), 60_000, false);
		expect(asked).toEqual([[dropped(CARO), 60_000]]);
		// Once: not again as the same result comes back, nor as its view changes.
		follow(resultOf(CARO, { ready: [ANA] }), 60_000, false);
		expect(asked).toHaveLength(1);
	});

	it('waits for the round’s moment to give the screen back, then drops it', () => {
		const { strip, asked } = fakeStrip();
		const follow = followWatermelon(strip);
		follow(gameIn('review'), 50_000, false);
		follow(resultOf(CARO), 60_000, true);
		follow(resultOf(CARO, { ready: [ANA] }), 60_000, true);
		expect(asked).toEqual([]);
		follow(resultOf(CARO, { ready: [ANA] }), 60_000, false);
		expect(asked).toEqual([[dropped(CARO), 60_000]]);
		follow(resultOf(CARO, { ready: [ANA] }), 60_000, false);
		expect(asked).toHaveLength(1);
	});

	it('drops one still waiting as the result goes, with the moment', () => {
		const { strip, asked } = fakeStrip();
		const follow = followWatermelon(strip);
		follow(gameIn('review'), 50_000, false);
		follow(resultOf(CARO), 60_000, true);
		follow(gameIn('category_write', { round: 3 }), 90_000, false);
		follow(gameIn('game_over'), null, false);
		expect(asked).toEqual([]);
	});

	it('drops none on a screen that comes in on the result', () => {
		const { strip, asked } = fakeStrip();
		const follow = followWatermelon(strip);
		follow(resultOf(CARO), 60_000, false);
		follow(resultOf(CARO), 60_000, false);
		expect(asked).toEqual([]);
	});

	it('follows the round’s moment as the screen does: on its top scorer first, then the watermelon', async () => {
		const { strip, asked } = fakeStrip();
		const gives: (() => void)[] = [];
		const focused: string[] = [];
		let held = false;
		const moments = followMoments(
			roundMomentBetween,
			{
				moment: ({ focus }) => {
					focused.push(focus);
					return new Promise<void>((resolve) => gives.push(resolve));
				},
			},
			(moment) => momentWords(translatorOf(en), (id) => id, moment),
			(on) => (held = on),
		);
		const watermelon = followWatermelon(strip);
		const show = (game: TuttiFruttiGame, deadline: number) => {
			moments(game, deadline);
			watermelon(game, deadline, held);
		};
		show(gameIn('review'), 50_000);
		show(resultOf(CARO), 60_000);
		// The moment is on the round's top scorer, never on whoever gets the watermelon.
		expect(focused).toEqual([BETO]);
		expect(asked).toEqual([]);
		gives.shift()?.();
		await new Promise((resolve) => setTimeout(resolve, 0));
		watermelon(resultOf(CARO), 60_000, held);
		expect(asked).toEqual([[dropped(CARO), 60_000]]);
	});
});
