// What the Zapping asks of the strip over it: joy for the round's first places as the standings come,
// and for the match's winners on the podium, each once, as news, from the view's places and winners;
// nothing as the wheel spins or a round plays, whose own cues are its game's.
import type { StripCues } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { cueStrip, reactionsBetween } from './cues';
import { ANA, BETO, CARO, DANI, snapshotOf, VIEWS, ZOE, type FixturePhase } from './fixtures';
import { screenOf } from './screen';

/** The match as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: FixturePhase, change: object = {}) =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;

/** The standings of a round of Trivia whose places and points are `places` and `points`. */
const standingsOf = (
	places: Readonly<Record<string, number | null>>,
	points: Readonly<Record<string, number>> = {},
	change: object = {},
) =>
	gameIn('standings', {
		history: [
			...VIEWS.standings.history.slice(0, -1),
			{ game: 'quiz', places, points, double: false },
		],
		...change,
	});

/** A strip that records everything it's asked, as the plaza would draw it. */
function fakeStrip() {
	const asked: unknown[] = [];
	const strip: StripCues = {
		point: (pointing) => void asked.push(['point', pointing]),
		turn: (id) => void asked.push(['turn', id]),
		react: (ids, reaction) => void asked.push(['react', ids, reaction]),
		moment(moment) {
			asked.push(['moment', moment]);
			return Promise.resolve();
		},
	};
	return { strip, asked };
}

describe('reactionsBetween', () => {
	it('is glad for the round’s first as the standings come, from the view’s places', () => {
		// Trivia's round: Beto first, Ana and Caro tied second, Dani with nothing.
		expect(reactionsBetween(gameIn('round'), gameIn('standings'))).toEqual([
			{ ids: [BETO], reaction: 'joy' },
		]);
	});

	it('is glad for each who shares the first place, in the room’s order', () => {
		const shared = standingsOf({ [ANA]: 3, [BETO]: 1, [CARO]: null, [DANI]: 1 });
		expect(reactionsBetween(gameIn('round'), shared)).toEqual([
			{ ids: [BETO, DANI], reaction: 'joy' },
		]);
	});

	it('is glad for nobody at a round nobody placed in', () => {
		const none = standingsOf({ [ANA]: null, [BETO]: null, [CARO]: null, [DANI]: null });
		expect(reactionsBetween(gameIn('round'), none)).toEqual([]);
	});

	it('is glad for the match’s winners on the podium, from the view’s winners', () => {
		expect(reactionsBetween(gameIn('round'), gameIn('game_over'))).toEqual([
			{ ids: [ANA], reaction: 'joy' },
		]);
		const shared = gameIn('game_over', { winners: [DANI, BETO], tiebreak: 'shared' });
		expect(reactionsBetween(gameIn('standings'), shared)).toEqual([
			{ ids: [BETO, DANI], reaction: 'joy' },
		]);
	});

	it('is glad for nobody on a podium that names no winner, as a match that ended for too few players', () => {
		const early = gameIn('game_over', { winners: [], endReason: 'not_enough_players' });
		expect(reactionsBetween(gameIn('spin'), early)).toEqual([]);
	});

	it('never cues the audience’s seat, nor one who isn’t at the table anymore', () => {
		// The audience's seat and one removed during the round placed first too.
		const firsts = standingsOf({ [AUDIENCE_SEAT]: 1, 'p-gone': 1, [BETO]: 1, [ANA]: 2 });
		expect(reactionsBetween(gameIn('round'), firsts)).toEqual([{ ids: [BETO], reaction: 'joy' }]);
		const won = gameIn('game_over', { winners: [AUDIENCE_SEAT] });
		expect(reactionsBetween(gameIn('round'), won)).toEqual([]);
	});

	it('cues nobody as the wheel spins or a round plays: a round’s cues are its game’s', () => {
		const spins = [
			gameIn('spin'),
			gameIn('spin', { stage: 3, next: 'rate' }),
			gameIn('spin', { next: 'dilemma', skippedNow: 'quiz', spinAt: 9_000 }),
		];
		for (const was of [null, gameIn('standings'), gameIn('round'), ...spins]) {
			for (const now of [...spins, gameIn('round')]) {
				expect(reactionsBetween(was, now)).toEqual([]);
			}
		}
	});

	it('brings nothing for the first screen, one it can’t read, nor the same phase coming back', () => {
		expect(reactionsBetween(null, gameIn('standings'))).toEqual([]);
		expect(reactionsBetween(null, gameIn('game_over'))).toEqual([]);
		expect(reactionsBetween(gameIn('round'), null)).toEqual([]);
		expect(reactionsBetween(gameIn('standings'), gameIn('standings'))).toEqual([]);
		expect(reactionsBetween(gameIn('game_over'), gameIn('game_over'))).toEqual([]);
	});

	it('is glad again at the next round’s standings', () => {
		const next = standingsOf({ [ANA]: 1, [BETO]: 2 }, {}, { stage: 3 });
		expect(reactionsBetween(gameIn('standings'), next)).toEqual([{ ids: [ANA], reaction: 'joy' }]);
	});
});

describe('cueStrip', () => {
	it('shows each reaction once, as it comes, through a whole match, and asks for nothing else', () => {
		const { strip, asked } = fakeStrip();
		const cue = cueStrip(strip);
		for (const game of [
			gameIn('spin'),
			gameIn('round'),
			gameIn('round'),
			gameIn('standings'),
			gameIn('standings'),
			gameIn('spin', { stage: 3, next: 'rate' }),
			gameIn('round', { stage: 3 }),
			gameIn('game_over'),
			gameIn('game_over'),
		]) {
			cue(game);
		}
		expect(asked).toEqual([
			['react', [BETO], 'joy'],
			['react', [ANA], 'joy'],
		]);
	});

	it('shows nothing for a screen that comes in on the standings or the podium', () => {
		for (const phase of ['standings', 'game_over'] as const) {
			const { strip, asked } = fakeStrip();
			cueStrip(strip)(gameIn(phase));
			expect(asked, phase).toEqual([]);
		}
	});

	it('cues the same for one who watches, who isn’t at the table', () => {
		const { strip, asked } = fakeStrip();
		const cue = cueStrip(strip);
		const watch = (phase: FixturePhase) => screenOf(snapshotOf(phase, { you: ZOE })).game;
		cue(watch('round'));
		cue(watch('standings'));
		expect(asked).toEqual([['react', [BETO], 'joy']]);
	});
});
