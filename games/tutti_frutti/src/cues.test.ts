import type { StripCues } from '@partydita/game-kit';
import { AUDIENCE_SEAT, TUTTI_FRUTTI_PHASES, type TuttiFruttiPhase } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { aimsBetween, cueStrip, momentsBetween, tableCuesOf } from './cues';
import { ANA, BETO, CARO, DANI, snapshotOf, VIEWS } from './fixtures';
import { screenOf } from './screen';

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: TuttiFruttiPhase, change: object = {}) =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;

const group = (id: number, text: string, authors: readonly string[]) => ({
	id,
	text,
	authors,
	flag: null,
	objectors: [] as readonly string[],
	valid: null,
	points: null,
});

/** "Color" under review: Beto's, Dani's and Ana's shared one, and the audience's own. */
const GROUPS = [
	group(0, 'Magenta', [BETO]),
	group(1, 'Mint', [DANI, ANA]),
	group(2, 'Mauve', [AUDIENCE_SEAT]),
];

/**
 * The review on "Color", with the objectors of each group by its id, or on the category at
 * `reviewIndex` of `round`.
 */
const reviewing = (
	objectors: Readonly<Record<number, readonly string[]>> = {},
	{ reviewIndex = 1, round = 2 } = {},
) => {
	const view = VIEWS.review as { review: readonly object[] };
	const color = {
		...view.review[1],
		groups: GROUPS.map((group) => ({ ...group, objectors: objectors[group.id] ?? [] })),
	};
	return gameIn('review', { review: [view.review[0], color], reviewIndex, round });
};

/** The round's result, with the round's points changed to `points`. */
const resultWith = (points: Readonly<Record<string, number>>) => {
	const view = VIEWS.round_result as { result: object };
	return gameIn('round_result', { result: { ...view.result, points } });
};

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

describe('tableCuesOf', () => {
	it('stands out whoever called STOP! while the writing closes', () => {
		expect(tableCuesOf(gameIn('closing'), {})).toEqual({ pointing: {}, turn: BETO });
	});

	it('points each objector at the first author, in the room’s order, of the answer they aim at', () => {
		const review = reviewing({ 0: [CARO], 1: [BETO, CARO] });
		expect(tableCuesOf(review, { [CARO]: 0, [BETO]: 1 })).toEqual({
			pointing: { [CARO]: BETO, [BETO]: ANA },
			turn: null,
		});
		expect(tableCuesOf(review, { [CARO]: 1 })).toEqual({ pointing: { [CARO]: ANA }, turn: null });
	});

	it('points at nobody for an answer nobody at the table wrote, as the audience’s', () => {
		expect(tableCuesOf(reviewing({ 2: [CARO] }), { [CARO]: 2 })).toEqual({
			pointing: {},
			turn: null,
		});
	});

	it('lowers every arm, with nobody standing out, in every other phase', () => {
		for (const phase of TUTTI_FRUTTI_PHASES.filter(
			(phase) => !['closing', 'review'].includes(phase),
		))
			expect(tableCuesOf(gameIn(phase), { [CARO]: 0 }), phase).toEqual({
				pointing: {},
				turn: null,
			});
		expect(tableCuesOf(null, {})).toEqual({ pointing: {}, turn: null });
	});
});

describe('aimsBetween', () => {
	it('aims each objector at the first answer they object to, where the screen didn’t see them do it', () => {
		const review = reviewing({ 0: [CARO], 1: [CARO, BETO] });
		expect(aimsBetween(null, review, {})).toEqual({ [CARO]: 0, [BETO]: 1 });
		expect(aimsBetween(gameIn('closing'), review, { [CARO]: 1 })).toEqual({
			[CARO]: 0,
			[BETO]: 1,
		});
	});

	it('aims at the answer the screen last saw them object to, and keeps it while it stands', () => {
		const first = reviewing({ 0: [CARO] });
		const second = reviewing({ 0: [CARO], 1: [CARO] });
		const aims = aimsBetween(first, second, { [CARO]: 0 });
		expect(aims).toEqual({ [CARO]: 1 });
		// Someone else objecting moves nobody else's arm.
		expect(aimsBetween(second, reviewing({ 0: [CARO, DANI], 1: [CARO] }), aims)).toEqual({
			[CARO]: 1,
			[DANI]: 0,
		});
	});

	it('goes back to the first answer they still object to as they take one back, and to none', () => {
		const both = reviewing({ 0: [CARO], 1: [CARO] });
		expect(aimsBetween(both, reviewing({ 0: [CARO] }), { [CARO]: 1 })).toEqual({ [CARO]: 0 });
		expect(aimsBetween(both, reviewing(), { [CARO]: 1 })).toEqual({});
	});

	it('starts again on each category, and aims nobody outside the review', () => {
		const animal = reviewing({}, { reviewIndex: 0 });
		expect(aimsBetween(reviewing({ 1: [CARO] }), animal, { [CARO]: 1 })).toEqual({});
		expect(aimsBetween(reviewing({ 0: [CARO] }), gameIn('round_result'), { [CARO]: 0 })).toEqual(
			{},
		);
		expect(aimsBetween(reviewing(), null, {})).toEqual({});
	});

	it('never aims the audience’s seat, where no one sits', () => {
		expect(aimsBetween(null, reviewing({ 0: [AUDIENCE_SEAT] }), {})).toEqual({});
	});
});

describe('momentsBetween', () => {
	it('throws up the caller’s arms and surprises the rest of the table as STOP! comes, once', () => {
		const closing = gameIn('closing');
		expect(momentsBetween(gameIn('writing'), closing)).toEqual([
			{ ids: [BETO], reaction: 'joy' },
			{ ids: [ANA, CARO, DANI], reaction: 'surprise' },
		]);
		expect(momentsBetween(closing, gameIn('closing'))).toEqual([]);
	});

	it('makes whoever objects anew look suspicious, and not who takes an objection back', () => {
		const before = reviewing({ 0: [CARO] });
		expect(momentsBetween(before, reviewing({ 0: [CARO], 1: [DANI, CARO] }))).toEqual([
			{ ids: [CARO, DANI], reaction: 'suspicion' },
		]);
		expect(momentsBetween(before, reviewing())).toEqual([]);
		expect(momentsBetween(before, reviewing({ 0: [CARO] }))).toEqual([]);
	});

	it('brings no suspicion as a category opens, whatever it holds', () => {
		const objected = reviewing({ 0: [CARO] });
		expect(momentsBetween(reviewing({}, { reviewIndex: 0 }), objected)).toEqual([]);
		expect(momentsBetween(gameIn('closing'), objected)).toEqual([]);
		expect(momentsBetween(reviewing({}, { round: 1 }), objected)).toEqual([]);
	});

	it('is glad for those at the table who made the round’s best, a tie included', () => {
		expect(momentsBetween(reviewing(), gameIn('round_result'))).toEqual([
			{ ids: [BETO], reaction: 'joy' },
		]);
		expect(momentsBetween(reviewing(), resultWith({ [DANI]: 20, [ANA]: 20, [BETO]: 5 }))).toEqual([
			{ ids: [ANA, DANI], reaction: 'joy' },
		]);
		expect(momentsBetween(gameIn('round_result'), gameIn('round_result'))).toEqual([]);
	});

	it('is glad for nobody after a round nobody at the table won', () => {
		expect(momentsBetween(reviewing(), resultWith({ [ANA]: 0, [BETO]: 0 }))).toEqual([]);
		expect(momentsBetween(reviewing(), resultWith({ [AUDIENCE_SEAT]: 30, [BETO]: 25 }))).toEqual(
			[],
		);
	});

	it('is glad for the game’s winners, never the audience’s seat', () => {
		expect(momentsBetween(gameIn('round_result'), gameIn('game_over'))).toEqual([
			{ ids: [BETO], reaction: 'joy' },
		]);
		const shared = gameIn('game_over', { winners: [AUDIENCE_SEAT, CARO, BETO] });
		expect(momentsBetween(gameIn('round_result'), shared)).toEqual([
			{ ids: [BETO, CARO], reaction: 'joy' },
		]);
	});

	it('brings nothing on a first screen, which may come mid-phase, nor right after one it can’t read', () => {
		for (const phase of TUTTI_FRUTTI_PHASES)
			expect(momentsBetween(null, gameIn(phase)), phase).toEqual([]);
		expect(momentsBetween(gameIn('writing'), null)).toEqual([]);
	});
});

describe('cueStrip', () => {
	it('follows the game on the strip: what holds on every screen, and each moment once', () => {
		const { strip, asked } = fakeStrip();
		const cue = cueStrip(strip);
		cue(gameIn('writing'));
		cue(gameIn('closing'));
		cue(reviewing({ 0: [CARO] }));
		cue(reviewing({ 0: [CARO], 1: [CARO] }));
		cue(reviewing({ 0: [CARO, DANI], 1: [CARO] }));
		cue(gameIn('round_result'));
		expect(asked).toEqual([
			['point', {}],
			['turn', null],
			['point', {}],
			['turn', BETO],
			['react', [BETO], 'joy'],
			['react', [ANA, CARO, DANI], 'surprise'],
			['point', { [CARO]: BETO }],
			['turn', null],
			['point', { [CARO]: ANA }],
			['turn', null],
			['react', [CARO], 'suspicion'],
			['point', { [CARO]: ANA, [DANI]: BETO }],
			['turn', null],
			['react', [DANI], 'suspicion'],
			['point', {}],
			['turn', null],
			['react', [BETO], 'joy'],
		]);
	});
});
