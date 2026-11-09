import type { StripCues } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { bestAtTable, cueStrip, reactionsBetween } from './cues';
import { ANA, BETO, CARO, DANI, snapshotOf, VIEWS } from './fixtures';
import { screenOf } from './screen';

type Phase = keyof typeof VIEWS;

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: Phase, change: object = {}) =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;

/** The reveal, its result as the server sends it changed by `change`, and its view by `view`. */
const revealed = (change: object, view: object = {}) =>
	gameIn('reveal', { ...view, result: { ...VIEWS.reveal.result, ...change } });

/** The next dilemma, as it opens. */
const NEXT = { index: 4, picked: [], result: null };

const EVERYONE = [ANA, BETO, CARO, DANI];

/** Everyone picked, Ana, Caro and Dani pizza, and Beto tacos alone. */
const THREE_TO_ONE = {
	picks: { [ANA]: 0, [BETO]: 1, [CARO]: 0, [DANI]: 0 },
	points: { [ANA]: 2, [BETO]: 0, [CARO]: 2, [DANI]: 2 },
	counts: [3, 1],
	shares: [75, 25],
	majority: 0,
};

/** Two against two. */
const TIE = {
	picks: { [ANA]: 0, [BETO]: 1, [CARO]: 0, [DANI]: 1 },
	points: { [ANA]: 1, [BETO]: 1, [CARO]: 1, [DANI]: 1 },
	counts: [2, 2],
	shares: [50, 50],
	majority: null,
};

/** A strip that records everything it's asked to show, as the plaza would draw it. */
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

describe('bestAtTable', () => {
	it('names those at the table who scored the most with the dilemma, a tie included', () => {
		const reveal = (change: object) => {
			const game = revealed(change);
			if (game?.phase !== 'reveal') throw new Error('not a reveal');
			return game.view;
		};
		const { players, result } = reveal({});
		expect(bestAtTable(players, result)).toEqual([ANA, CARO]);
		const tie = reveal(TIE);
		expect(bestAtTable(tie.players, tie.result)).toEqual(EVERYONE);
	});

	it('names nobody when nobody scored', () => {
		const result = {
			...VIEWS.reveal.result,
			points: { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 },
		};
		expect(bestAtTable(EVERYONE, result)).toEqual([]);
		expect(bestAtTable(EVERYONE, { ...result, points: {} })).toEqual([]);
	});

	it('leaves the audience’s seat out, which no one sits in', () => {
		const result = {
			...VIEWS.reveal.result,
			points: { ...VIEWS.reveal.result.points, [AUDIENCE_SEAT]: 1 },
		};
		expect(bestAtTable([...EVERYONE, AUDIENCE_SEAT], result)).toEqual([ANA, CARO]);
	});
});

describe('reactionsBetween', () => {
	it('brings nothing during the pick, nor as a dilemma opens', () => {
		expect(
			reactionsBetween(gameIn('choose'), gameIn('choose', { picked: [ANA, CARO, BETO] })),
		).toEqual([]);
		expect(reactionsBetween(gameIn('reveal'), gameIn('choose', NEXT))).toEqual([]);
	});

	it('is glad at the reveal for those who scored the most with it, and surprised for one alone against two or more', () => {
		expect(reactionsBetween(gameIn('choose'), gameIn('reveal'))).toEqual([
			{ ids: [ANA, CARO], reaction: 'joy' },
			{ ids: [BETO], reaction: 'surprise' },
		]);
		expect(reactionsBetween(gameIn('choose'), revealed(THREE_TO_ONE))).toEqual([
			{ ids: [ANA, CARO, DANI], reaction: 'joy' },
			{ ids: [BETO], reaction: 'surprise' },
		]);
	});

	it('is glad for both sides of a tie where each scored, and surprised for nobody', () => {
		expect(reactionsBetween(gameIn('choose'), revealed(TIE))).toEqual([
			{ ids: EVERYONE, reaction: 'joy' },
		]);
	});

	it('brings nothing where nobody scored and nobody was alone against two or more', () => {
		const one = {
			picks: { [ANA]: 0, [BETO]: 1, [CARO]: null, [DANI]: null },
			points: { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 },
			counts: [1, 1],
			shares: [50, 50],
			majority: null,
		};
		expect(reactionsBetween(gameIn('choose'), revealed(one))).toEqual([]);
		const nobody = {
			picks: { [ANA]: null, [BETO]: null, [CARO]: null, [DANI]: null },
			points: { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 },
			counts: [0, 0],
			shares: [0, 0],
			majority: null,
		};
		expect(reactionsBetween(gameIn('choose'), revealed(nobody))).toEqual([]);
	});

	it('leaves the audience’s seat out, which no one sits in, though the view counts its pick', () => {
		const players = [...EVERYONE, AUDIENCE_SEAT];
		// The audience's seat picked pizza with Ana: Beto is alone against two.
		const withAudience = {
			picks: { [ANA]: 0, [BETO]: 1, [CARO]: null, [DANI]: null, [AUDIENCE_SEAT]: 0 },
			points: { [ANA]: 1, [BETO]: 0, [CARO]: 0, [DANI]: 0, [AUDIENCE_SEAT]: 1 },
			counts: [2, 1],
			shares: [67, 33],
			majority: 0,
		};
		expect(
			reactionsBetween(gameIn('choose', { players }), revealed(withAudience, { players })),
		).toEqual([
			{ ids: [ANA], reaction: 'joy' },
			{ ids: [BETO], reaction: 'surprise' },
		]);
		// The audience's seat alone against everyone.
		const alone = {
			picks: { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0, [AUDIENCE_SEAT]: 1 },
			points: { [ANA]: 3, [BETO]: 3, [CARO]: 3, [DANI]: 3, [AUDIENCE_SEAT]: 0 },
			counts: [4, 1],
			shares: [80, 20],
			majority: 0,
		};
		expect(reactionsBetween(gameIn('choose', { players }), revealed(alone, { players }))).toEqual([
			{ ids: EVERYONE, reaction: 'joy' },
		]);
	});

	it("is glad for the game's winners, and for nobody when nobody won", () => {
		expect(reactionsBetween(gameIn('reveal'), gameIn('game_over'))).toEqual([
			{ ids: [ANA], reaction: 'joy' },
		]);
		expect(
			reactionsBetween(gameIn('choose'), gameIn('game_over', { winners: [ANA, BETO] })),
		).toEqual([{ ids: [ANA, BETO], reaction: 'joy' }]);
		expect(reactionsBetween(gameIn('reveal'), gameIn('game_over', { winners: [] }))).toEqual([]);
		expect(
			reactionsBetween(gameIn('reveal'), gameIn('game_over', { winners: [AUDIENCE_SEAT] })),
		).toEqual([]);
	});

	it('brings nothing after nothing, nor as the same screen comes back', () => {
		for (const phase of Object.keys(VIEWS) as Phase[]) {
			expect(reactionsBetween(null, gameIn(phase)), phase).toEqual([]);
			expect(reactionsBetween(gameIn(phase), gameIn(phase)), phase).toEqual([]);
			expect(reactionsBetween(gameIn(phase), null), phase).toEqual([]);
		}
	});
});

describe('cueStrip', () => {
	it('reacts once at each reveal and at the end, and never stands anyone out, points or plays a moment', () => {
		const { strip, asked } = fakeStrip();
		const see = cueStrip(strip);
		see(gameIn('choose'));
		see(gameIn('choose', { picked: [ANA, CARO, BETO] }));
		see(gameIn('reveal'));
		// The room opening again on the same reveal brings no reaction, nor does a screen this app
		// can't read, nor the one after it.
		see(gameIn('reveal'));
		see(null);
		see(gameIn('reveal'));
		see(gameIn('choose', NEXT));
		see(revealed(TIE, { index: 4 }));
		see(gameIn('game_over'));
		see(gameIn('game_over'));
		expect(asked).toEqual([
			['react', [ANA, CARO], 'joy'],
			['react', [BETO], 'surprise'],
			['react', EVERYONE, 'joy'],
			['react', [ANA], 'joy'],
		]);
	});

	it('reacts to nothing on a first screen that comes in on a reveal', () => {
		const { strip, asked } = fakeStrip();
		const see = cueStrip(strip);
		see(gameIn('reveal'));
		see(gameIn('reveal'));
		expect(asked).toEqual([]);
	});
});
