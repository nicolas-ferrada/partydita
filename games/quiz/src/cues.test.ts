import type { StripCues } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { cueStrip, reactionsBetween, stuntsBetween } from './cues';
import {
	ANA,
	AUDIENCE_VIEWS,
	audienceSnapshotOf,
	BETO,
	CARO,
	DANI,
	snapshotOf,
	VIEWS,
	ZOE,
} from './fixtures';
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

/** The table, all four at it. */
const TABLE = [ANA, BETO, CARO, DANI];

/** A bolt on each of `ids`, as the reveal asks for it. */
const struck = (...ids: string[]) => [{ stunt: 'scorched', ids }];

/** A strip that records everything it's asked, as the plaza would draw it. */
function fakeStrip() {
	const asked: unknown[] = [];
	const strip: StripCues = {
		point: (pointing) => void asked.push(['point', pointing]),
		turn: (id) => void asked.push(['turn', id]),
		react: (ids, reaction) => void asked.push(['react', ids, reaction]),
		stunt: (stunt) => void asked.push(['stunt', stunt]),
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

describe('stuntsBetween', () => {
	it('strikes those at the table who got the question wrong, no answer included, as it is revealed', () => {
		// Ana got it right, Beto picked Sydney, and Caro and Dani gave no answer.
		expect(stuntsBetween(gameIn('question'), gameIn('reveal'))).toEqual(struck(BETO, CARO, DANI));
		expect(
			stuntsBetween(gameIn('question'), revealOf({ [ANA]: 1, [BETO]: 1, [CARO]: 3, [DANI]: 1 })),
		).toEqual(struck(CARO));
		expect(
			stuntsBetween(gameIn('question'), revealOf({ [ANA]: 1, [BETO]: null, [CARO]: 1, [DANI]: 1 })),
		).toEqual(struck(BETO));
	});

	it('strikes the whole table at once where nobody at it got the question right', () => {
		expect(
			stuntsBetween(gameIn('question'), revealOf({ [ANA]: 0, [BETO]: 2, [CARO]: 3, [DANI]: 0 })),
		).toEqual(struck(...TABLE));
		expect(
			stuntsBetween(
				gameIn('question'),
				revealOf({ [ANA]: null, [BETO]: null, [CARO]: null, [DANI]: null }),
			),
		).toEqual(struck(...TABLE));
	});

	it('strikes nobody where everyone at the table got the question right', () => {
		expect(
			stuntsBetween(gameIn('question'), revealOf({ [ANA]: 1, [BETO]: 1, [CARO]: 1, [DANI]: 1 })),
		).toEqual([]);
	});

	it('strikes everyone at the table its joy leaves out, and nobody it is glad for', () => {
		const answers = [0, 1, 2, 3, null] as const;
		for (const a of answers)
			for (const b of answers)
				for (const c of answers) {
					const said = `${a} ${b} ${c}`;
					const reveal = revealOf({ [ANA]: a, [BETO]: b, [CARO]: c, [DANI]: 1 });
					const glad = reactionsBetween(gameIn('question'), reveal).flatMap(({ ids }) => ids);
					const hit = stuntsBetween(gameIn('question'), reveal).flatMap(({ ids }) => ids);
					expect([...glad, ...hit].sort(), said).toEqual([...TABLE].sort());
					expect(
						glad.filter((id) => hit.includes(id)),
						said,
					).toEqual([]);
				}
	});

	it('strikes one at the table the reveal names no answer for, as the screen reads it', () => {
		expect(stuntsBetween(gameIn('question'), revealOf({ [ANA]: 1, [BETO]: 1, [CARO]: 1 }))).toEqual(
			struck(DANI),
		);
	});

	it('strikes nobody during a question, whatever its view holds', () => {
		const before = [null, gameIn('reveal'), gameIn('question'), ...QUESTIONS];
		for (const was of before)
			for (const now of QUESTIONS) expect(stuntsBetween(was, now)).toEqual([]);
	});

	it('strikes nobody at the game’s end, whoever won', () => {
		expect(stuntsBetween(gameIn('reveal'), gameIn('game_over'))).toEqual([]);
		expect(stuntsBetween(gameIn('reveal'), gameIn('game_over', { winners: [] }))).toEqual([]);
		// The game cut short mid-question.
		const early = { result: null, winners: [BETO], endReason: 'not_enough_players' };
		expect(stuntsBetween(gameIn('question'), gameIn('game_over', early))).toEqual([]);
	});

	it('leaves out the audience’s seat, which no one sits in, and whoever left the table', () => {
		const players = [ANA, BETO, CARO, AUDIENCE_SEAT];
		const choices = { [ANA]: 1, [BETO]: 0, [CARO]: null, [AUDIENCE_SEAT]: 0, [DANI]: 0 };
		expect(stuntsBetween(gameIn('question'), revealOf(choices, { players }))).toEqual(
			struck(BETO, CARO),
		);
		// Only the audience's seat got it right: nobody at the table did.
		const alone = { [ANA]: 0, [BETO]: 2, [CARO]: null, [AUDIENCE_SEAT]: 1 };
		expect(stuntsBetween(gameIn('question'), revealOf(alone, { players }))).toEqual(
			struck(ANA, BETO, CARO),
		);
	});

	it('asks the same on every screen: a player’s, one in the audience, and a round of a match', () => {
		// The audience's seat got it right with Ana, and is struck on no screen.
		const asPlayer = (phase: 'question' | 'reveal') =>
			screenOf(snapshotOf(phase, { view: AUDIENCE_VIEWS[phase] })).game;
		expect(stuntsBetween(asPlayer('question'), asPlayer('reveal'))).toEqual(
			struck(BETO, CARO, DANI),
		);
		const inAudience = (phase: 'question' | 'reveal') => screenOf(audienceSnapshotOf(phase)).game;
		expect(stuntsBetween(inAudience('question'), inAudience('reveal'))).toEqual(
			struck(BETO, CARO, DANI),
		);
		const asRound = (phase: 'question' | 'reveal') =>
			screenOf({ ...snapshotOf(phase), asRound: true, started: false }).game;
		expect(stuntsBetween(asRound('question'), asRound('reveal'))).toEqual(struck(BETO, CARO, DANI));
	});

	it('strikes nobody after nothing, nor as the same screen comes back', () => {
		for (const phase of Object.keys(VIEWS) as Phase[]) {
			expect(stuntsBetween(null, gameIn(phase)), phase).toEqual([]);
			expect(stuntsBetween(gameIn(phase), gameIn(phase)), phase).toEqual([]);
			expect(stuntsBetween(gameIn(phase), null), phase).toEqual([]);
		}
	});

	it('strikes at a reveal that came while the room was opening again, once', () => {
		expect(stuntsBetween(gameIn('reveal'), gameIn('reveal', { index: 5 }))).toEqual(
			struck(BETO, CARO, DANI),
		);
	});
});

describe('cueStrip', () => {
	it('reacts and strikes at each reveal, reacts at the game’s end, once each, and asks nothing else', () => {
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
			['stunt', { stunt: 'scorched', ids: [BETO, CARO, DANI] }],
			['react', [BETO, CARO], 'joy'],
			['stunt', { stunt: 'scorched', ids: [ANA, DANI] }],
			['react', [ANA], 'joy'],
		]);
	});

	it('strikes the whole table at a reveal nobody got right, with no joy', () => {
		const { strip, asked } = fakeStrip();
		const see = cueStrip(strip);
		see(gameIn('question'));
		see(revealOf({ [ANA]: 0, [BETO]: 2, [CARO]: null, [DANI]: 3 }));
		expect(asked).toEqual([['stunt', { stunt: 'scorched', ids: TABLE }]]);
	});

	it('still reacts on a strip that plays no stunts', () => {
		const asked: unknown[] = [];
		const see = cueStrip({ react: (ids, reaction) => void asked.push([ids, reaction]) });
		see(gameIn('question'));
		see(gameIn('reveal'));
		expect(asked).toEqual([[[ANA], 'joy']]);
	});
});
