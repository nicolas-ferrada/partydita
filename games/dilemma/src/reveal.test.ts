import { AUDIENCE_SEAT, readDilemmaGame, type DilemmaPhaseViews } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, translatorOf, VIEWS, ZOE } from './fixtures';
import { revealOf, sayLine, SHOWN_FACES, votesOf } from './reveal';
import { en } from './texts/en';
import { es } from './texts/es';

const t = translatorOf(en);

/** The reveal's view, its result changed by `result`, read as the screen reads it. */
function viewOf(
	/** As the server sends it: the reader checks it. */
	result: object = {},
	view: object = {},
): DilemmaPhaseViews['reveal'] {
	const game = readDilemmaGame({
		phase: 'reveal',
		view: { ...VIEWS.reveal, ...view, result: { ...VIEWS.reveal.result, ...result } },
	});
	if (game?.phase !== 'reveal') throw new Error('not a reveal');
	return game.view;
}

describe('a dilemma’s reveal', () => {
	it('shows each option’s share and how many picked it as the view says, never as the counts would make them', () => {
		// Two against one would be 67 and 33: the server's shares stand.
		const { sides } = revealOf(viewOf({ counts: [2, 1], shares: [40, 60] }), BETO, false);
		expect(sides.map(({ share, count }) => ({ share, count }))).toEqual([
			{ share: 40, count: 2 },
			{ share: 60, count: 1 },
		]);
	});

	it('pops the side the view says more picked and washes out the other, whatever the counts say', () => {
		const { sides } = revealOf(viewOf({ counts: [2, 1], majority: 1 }), BETO, false);
		expect(sides.map(({ bigger, smaller }) => ({ bigger, smaller }))).toEqual([
			{ bigger: false, smaller: true },
			{ bigger: true, smaller: false },
		]);
	});

	it('pops and washes out neither on a tie, as the view says, whatever the counts say', () => {
		for (const counts of [
			[2, 1],
			[0, 0],
		] as const) {
			const { sides } = revealOf(viewOf({ counts, majority: null }), BETO, false);
			expect(
				sides.map(({ bigger, smaller }) => ({ bigger, smaller })),
				`${counts}`,
			).toEqual([
				{ bigger: false, smaller: false },
				{ bigger: false, smaller: false },
			]);
		}
	});

	it('shows who at the table picked each side, in the view’s order, and nobody who didn’t pick', () => {
		const { sides } = revealOf(viewOf(), BETO, false);
		expect(sides.map(({ faces, more }) => ({ faces, more }))).toEqual([
			{ faces: [ANA, CARO], more: 0 },
			{ faces: [BETO], more: 0 },
		]);
	});

	it('shows up to eight faces on a side, then how many more: nine against three shows “+1”', () => {
		const twelve = Array.from({ length: 12 }, (_, i) => `p-${i}`);
		const picks = Object.fromEntries(twelve.map((id, i) => [id, i < 9 ? 0 : 1]));
		const points = Object.fromEntries(twelve.map((id, i) => [id, i < 9 ? 8 : 2]));
		const view = viewOf(
			{ picks, points, counts: [9, 3], shares: [75, 25], majority: 0 },
			{ players: twelve, picked: twelve },
		);
		const { sides } = revealOf(view, 'p-0', false);
		expect(SHOWN_FACES).toBe(8);
		expect(sides[0].faces).toEqual(twelve.slice(0, 8));
		expect(sides[0].more).toBe(1);
		expect(sides[1].faces).toEqual(twelve.slice(9));
		expect(sides[1].more).toBe(0);
	});

	it('shows the audience’s seat among who picked a side, as the view’s players have it', () => {
		const view = viewOf(
			{ picks: { ...VIEWS.reveal.result.picks, [AUDIENCE_SEAT]: 1 } },
			{ players: [...VIEWS.reveal.players, AUDIENCE_SEAT] },
		);
		expect(revealOf(view, BETO, false).sides[1].faces).toEqual([BETO, AUDIENCE_SEAT]);
	});

	it('marks the player’s own pick, as the view’s result has it', () => {
		const mine = (you: string, watching = false): boolean[] =>
			revealOf(viewOf(), you, watching).sides.map((side) => side.mine);
		expect(mine(BETO)).toEqual([false, true]);
		expect(mine(ANA)).toEqual([true, false]);
		// Dani picked nothing.
		expect(mine(DANI)).toEqual([false, false]);
	});

	it('marks nothing and has no line for one who watches', () => {
		for (const [you, watching] of [
			[ZOE, true],
			// Seated in the result, but watching as the room or their own view says.
			[BETO, true],
		] as const) {
			const revealed = revealOf(viewOf(), you, watching);
			expect(
				revealed.sides.map((side) => side.mine),
				you,
			).toEqual([false, false]);
			expect(revealed.line, you).toBeNull();
		}
	});

	it('says the player didn’t pick where the view has no pick of theirs', () => {
		expect(revealOf(viewOf(), DANI, false).line).toEqual({ said: 'none' });
	});

	it('says the player was alone where the view gives them no points for their pick', () => {
		// Beto picked tacos alone.
		expect(revealOf(viewOf(), BETO, false).line).toEqual({ said: 'alone' });
		// The counts would say one more picked it: the points stand.
		const points = { ...VIEWS.reveal.result.points, [ANA]: 0 };
		expect(revealOf(viewOf({ points }), ANA, false).line).toEqual({ said: 'alone' });
	});

	it('says how many picked like the player, with their points, both as the view’s points say', () => {
		expect(revealOf(viewOf(), ANA, false).line).toEqual({ said: 'likeYou', points: 1 });
		// The counts would say one picked like Ana: the points stand.
		const points = { ...VIEWS.reveal.result.points, [ANA]: 3 };
		expect(revealOf(viewOf({ points }), ANA, false).line).toEqual({
			said: 'likeYou',
			points: 3,
		});
	});

	it('says it was unanimous, with the player’s points, where nobody picked the other side', () => {
		const result = {
			picks: { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: null },
			points: { [ANA]: 2, [BETO]: 2, [CARO]: 2, [DANI]: 0 },
			counts: [3, 0] as const,
			shares: [100, 0] as const,
			majority: 0 as const,
		};
		expect(revealOf(viewOf(result), BETO, false).line).toEqual({
			said: 'unanimous',
			points: 2,
		});
	});

	it('makes the line yellow only where the player scored, as the view’s points say', () => {
		const gained = (you: string, watching = false, points = {}): boolean =>
			revealOf(viewOf({ points: { ...VIEWS.reveal.result.points, ...points } }), you, watching)
				.gained;
		expect(gained(ANA)).toBe(true);
		expect(gained(BETO)).toBe(false);
		expect(gained(DANI)).toBe(false);
		expect(gained(ANA, true)).toBe(false);
		expect(gained(ANA, false, { [ANA]: 0 })).toBe(false);
		expect(gained(BETO, false, { [BETO]: 2 })).toBe(true);
	});

	it('says “Results” follows after the game’s last dilemma, and the next one before it', () => {
		expect(revealOf(viewOf(), BETO, false).last).toBe(false);
		expect(revealOf(viewOf({}, { index: 8 }), BETO, false).last).toBe(false);
		expect(revealOf(viewOf({}, { index: 9 }), BETO, false).last).toBe(true);
	});
});

describe('the reveal’s words', () => {
	it('says the player’s line as the production client does, in each language', () => {
		for (const [texts, words] of [
			[
				t,
				[
					'You didn’t pick',
					'Only you',
					'Unanimous! +2',
					'1 picked like you +1',
					'3 picked like you +3',
				],
			],
			[
				translatorOf(es),
				['No elegiste', 'Solo tú', '¡Unánime! +2', '1 eligió como tú +1', '3 eligieron como tú +3'],
			],
		] as const) {
			expect([
				sayLine(texts, { said: 'none' }),
				sayLine(texts, { said: 'alone' }),
				sayLine(texts, { said: 'unanimous', points: 2 }),
				sayLine(texts, { said: 'likeYou', points: 1 }),
				sayLine(texts, { said: 'likeYou', points: 3 }),
			]).toEqual(words);
		}
	});

	it('says how many picked a side, nobody and one apart', () => {
		expect([0, 1, 2, 9].map((count) => votesOf(t, count))).toEqual([
			'Nobody',
			'1 picked it',
			'2 picked it',
			'9 picked it',
		]);
		expect([0, 1, 2].map((count) => votesOf(translatorOf(es), count))).toEqual([
			'Nadie',
			'1 la eligió',
			'2 la eligieron',
		]);
	});
});

describe('in the audience', () => {
	// The seat picked pizza with Ana and Caro; Beto picked tacos.
	const seated = (result: object = {}) =>
		viewOf(
			{
				picks: { ...VIEWS.reveal.result.picks, [AUDIENCE_SEAT]: 0 },
				points: { ...VIEWS.reveal.result.points, [ANA]: 2, [CARO]: 2, [AUDIENCE_SEAT]: 2 },
				counts: [3, 1],
				shares: [75, 25],
				...result,
			},
			{ players: [ANA, BETO, CARO, DANI, AUDIENCE_SEAT] },
		);

	it('marks the member’s own vote, never the seat’s', () => {
		const mine = (voted: 0 | 1 | null) =>
			revealOf(seated(), AUDIENCE_SEAT, false, { voted }).sides.map((side) => side.mine);
		expect(mine(1)).toEqual([false, true]);
		expect(mine(0)).toEqual([true, false]);
		expect(mine(null)).toEqual([false, false]);
		// One who watches, before the seat sits, has nothing marked.
		expect(
			revealOf(seated(), AUDIENCE_SEAT, true, { voted: 1 }).sides.map((side) => side.mine),
		).toEqual([false, false]);
	});

	it('says how many picked like the member, the seat included, with no points, never yellow', () => {
		const pizza = revealOf(seated(), AUDIENCE_SEAT, false, { voted: 0 });
		expect(pizza.line).toEqual({ said: 'likeYouVote', count: 3 });
		expect(pizza.gained).toBe(false);
		const tacos = revealOf(seated(), AUDIENCE_SEAT, false, { voted: 1 });
		expect(tacos.line).toEqual({ said: 'likeYouVote', count: 1 });
		expect(tacos.gained).toBe(false);
	});

	it('says it was unanimous, alone or no pick, by the member’s own vote', () => {
		const all = seated({
			picks: { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: null, [AUDIENCE_SEAT]: 0 },
			counts: [4, 0],
			shares: [100, 0],
		});
		expect(revealOf(all, AUDIENCE_SEAT, false, { voted: 0 }).line).toEqual({
			said: 'unanimousVote',
		});
		expect(revealOf(all, AUDIENCE_SEAT, false, { voted: 1 }).line).toEqual({ said: 'alone' });
		expect(revealOf(all, AUDIENCE_SEAT, false, { voted: null }).line).toEqual({ said: 'none' });
		expect(revealOf(all, AUDIENCE_SEAT, false, { voted: 0 }).gained).toBe(false);
	});

	it('says the member’s line in the production client’s words, with no points, in each language', () => {
		for (const [texts, words] of [
			[t, en],
			[translatorOf(es), es],
		] as const) {
			expect([
				sayLine(texts, { said: 'unanimousVote' }),
				sayLine(texts, { said: 'likeYouVote', count: 1 }),
				sayLine(texts, { said: 'likeYouVote', count: 3 }),
			]).toEqual([
				words['reveal.unanimousVote'],
				words['reveal.likeYouVoteOne'],
				words['reveal.likeYouVote'].replace('{count}', '3'),
			]);
		}
	});
});
