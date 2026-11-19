import type { StripCues } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { aloneAtTable, bestAtTable, cueStrip, reactionsBetween, stuntsBetween } from './cues';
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
		stunt: (stunt) => void asked.push(['stunt', stunt]),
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

	it('is glad at the reveal for those who scored the most with it, and leaves one alone to the crickets', () => {
		expect(reactionsBetween(gameIn('choose'), gameIn('reveal'))).toEqual([
			{ ids: [ANA, CARO], reaction: 'joy' },
		]);
		expect(reactionsBetween(gameIn('choose'), revealed(THREE_TO_ONE))).toEqual([
			{ ids: [ANA, CARO, DANI], reaction: 'joy' },
		]);
	});

	it('is glad for both sides of a tie where each scored', () => {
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
		).toEqual([{ ids: [ANA], reaction: 'joy' }]);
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

describe('stuntsBetween', () => {
	/** A reveal of `players` at the table, who picked as `picks` says, as the view counts them. */
	const picked = (players: readonly string[], picks: Record<string, 0 | 1 | null>) => {
		const counts: [number, number] = [0, 0];
		for (const side of Object.values(picks)) if (side !== null) counts[side] += 1;
		const points = Object.fromEntries(
			Object.entries(picks).map(([id, side]) => [id, side === null ? 0 : counts[side] - 1]),
		);
		const total = counts[0] + counts[1];
		const result = {
			picks,
			points,
			counts,
			shares: total === 0 ? [0, 0] : [(100 * counts[0]) / total, (100 * counts[1]) / total],
			majority: counts[0] === counts[1] ? null : counts[0] > counts[1] ? 0 : 1,
		};
		return {
			before: gameIn('choose', { players }),
			now: revealed(result, { players, picked: players.filter((id) => picks[id] !== null) }),
		};
	};
	const stuntsOf = ({ before, now }: ReturnType<typeof picked>) => stuntsBetween(before, now);

	it('plays the crickets at the reveal for one alone on their side against two or more', () => {
		const three = picked([ANA, BETO, CARO], { [ANA]: 0, [BETO]: 1, [CARO]: 0 });
		expect(stuntsOf(three)).toEqual([{ stunt: 'crickets', ids: [BETO] }]);
		expect(stuntsBetween(gameIn('choose'), revealed(THREE_TO_ONE))).toEqual([
			{ stunt: 'crickets', ids: [BETO] },
		]);
	});

	it('plays none for two at the table, one against one', () => {
		expect(stuntsOf(picked([ANA, BETO], { [ANA]: 0, [BETO]: 1 }))).toEqual([]);
	});

	it('plays none where every side has two or more, or a side has nobody', () => {
		const split = { [ANA]: 0, [BETO]: 1, [CARO]: 0, [DANI]: 1 } as const;
		expect(stuntsOf(picked(EVERYONE, split))).toEqual([]);
		expect(stuntsOf(picked(EVERYONE, { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 }))).toEqual([]);
	});

	it('counts one who didn’t pick for no side, and never plays it on them', () => {
		// Ana and Caro on pizza, Beto alone on tacos, Dani nothing: Beto is alone, Dani isn't.
		expect(stuntsBetween(gameIn('choose'), gameIn('reveal'))).toEqual([
			{ stunt: 'crickets', ids: [BETO] },
		]);
		// One against one, the third not picking: nobody is alone against two.
		expect(stuntsOf(picked([ANA, BETO, CARO], { [ANA]: 0, [BETO]: 1, [CARO]: null }))).toEqual([]);
	});

	it('counts the audience’s seat’s pick as any, and never plays it on the seat, which no one sits in', () => {
		const players = [ANA, BETO, CARO, AUDIENCE_SEAT];
		// The seat picked pizza with Ana: Beto is alone against two.
		expect(
			stuntsOf(picked(players, { [ANA]: 0, [BETO]: 1, [CARO]: null, [AUDIENCE_SEAT]: 0 })),
		).toEqual([{ stunt: 'crickets', ids: [BETO] }]);
		// The seat picked tacos with Beto: nobody is alone.
		expect(
			stuntsOf(picked(players, { [ANA]: 0, [BETO]: 1, [CARO]: 0, [AUDIENCE_SEAT]: 1 })),
		).toEqual([]);
		// The seat alone against everyone at the table: no one there to play it on.
		expect(
			stuntsOf(picked(players, { [ANA]: 0, [BETO]: 0, [CARO]: 0, [AUDIENCE_SEAT]: 1 })),
		).toEqual([]);
		expect(
			aloneAtTable(players, {
				picks: { [ANA]: 0, [BETO]: 0, [AUDIENCE_SEAT]: 1 },
				points: { [ANA]: 1, [BETO]: 1, [AUDIENCE_SEAT]: 0 },
				counts: [2, 1],
				shares: [67, 33],
				majority: 0,
			}),
		).toEqual([]);
	});

	it('plays nothing before the reveal, after it, at the end, nor on a screen that comes in on it', () => {
		expect(
			stuntsBetween(gameIn('choose'), gameIn('choose', { picked: [ANA, CARO, BETO] })),
		).toEqual([]);
		expect(stuntsBetween(gameIn('reveal'), gameIn('choose', NEXT))).toEqual([]);
		expect(stuntsBetween(gameIn('reveal'), gameIn('game_over'))).toEqual([]);
		expect(stuntsBetween(null, gameIn('reveal'))).toEqual([]);
		expect(stuntsBetween(gameIn('reveal'), gameIn('reveal'))).toEqual([]);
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
			['stunt', { stunt: 'crickets', ids: [BETO] }],
			['react', EVERYONE, 'joy'],
			['react', [ANA], 'joy'],
		]);
	});

	it('reacts to nothing, and plays nothing, on a first screen that comes in on a reveal', () => {
		const { strip, asked } = fakeStrip();
		const see = cueStrip(strip);
		see(gameIn('reveal'));
		see(gameIn('reveal'));
		expect(asked).toEqual([]);
	});
});
