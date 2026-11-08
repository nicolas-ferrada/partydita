import type { StripCues } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type ImpostorPhase } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { cueStrip, momentsBetween, tableCuesOf } from './cues';
import { ANA, BETO, CARO, DANI, snapshotOf, VIEWS } from './fixtures';
import { screenOf } from './screen';

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: ImpostorPhase, change: object = {}) =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;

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
	it('stands out whoever gives the clue, pointing at nobody', () => {
		expect(tableCuesOf(gameIn('clues'))).toEqual({ pointing: {}, turn: BETO });
	});

	it('points each one at who they suspect in the discussion', () => {
		expect(tableCuesOf(gameIn('discussion'))).toEqual({
			pointing: { [ANA]: DANI, [CARO]: DANI },
			turn: null,
		});
	});

	it('points each one at who they voted for once the votes are revealed, the audience left out', () => {
		const view = VIEWS.vote_result as { reveal: object };
		const reveal = { ...view.reveal, votes: { [ANA]: DANI, [DANI]: ANA, [AUDIENCE_SEAT]: CARO } };
		expect(tableCuesOf(gameIn('vote_result', { reveal }))).toEqual({
			pointing: { [ANA]: DANI, [DANI]: ANA },
			turn: null,
		});
	});

	it('lowers every arm, with nobody standing out, in every other phase', () => {
		for (const phase of [
			'role_reveal',
			'vote',
			'impostor_guess',
			'round_result',
			'game_over',
		] as const)
			expect(tableCuesOf(gameIn(phase)), phase).toEqual({ pointing: {}, turn: null });
		expect(tableCuesOf(null)).toEqual({ pointing: {}, turn: null });
	});
});

describe('momentsBetween', () => {
	it('surprises everyone at the table as the vote is revealed, once', () => {
		const revealed = gameIn('vote_result');
		expect(momentsBetween(gameIn('vote'), revealed)).toEqual([
			{ ids: [ANA, BETO, CARO, DANI], reaction: 'surprise' },
		]);
		expect(momentsBetween(revealed, gameIn('vote_result'))).toEqual([]);
	});

	it('makes whoever marks someone new look suspicious, and not who takes a mark back', () => {
		const before = gameIn('discussion', { suspicions: { [ANA]: DANI, [CARO]: DANI } });
		const now = gameIn('discussion', { suspicions: { [ANA]: BETO, [DANI]: CARO } });
		expect(momentsBetween(before, now)).toEqual([{ ids: [ANA, DANI], reaction: 'suspicion' }]);
		expect(momentsBetween(now, now)).toEqual([]);
	});

	it("is glad for those who scored the round, and for the game's winners", () => {
		expect(momentsBetween(gameIn('impostor_guess'), gameIn('round_result'))).toEqual([
			{ ids: [ANA, BETO, CARO], reaction: 'joy' },
		]);
		expect(momentsBetween(gameIn('round_result'), gameIn('game_over'))).toEqual([
			{ ids: [ANA, CARO], reaction: 'joy' },
		]);
		const nobody = gameIn('round_result', {
			result: { word: 'apple', impostorId: DANI, outcome: 'aborted', points: {} },
		});
		expect(momentsBetween(gameIn('vote_result'), nobody)).toEqual([]);
	});

	it('brings nothing after nothing: a first screen may come mid-phase', () => {
		expect(momentsBetween(null, gameIn('vote_result'))).toEqual([]);
		expect(momentsBetween(gameIn('vote_result'), null)).toEqual([]);
	});
});

describe('cueStrip', () => {
	it('shows on the strip what holds as the game goes, and each moment once', () => {
		const { strip, asked } = fakeStrip();
		const see = cueStrip(strip);
		see(gameIn('clues'));
		see(gameIn('discussion'));
		see(gameIn('discussion', { suspicions: { [ANA]: DANI, [CARO]: DANI, [BETO]: CARO } }));
		see(gameIn('vote'));
		see(gameIn('vote_result'));
		// The room opening again with the same phase brings no moment.
		see(gameIn('vote_result'));
		expect(asked).toEqual([
			['point', {}],
			['turn', BETO],
			['point', { [ANA]: DANI, [CARO]: DANI }],
			['turn', null],
			['react', [ANA, CARO], 'suspicion'],
			['point', { [ANA]: DANI, [CARO]: DANI, [BETO]: CARO }],
			['turn', null],
			['react', [BETO], 'suspicion'],
			['point', {}],
			['turn', null],
			['point', { [ANA]: DANI, [BETO]: DANI, [CARO]: ANA, [DANI]: ANA }],
			['turn', null],
			['react', [ANA, BETO, CARO, DANI], 'surprise'],
			['point', { [ANA]: DANI, [BETO]: DANI, [CARO]: ANA, [DANI]: ANA }],
			['turn', null],
		]);
	});
});
