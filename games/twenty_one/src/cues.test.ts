// What 21 asks of the strip: nothing while a hand is played nor before every hand turns; at a turn
// this screen saw, joy for those who scored at their table, and surprise and a pie in the face for
// those who went over; joy for the game's winners. Never the audience's seat, never anything of a
// player's own cards, and no end-of-round moment.
import type { GameSnapshot, StripCues } from '@partydita/game-kit';
import {
	AUDIENCE_SEAT,
	TWENTY_ONE_PHASES,
	twentyOneTurnAt,
	type TwentyOneGame,
	type TwentyOnePhase,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { cueStrip, reactionsBetween, stuntsBetween } from './cues';
import { ANA, BETO, CARO, DANI, snapshotOf, VIEWS } from './fixtures';
import type { Shown } from './news';
import { screenOf } from './screen';
import { followTurn } from './turn';

/** When the fixtures' hand turns face up, on the server's clock. */
const AT = twentyOneTurnAt(VIEWS.result);

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: TwentyOnePhase, change: object = {}): TwentyOneGame | null =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;

/** A screen of the game in `phase`, its view changed by `change`, its hand turned or not. */
const shownIn = (phase: TwentyOnePhase, change: object = {}, turned = false): Shown => ({
	game: gameIn(phase, change),
	turned,
});

/** The fixtures' hand settled, its outcomes as the server sends them. */
const outcomes = (result: Record<string, { outcome: string; points: number }>) => ({
	result: { outcomes: result },
});

/** A strip that records everything it's asked to show, as the plaza would draw it. */
function fakeStrip() {
	const asked: unknown[] = [];
	const strip: StripCues = {
		point: (pointing) => void asked.push(['point', pointing]),
		turn: (id) => void asked.push(['turn', id]),
		react: (ids, reaction) => void asked.push(['react', ids, reaction]),
		stunt: (stunt) => void asked.push(['stunt', stunt.stunt, stunt.ids]),
		moment: (moment) => {
			asked.push(['moment', moment]);
			return Promise.resolve();
		},
	};
	return { strip, asked };
}

describe('reactionsBetween', () => {
	it('brings nothing while a hand is played, as anyone hits or stands', () => {
		const hits = {
			hands: {
				...VIEWS.play.hands,
				[ANA]: { cards: ['KD'], hidden: 2, done: false },
				[CARO]: { cards: ['AH'], hidden: 1, done: true },
			},
		};
		expect(reactionsBetween(shownIn('play'), shownIn('play', hits))).toEqual([]);
		expect(reactionsBetween(shownIn('result', { hand: 2 }, true), shownIn('play'))).toEqual([]);
	});

	it('brings nothing as the hand settles, before every hand turns', () => {
		expect(reactionsBetween(shownIn('play'), shownIn('result'))).toEqual([]);
		expect(reactionsBetween(shownIn('result'), shownIn('result'))).toEqual([]);
	});

	it('is glad at the turn for those who scored at their table, and surprised for those who went over', () => {
		const turned = shownIn('result', {}, true);
		const expected = [
			{ ids: [BETO, CARO], reaction: 'joy' },
			{ ids: [DANI], reaction: 'surprise' },
		];
		expect(reactionsBetween(shownIn('result'), turned)).toEqual(expected);
		expect(reactionsBetween(shownIn('play'), turned)).toEqual(expected);
	});

	it('is glad for both of a tie, surprised for a whole table over, and quiet for a plain loss', () => {
		const tie = outcomes({
			[ANA]: { outcome: 'push', points: 1 },
			[BETO]: { outcome: 'push', points: 1 },
			[CARO]: { outcome: 'bust', points: 0 },
			[DANI]: { outcome: 'bust', points: 0 },
		});
		expect(reactionsBetween(shownIn('result', tie), shownIn('result', tie, true))).toEqual([
			{ ids: [ANA, BETO], reaction: 'joy' },
			{ ids: [CARO, DANI], reaction: 'surprise' },
		]);
		const losses = outcomes({
			[ANA]: { outcome: 'lose', points: 0 },
			[BETO]: { outcome: 'win', points: 2 },
			[CARO]: { outcome: 'lose', points: 0 },
			[DANI]: { outcome: 'win', points: 2 },
		});
		expect(reactionsBetween(shownIn('result', losses), shownIn('result', losses, true))).toEqual([
			{ ids: [BETO, DANI], reaction: 'joy' },
		]);
	});

	it('follows the view’s outcomes and points, never the cards', () => {
		// Ana's 19 against Beto's 20, but the view gives Ana the hand.
		const view = outcomes({
			[ANA]: { outcome: 'win', points: 1 },
			[BETO]: { outcome: 'lose', points: 0 },
			[CARO]: { outcome: 'lose', points: 0 },
			[DANI]: { outcome: 'lose', points: 0 },
		});
		expect(reactionsBetween(shownIn('result', view), shownIn('result', view, true))).toEqual([
			{ ids: [ANA], reaction: 'joy' },
		]);
	});

	it('leaves out the audience’s seat, where no one sits, and one who left as the hand settled', () => {
		const view = {
			players: [ANA, BETO, CARO, DANI, AUDIENCE_SEAT],
			hands: { ...VIEWS.result.hands, [AUDIENCE_SEAT]: { cards: ['KS', 'QS', '5D'], done: true } },
			...outcomes({
				...VIEWS.result.result.outcomes,
				[AUDIENCE_SEAT]: { outcome: 'bust', points: 0 },
				'p-gone': { outcome: 'win', points: 1 },
			}),
		};
		expect(reactionsBetween(shownIn('result', view), shownIn('result', view, true))).toEqual([
			{ ids: [BETO, CARO], reaction: 'joy' },
			{ ids: [DANI], reaction: 'surprise' },
		]);
		const audienceWins = {
			...view,
			...outcomes({
				[ANA]: { outcome: 'lose', points: 0 },
				[BETO]: { outcome: 'lose', points: 0 },
				[CARO]: { outcome: 'lose', points: 0 },
				[DANI]: { outcome: 'lose', points: 0 },
				[AUDIENCE_SEAT]: { outcome: 'win', points: 1 },
			}),
		};
		expect(
			reactionsBetween(shownIn('result', audienceWins), shownIn('result', audienceWins, true)),
		).toEqual([]);
	});

	it('is glad for the game’s winners, and for nobody when nobody at the table won', () => {
		expect(reactionsBetween(shownIn('result', {}, true), shownIn('game_over'))).toEqual([
			{ ids: [ANA], reaction: 'joy' },
		]);
		const cutShort = { result: null, endReason: 'not_enough_players', winners: [ANA, BETO] };
		expect(reactionsBetween(shownIn('play'), shownIn('game_over', cutShort))).toEqual([
			{ ids: [ANA, BETO], reaction: 'joy' },
		]);
		for (const winners of [[], [AUDIENCE_SEAT]])
			expect(
				reactionsBetween(shownIn('result', {}, true), shownIn('game_over', { winners })),
			).toEqual([]);
	});

	it('brings nothing on a first screen, nor as the same screen comes back, nor for one it can’t read', () => {
		for (const phase of TWENTY_ONE_PHASES) {
			for (const turned of [false, true]) {
				const now = shownIn(phase, {}, turned);
				expect(reactionsBetween(null, now), phase).toEqual([]);
				expect(reactionsBetween(now, now), phase).toEqual([]);
				expect(reactionsBetween({ game: null, turned: false }, now), phase).toEqual([]);
			}
		}
	});
});

describe('stuntsBetween', () => {
	it('throws a pie at the turn in the face of each at the table who went over, as the view says', () => {
		const turned = shownIn('result', {}, true);
		expect(stuntsBetween(shownIn('result'), turned)).toEqual([{ stunt: 'pie', ids: [DANI] }]);
		expect(stuntsBetween(shownIn('play'), turned)).toEqual([{ stunt: 'pie', ids: [DANI] }]);
		const busts = outcomes({
			[ANA]: { outcome: 'bust', points: 0 },
			[BETO]: { outcome: 'win', points: 1 },
			[CARO]: { outcome: 'bust', points: 0 },
			[DANI]: { outcome: 'bust', points: 0 },
		});
		expect(stuntsBetween(shownIn('result', busts), shownIn('result', busts, true))).toEqual([
			{ stunt: 'pie', ids: [ANA, CARO, DANI] },
		]);
	});

	it('throws none where nobody went over: a win, a tie or a plain loss', () => {
		const none = outcomes({
			[ANA]: { outcome: 'lose', points: 0 },
			[BETO]: { outcome: 'win', points: 1 },
			[CARO]: { outcome: 'push', points: 1 },
			[DANI]: { outcome: 'push', points: 1 },
		});
		expect(stuntsBetween(shownIn('result', none), shownIn('result', none, true))).toEqual([]);
	});

	it('throws none before the turn, as a hand is played or settles, nor at the game’s end', () => {
		expect(stuntsBetween(shownIn('play'), shownIn('play'))).toEqual([]);
		expect(stuntsBetween(shownIn('play'), shownIn('result'))).toEqual([]);
		expect(stuntsBetween(shownIn('result'), shownIn('result'))).toEqual([]);
		expect(stuntsBetween(shownIn('result', {}, true), shownIn('game_over'))).toEqual([]);
		expect(stuntsBetween(shownIn('play'), shownIn('game_over'))).toEqual([]);
	});

	it('leaves out the audience’s seat, where no one sits, and one who left as the hand settled', () => {
		const view = {
			players: [ANA, BETO, CARO, DANI, AUDIENCE_SEAT],
			hands: { ...VIEWS.result.hands, [AUDIENCE_SEAT]: { cards: ['KS', 'QS', '5D'], done: true } },
			...outcomes({
				...VIEWS.result.result.outcomes,
				[AUDIENCE_SEAT]: { outcome: 'bust', points: 0 },
				'p-gone': { outcome: 'bust', points: 0 },
			}),
		};
		expect(stuntsBetween(shownIn('result', view), shownIn('result', view, true))).toEqual([
			{ stunt: 'pie', ids: [DANI] },
		]);
	});

	it('throws none on a first screen, nor as the same screen comes back, nor for one it can’t read', () => {
		for (const phase of TWENTY_ONE_PHASES) {
			for (const turned of [false, true]) {
				const now = shownIn(phase, {}, turned);
				expect(stuntsBetween(null, now), phase).toEqual([]);
				expect(stuntsBetween(now, now), phase).toEqual([]);
				expect(stuntsBetween({ game: null, turned: false }, now), phase).toEqual([]);
			}
		}
	});
});

describe('cueStrip', () => {
	/**
	 * Follows a scripted game on the strip, as `Game.svelte` does: each snapshot at its time on the
	 * server's clock, its hand turned as `followTurn` holds it.
	 */
	const cueing = (steps: readonly (readonly [GameSnapshot, number | null])[]) => {
		const { strip, asked } = fakeStrip();
		const cue = cueStrip(strip);
		const turn = followTurn();
		for (const [snapshot, now] of steps) {
			const { game } = screenOf(snapshot);
			cue({ game, turned: turn.of(game, now) });
		}
		return asked;
	};

	it('reacts once at each turn this screen saw and at the end, and never stands anyone out, points or plays a moment', () => {
		const next = { ...VIEWS.result, hand: 4, revealAt: AT + 10_000 };
		expect(
			cueing([
				[snapshotOf('play'), 15_000],
				// Beto's own 21 on the deal, on his screen alone: nothing of it reaches the strip.
				[snapshotOf('play', { own: { hand: 3, cards: ['AS', 'KH'], done: true } }), 15_100],
				[snapshotOf('result'), VIEWS.result.revealAt + 100],
				[snapshotOf('result'), AT - 1],
				[snapshotOf('result'), AT],
				// The room opening again on the same result, and a new estimate moving the clock back.
				[snapshotOf('result', { live: false }), AT + 200],
				[snapshotOf('result'), AT - 300],
				[snapshotOf('play', { view: { ...VIEWS.play, hand: 4 } }), AT + 5_000],
				[snapshotOf('result', { view: next }), next.revealAt + 100],
				[snapshotOf('result', { view: next }), twentyOneTurnAt(next)],
				[snapshotOf('game_over'), twentyOneTurnAt(next) + 5_000],
				[snapshotOf('game_over'), twentyOneTurnAt(next) + 6_000],
			]),
		).toEqual([
			['react', [BETO, CARO], 'joy'],
			['react', [DANI], 'surprise'],
			['stunt', 'pie', [DANI]],
			['react', [BETO, CARO], 'joy'],
			['react', [DANI], 'surprise'],
			['stunt', 'pie', [DANI]],
			['react', [ANA], 'joy'],
		]);
	});

	it('throws no pie for a bust that is still its owner’s, on their own screen, until every hand turns', () => {
		// Dani's own bust, which only Dani's screen knows, as the hand is played and settles.
		const bust = { own: { hand: 3, cards: ['KD', 'QD', '5C'], done: true } };
		expect(
			cueing([
				[snapshotOf('play', bust), 15_000],
				[snapshotOf('result', bust), VIEWS.result.revealAt + 100],
				[snapshotOf('result', bust), AT - 1],
			]),
		).toEqual([]);
		expect(
			cueing([
				[snapshotOf('play', bust), 15_000],
				[snapshotOf('result', bust), AT - 1],
				[snapshotOf('result', bust), AT],
			]),
		).toContainEqual(['stunt', 'pie', [DANI]]);
	});

	it('reacts at a turn on a screen that came in before the moment, never on one that came after it', () => {
		expect(
			cueing([
				[snapshotOf('result'), VIEWS.result.revealAt + 100],
				[snapshotOf('result'), AT],
			]),
		).toEqual([
			['react', [BETO, CARO], 'joy'],
			['react', [DANI], 'surprise'],
			['stunt', 'pie', [DANI]],
		]);
		expect(
			cueing([
				[snapshotOf('result'), AT + 100],
				[snapshotOf('result'), AT + 300],
			]),
		).toEqual([]);
	});
});
