// What the ceremony asks of the strip: nothing through the drumrolls; at each reveal this screen saw,
// the winners at the table glad for an award to be proud of and surprised for one that teases; and
// as the night's table comes, the MVP's winners at the table glad. Never the audience's seat, nor one
// who left.
import type { StripCues } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { cueStrip, reactionsIn } from './cues';
import { ANA, BETO, CARO, DANI, snapshotOf, VIEWS } from './fixtures';
import { followNews, NO_NEWS, seenOf } from './news';
import { atTableOf, screenOf, type Screen } from './screen';

type Phase = keyof typeof VIEWS;

/** The screen in `phase`, with its view changed by `change`, the room live unless told. */
const at = (phase: Phase, change: object = {}, live = true): Screen =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change }, live }));

/** One who left, whom the ceremony's view still names. */
const THEO = 'p-theo';

/** Ana, Beto, Caro and Dani sit at the table. */
const AT_TABLE = atTableOf(at('award'));

/** An award as the view gives it, with `winners`. */
const award = (id: string, winners: readonly string[]) => ({
	id,
	game: null,
	winners,
	value: 3,
});

describe('reactionsIn', () => {
	it('asks for nothing through a drumroll', () => {
		expect(reactionsIn({ ...NO_NEWS, beat: true }, AT_TABLE)).toEqual([]);
		expect(reactionsIn(NO_NEWS, AT_TABLE)).toEqual([]);
	});

	it('is glad at the reveal for the winners of an award to be proud of, at the table', () => {
		for (const id of ['telepath', 'all_rounder', 'mvp', 'a_newer_award']) {
			expect(reactionsIn({ ...NO_NEWS, revealed: award(id, [CARO, ANA]) }, AT_TABLE), id).toEqual([
				{ ids: [CARO, ANA], reaction: 'joy' },
			]);
		}
	});

	it('is surprised at the reveal for the winners of an award that teases', () => {
		for (const id of ['voided', 'lantern', 'odd_one_out']) {
			expect(reactionsIn({ ...NO_NEWS, revealed: award(id, [DANI]) }, AT_TABLE), id).toEqual([
				{ ids: [DANI], reaction: 'surprise' },
			]);
		}
	});

	it('never reacts for the audience’s seat, nor one who left', () => {
		const revealed = award('all_rounder', [AUDIENCE_SEAT, THEO, BETO]);
		expect(reactionsIn({ ...NO_NEWS, revealed }, AT_TABLE)).toEqual([
			{ ids: [BETO], reaction: 'joy' },
		]);
		const nobody = award('lantern', [AUDIENCE_SEAT, THEO]);
		expect(reactionsIn({ ...NO_NEWS, revealed: nobody }, AT_TABLE)).toEqual([]);
		expect(reactionsIn({ ...NO_NEWS, table: { mvps: [THEO, AUDIENCE_SEAT] } }, AT_TABLE)).toEqual(
			[],
		);
	});

	it('is glad as the night’s table comes for the MVP’s winners at the table', () => {
		expect(reactionsIn({ ...NO_NEWS, table: { mvps: [ANA, THEO, DANI] } }, AT_TABLE)).toEqual([
			{ ids: [ANA, DANI], reaction: 'joy' },
		]);
		expect(reactionsIn({ ...NO_NEWS, table: { mvps: [] } }, AT_TABLE)).toEqual([]);
	});
});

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

/** What the strip is asked through `steps`, each a screen and the server's clock then. */
function cued(steps: readonly (readonly [Screen, number | null])[]): unknown[] {
	const { strip, asked } = fakeStrip();
	const cue = cueStrip(strip);
	const follow = followNews();
	for (const [screen, now] of steps) cue(follow(seenOf(screen, now)), atTableOf(screen));
	return asked;
}

const SHOWN = VIEWS.award.shownAt;
const REVEAL = VIEWS.award.revealAt;

describe('cueStrip', () => {
	it('reacts once at each reveal this screen saw, and as the night’s table comes', () => {
		expect(
			cued([
				[at('intro'), 10_000],
				[at('award'), SHOWN],
				[at('award'), SHOWN + 1_200],
				[at('award'), REVEAL],
				[at('award'), REVEAL + 2_000],
				[at('table'), 31_000],
				[at('table'), 32_000],
			]),
		).toEqual([
			['react', [CARO], 'joy'],
			['react', [ANA], 'joy'],
		]);
	});

	it('reacts to nothing on a screen that comes in after a reveal or on the table', () => {
		expect(
			cued([
				[at('award'), REVEAL],
				[at('award'), REVEAL + 1_000],
			]),
		).toEqual([]);
		expect(
			cued([
				[at('table'), 31_000],
				[at('table'), 32_000],
			]),
		).toEqual([]);
	});

	it('reacts to nothing again as the room opens again, nor to what came while it did', () => {
		expect(
			cued([
				[at('award'), SHOWN + 2_000],
				[at('award', {}, false), REVEAL],
				[at('award'), REVEAL + 100],
				[at('table', {}, false), 31_000],
				[at('table'), 31_200],
			]),
		).toEqual([]);
		expect(
			cued([
				[at('award'), SHOWN + 2_000],
				[at('award'), REVEAL],
				[at('award', {}, false), REVEAL + 100],
				[at('award'), REVEAL + 200],
			]),
		).toEqual([['react', [CARO], 'joy']]);
	});
});
