// The ceremony's end-of-round moments: at the consolation prize's reveal, its first winner at the
// table left dizzy, and at the MVP's, as this screen saw each, on its first winner at the table, in
// the game's words, until the phase's deadline; none when no winner is at the table, and none for any
// other award, the night's table, or a screen that came in late.
import { followMoments, type StripCues } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, snapshotOf, translatorOf, VIEWS } from './fixtures';
import { awardMomentIn, momentWords, type AwardMoment } from './moment';
import { followNews, NO_NEWS, seenOf } from './news';
import { atTableOf, screenOf, type Screen } from './screen';
import { en } from './texts/en';
import { es } from './texts/es';

type Phase = keyof typeof VIEWS;

/** The screen in `phase`, with its view changed by `change`, the room live unless told. */
const at = (phase: Phase, change: object = {}, live = true): Screen =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change }, live }));

/** One who left, whom the ceremony's view still names. */
const THEO = 'p-theo';

/** Ana, Beto, Caro and Dani sit at the table. */
const AT_TABLE = atTableOf(at('award'));

/** An award as the view gives it, with `winners`. */
const award = (id: string, winners: readonly string[], value = 52) => ({
	id,
	game: null,
	winners,
	value,
});

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;

const NAMES: Readonly<Record<string, string>> = {
	[ANA]: 'Ana',
	[BETO]: 'Beto',
	[CARO]: 'Caro',
	[DANI]: 'Dani',
	[THEO]: 'Theo',
	[AUDIENCE_SEAT]: 'The audience',
};
const nameOf = (id: string): string => NAMES[id] ?? id;

describe('awardMomentIn', () => {
	it('moves in on the MVP’s first winner at the table, as it’s revealed, with no stunt', () => {
		const mvp = award('mvp', [CARO, ANA]);
		expect(awardMomentIn({ ...NO_NEWS, revealed: mvp }, AT_TABLE)).toEqual({
			round: 2,
			focus: CARO,
			award: mvp,
		});
		const past = award('mvp', [AUDIENCE_SEAT, THEO, DANI]);
		expect(awardMomentIn({ ...NO_NEWS, revealed: past }, AT_TABLE)?.focus).toBe(DANI);
	});

	it('moves in on the consolation prize’s first winner at the table, left dizzy, before the MVP’s', () => {
		const lantern = award('lantern', [BETO, DANI], 3);
		expect(awardMomentIn({ ...NO_NEWS, revealed: lantern }, AT_TABLE)).toEqual({
			round: 1,
			focus: BETO,
			award: lantern,
			stunts: [{ stunt: 'dizzy', ids: [BETO] }],
		});
		const past = award('lantern', [AUDIENCE_SEAT, THEO, CARO], 0);
		expect(awardMomentIn({ ...NO_NEWS, revealed: past }, AT_TABLE)).toEqual({
			round: 1,
			focus: CARO,
			award: past,
			stunts: [{ stunt: 'dizzy', ids: [CARO] }],
		});
	});

	it('has none, and nobody dizzy, when no winner of the award is at the table', () => {
		for (const id of ['lantern', 'mvp']) {
			for (const winners of [[AUDIENCE_SEAT], [THEO], [THEO, AUDIENCE_SEAT], []]) {
				const revealed = award(id, winners);
				expect(awardMomentIn({ ...NO_NEWS, revealed }, AT_TABLE), id).toBeNull();
			}
		}
	});

	it('has none for any other award, nor through a drumroll or at the night’s table', () => {
		for (const id of ['telepath', 'all_rounder', 'voided', 'popper', 'a_newer_award']) {
			expect(awardMomentIn({ ...NO_NEWS, revealed: award(id, [ANA]) }, AT_TABLE), id).toBeNull();
		}
		expect(awardMomentIn({ ...NO_NEWS, beat: true }, AT_TABLE)).toBeNull();
		expect(awardMomentIn({ ...NO_NEWS, table: { mvps: [ANA] } }, AT_TABLE)).toBeNull();
		expect(awardMomentIn(NO_NEWS, AT_TABLE)).toBeNull();
	});
});

describe('momentWords', () => {
	it('says the award’s title over its winners and its line, in the production client’s words', () => {
		const t = LANGUAGES.en;
		const one = { round: 2, focus: ANA, award: award('mvp', [ANA]) };
		expect(momentWords(t, nameOf, one)).toEqual({
			title: 'MVP of the Night',
			detail: 'Ana · 52 points all night',
		});
		const three = { round: 2, focus: BETO, award: award('mvp', [BETO, THEO, AUDIENCE_SEAT], 1) };
		expect(momentWords(t, nameOf, three)).toEqual({
			title: 'MVP of the Night',
			detail: 'Beto, Theo and The audience · 1 point all night',
		});
		const last = { round: 1, focus: DANI, award: award('lantern', [DANI], 1) };
		expect(momentWords(t, nameOf, last)).toEqual({
			title: 'Consolation Prize',
			detail: 'Dani · Last of the night, with 1 point',
		});
	});

	it('says it in Spanish from the Spanish texts', () => {
		const t = LANGUAGES.es;
		const two = { round: 2, focus: ANA, award: award('mvp', [ANA, CARO], 30) };
		expect(momentWords(t, nameOf, two)).toEqual({
			title: es['award.mvp'],
			detail: t('momentDetail', {
				names: `Ana ${es.and} Caro`,
				line: t('award.mvp.line', { n: 30 }),
			}),
		});
	});
});

/** A strip that records the moments it's asked for. */
function fakeStrip() {
	const moments: unknown[] = [];
	const strip: Pick<StripCues, 'moment'> = {
		moment: (moment) => {
			moments.push(moment);
			return Promise.resolve();
		},
	};
	return { strip, moments };
}

/** The moments the strip is asked for through `steps`, each a screen and the server's clock then. */
function asked(steps: readonly (readonly [Screen, number | null])[]): unknown[] {
	const { strip, moments } = fakeStrip();
	const follow = followNews();
	// As the screen plays it: the news brings the moment, which game-kit asks for once.
	const play = followMoments<AwardMoment | null, AwardMoment>(
		(_, found) => found,
		strip,
		(moment) => momentWords(LANGUAGES.en, nameOf, moment),
		() => {},
	);
	for (const [screen, now] of steps) {
		play(awardMomentIn(follow(seenOf(screen, now)), atTableOf(screen)), screen.deadline);
	}
	return moments;
}

/** The award at `index`, `given`, shown 10 s after the one before it, with the fixtures' drumroll. */
const awardAt = (index: number, given: object, live = true) =>
	at(
		'award',
		{
			index,
			award: given,
			shownAt: VIEWS.award.shownAt + index * 10_000,
			revealAt: VIEWS.award.revealAt + index * 10_000,
		},
		live,
	);

/** The award on `screen` as it shows, mid-roll, as it's revealed and after. */
const throughAward = (screen: Screen) => {
	const shown = screen.game?.phase === 'award' ? screen.game.view.shownAt : 0;
	return [0, 1_200, 2_500, 3_500].map((ms) => [screen, shown + ms] as const);
};

describe('the ceremony’s moments', () => {
	const mvp = award('mvp', [ANA]);
	const lantern = award('lantern', [DANI], 1);
	const until = snapshotOf('award').deadline;

	it('are the consolation prize’s, its winner dizzy, and the MVP’s alone, each once, until the phase’s deadline', () => {
		const table = at('table', { awards: [mvp] });
		expect(
			asked([
				[at('intro'), 10_000],
				...throughAward(awardAt(0, VIEWS.award.award)),
				...throughAward(awardAt(1, award('voided', [BETO]))),
				...throughAward(awardAt(2, award('all_rounder', [CARO], 4))),
				...throughAward(awardAt(3, lantern)),
				...throughAward(awardAt(4, mvp)),
				[table, 70_000],
				[table, 71_000],
			]),
		).toEqual([
			{
				focus: DANI,
				title: 'Consolation Prize',
				detail: 'Dani · Last of the night, with 1 point',
				until,
				stunts: [{ stunt: 'dizzy', ids: [DANI] }],
			},
			{
				focus: ANA,
				title: 'MVP of the Night',
				detail: 'Ana · 52 points all night',
				until,
			},
		]);
	});

	it('has the MVP’s alone where the consolation prize’s winners aren’t at the table', () => {
		const away = award('lantern', [THEO, AUDIENCE_SEAT], 1);
		expect(
			asked([...throughAward(awardAt(3, away)), ...throughAward(awardAt(4, mvp))]).map(
				(moment) => (moment as { focus: string }).focus,
			),
		).toEqual([ANA]);
	});

	it('doesn’t play on a screen that comes in after the consolation prize’s reveal, nor its winner dizzy', () => {
		const shown = awardAt(3, lantern);
		const reveal = VIEWS.award.revealAt + 30_000;
		expect(
			asked([
				[shown, reveal + 100],
				[shown, reveal + 1_000],
			]),
		).toEqual([]);
		// The MVP's still plays on it, as it's revealed.
		expect(
			asked([[shown, reveal + 100], ...throughAward(awardAt(4, mvp))]).map(
				(moment) => (moment as { focus: string }).focus,
			),
		).toEqual([ANA]);
	});

	it('doesn’t play the consolation prize’s again as the room opens again, nor one revealed while it did', () => {
		const shown = awardAt(3, lantern);
		const away = awardAt(3, lantern, false);
		const reveal = VIEWS.award.revealAt + 30_000;
		expect(
			asked([
				[shown, reveal - 500],
				[shown, reveal],
				[away, reveal + 100],
				[shown, reveal + 200],
			]),
		).toEqual([
			{
				focus: DANI,
				title: 'Consolation Prize',
				detail: 'Dani · Last of the night, with 1 point',
				until,
				stunts: [{ stunt: 'dizzy', ids: [DANI] }],
			},
		]);
		expect(
			asked([
				[shown, reveal - 500],
				[away, reveal],
				[shown, reveal + 200],
			]),
		).toEqual([]);
	});

	it('doesn’t play on a screen that comes in after the MVP’s reveal', () => {
		const shown = awardAt(4, mvp);
		expect(
			asked([
				[shown, VIEWS.award.revealAt + 40_000],
				[shown, VIEWS.award.revealAt + 41_000],
			]),
		).toEqual([]);
	});

	it('doesn’t play again as the room opens again, nor for a reveal that came while it did', () => {
		const shown = awardAt(4, mvp);
		const away = awardAt(4, mvp, false);
		const reveal = VIEWS.award.revealAt + 40_000;
		expect(
			asked([
				[shown, reveal - 500],
				[shown, reveal],
				[away, reveal + 100],
				[shown, reveal + 200],
			]),
		).toHaveLength(1);
		expect(
			asked([
				[shown, reveal - 500],
				[away, reveal],
				[shown, reveal + 200],
			]),
		).toEqual([]);
	});
});
