// What's news on the ceremony's screen, as it draws it on the views' changes and the server's clock:
// each of an award's beats after the one the screen came in on, its reveal, and the night's table,
// once each, while the room is live; nothing on a screen that comes in after a reveal or on the
// table, nor for what came as the room opened again.
import { describe, expect, it } from 'vitest';
import { ANA, snapshotOf, VIEWS } from './fixtures';
import { followNews, NO_NEWS, seenOf, type News } from './news';
import { screenOf, type Screen } from './screen';

type Phase = keyof typeof VIEWS;

/** The screen in `phase`, with its view changed by `change`, the room live unless told. */
const at = (phase: Phase, change: object = {}, live = true): Screen =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change }, live }));

/** The fixtures' fourth award, shown at 20 s on the server's clock and revealed at 22.5 s. */
const AWARD = at('award');
const SHOWN = VIEWS.award.shownAt;
const REVEAL = VIEWS.award.revealAt;
/** The production client's beats over that drumroll, from when it shows. */
const BEATS_MS = [0, 650, 1150, 1550, 1850, 2080, 2250, 2380];

const BEAT: News = { ...NO_NEWS, beat: true };
const REVEALED: News = { ...NO_NEWS, revealed: VIEWS.award.award };

/** What a screen hears from each of `steps`, a screen and the server's clock then, in order. */
function heard(steps: readonly (readonly [Screen, number | null])[]): News[] {
	const follow = followNews();
	return steps.map(([screen, now]) => follow(seenOf(screen, now)));
}

describe('followNews', () => {
	it('hears each beat after the one the award showed on, then its reveal, once each', () => {
		const steps = [
			...BEATS_MS.map((ms) => [AWARD, SHOWN + ms] as const),
			[AWARD, REVEAL] as const,
			[AWARD, REVEAL + 1_000] as const,
		];
		expect(heard(steps)).toEqual([
			NO_NEWS,
			...BEATS_MS.slice(1).map(() => BEAT),
			REVEALED,
			NO_NEWS,
		]);
	});

	it('hears beats that come together as one, and the reveal alone when it comes with them', () => {
		expect(
			heard([
				[AWARD, SHOWN],
				[AWARD, SHOWN + 1_600],
				[AWARD, SHOWN + 1_700],
			]),
		).toEqual([NO_NEWS, BEAT, NO_NEWS]);
		expect(
			heard([
				[AWARD, SHOWN],
				[AWARD, REVEAL + 50],
			]),
		).toEqual([NO_NEWS, REVEALED]);
	});

	it('hears a screen that comes in mid-roll from the next beat on, and its reveal', () => {
		expect(
			heard([
				[AWARD, SHOWN + 1_300],
				[AWARD, SHOWN + 1_550],
				[AWARD, REVEAL],
			]),
		).toEqual([NO_NEWS, BEAT, REVEALED]);
	});

	it('hears nothing as the award shows on a clock a little behind the server’s', () => {
		expect(
			heard([
				[AWARD, SHOWN - 15],
				[AWARD, SHOWN],
				[AWARD, SHOWN + 650],
			]),
		).toEqual([NO_NEWS, NO_NEWS, BEAT]);
	});

	it('hears nothing on a screen that comes in after the reveal', () => {
		expect(
			heard([
				[AWARD, REVEAL],
				[AWARD, REVEAL + 2_000],
				[AWARD, REVEAL + 5_000],
			]),
		).toEqual([NO_NEWS, NO_NEWS, NO_NEWS]);
	});

	it('hears nothing as the title card or an award shows, whatever of its drumroll went by', () => {
		const next = at('award', { index: 4, shownAt: 23_000, revealAt: 25_500 });
		expect(
			heard([
				[at('intro'), 10_000],
				[at('award', { index: 0 }), SHOWN + 1_200],
				[at('award', { index: 0 }), REVEAL],
				// The host's "Next": the award after it, a few of its beats already gone.
				[next, 24_000],
				[next, 24_100],
			]),
		).toEqual([NO_NEWS, NO_NEWS, REVEALED, NO_NEWS, NO_NEWS]);
	});

	it('hears the night’s table come after an award or the title card, with its MVPs', () => {
		const table = at('table');
		expect(
			heard([
				[AWARD, REVEAL],
				[table, 31_000],
				[table, 32_000],
			]),
		).toEqual([NO_NEWS, { ...NO_NEWS, table: { mvps: [ANA] } }, NO_NEWS]);
		// A ceremony with no award goes from the title card to a table with none.
		const empty = at('table', { total: 0, index: 0, awards: [] });
		expect(
			heard([
				[at('intro', { total: 0 }), 10_000],
				[empty, 14_000],
			]),
		).toEqual([NO_NEWS, { ...NO_NEWS, table: { mvps: [] } }]);
	});

	it('hears nothing on a screen that comes in on the table', () => {
		expect(
			heard([
				[at('table'), 31_000],
				[at('table'), 35_000],
			]),
		).toEqual([NO_NEWS, NO_NEWS]);
	});

	it('waits for the server’s clock: the first read of it is where the award stands', () => {
		expect(
			heard([
				[AWARD, null],
				[AWARD, SHOWN + 1_600],
				[AWARD, SHOWN + 1_850],
			]),
		).toEqual([NO_NEWS, NO_NEWS, BEAT]);
	});

	it('never beats or reveals again as a new estimate moves the clock back', () => {
		expect(
			heard([
				[AWARD, SHOWN + 1_600],
				[AWARD, SHOWN + 1_850],
				[AWARD, SHOWN + 700],
				[AWARD, SHOWN + 1_900],
				[AWARD, SHOWN + 2_080],
				[AWARD, REVEAL],
				[AWARD, SHOWN + 2_400],
				[AWARD, REVEAL + 10],
			]),
		).toEqual([NO_NEWS, BEAT, NO_NEWS, NO_NEWS, BEAT, REVEALED, NO_NEWS, NO_NEWS]);
	});

	it('hears nothing while the room opens again, nor again as it comes back', () => {
		const away = at('award', {}, false);
		// Beats and the reveal go by while it opens again, and the room comes back past them.
		expect(
			heard([
				[AWARD, SHOWN + 700],
				[away, SHOWN + 1_200],
				[away, SHOWN + 1_600],
				[AWARD, SHOWN + 1_700],
				[AWARD, SHOWN + 1_850],
				[away, REVEAL],
				[AWARD, REVEAL + 300],
			]),
		).toEqual([NO_NEWS, NO_NEWS, NO_NEWS, NO_NEWS, BEAT, NO_NEWS, NO_NEWS]);
		// The night's table, come as the room opened again, or back on it.
		expect(
			heard([
				[AWARD, REVEAL],
				[at('table', {}, false), 31_000],
			]),
		).toEqual([NO_NEWS, NO_NEWS]);
		expect(
			heard([
				[AWARD, REVEAL],
				[at('award', {}, false), REVEAL + 500],
				[at('table'), 31_000],
			]),
		).toEqual([NO_NEWS, NO_NEWS, NO_NEWS]);
		expect(
			heard([
				[AWARD, REVEAL],
				[at('table'), 31_000],
				[at('table', {}, false), 32_000],
				[at('table'), 33_000],
			]),
		).toEqual([NO_NEWS, { ...NO_NEWS, table: { mvps: [ANA] } }, NO_NEWS, NO_NEWS]);
	});

	it('hears nothing after a phase this app can’t draw', () => {
		const unknown = screenOf(snapshotOf('encore'));
		expect(
			heard([
				[AWARD, SHOWN],
				[unknown, SHOWN + 700],
				[AWARD, SHOWN + 1_200],
			]),
		).toEqual([NO_NEWS, NO_NEWS, NO_NEWS]);
		expect(
			heard([
				[AWARD, REVEAL],
				[unknown, 30_000],
				[at('table'), 31_000],
			]),
		).toEqual([NO_NEWS, NO_NEWS, NO_NEWS]);
	});
});
