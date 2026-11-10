// The night's awards for someone in the audience, drawn to HTML in English and Spanish: they watch
// the ceremony as everyone does, with nothing to vote and none of the host's controls, through the
// title card, each award's drumroll and reveal, and the night's table, whose rows' awards unfold for
// everyone and send nothing; and the audience's seat named "The audience" wherever an award or the
// table names it, as theirs.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { AUDIENCE_SEAT, AWARDS_PHASES, type Award } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, contextOf, kit, snapshotOf, translatorOf, VIEWS } from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = [
	['English', translatorOf(en)],
	['Spanish', translatorOf(es)],
] as const;

/** The screen's HTML, with the server's clock at `now`, without the markers Svelte leaves. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en>, now = 0): string =>
	render(Game, { props: { context: contextOf(room, t, now) } }).body.replace(/<!--.*?-->/g, '');

/** Each button's words, or its label, in order. */
const buttonsOf = (html: string): string[] =>
	[...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].map(
		([, tag, inside]) =>
			/aria-label="([^"]*)"/.exec(tag ?? '')?.[1] ?? (inside ?? '').replace(/<[^>]+>/g, '').trim(),
	);

/** An award the audience's seat took, with Caro. */
const ALL_ROUNDER: Award = {
	id: 'all_rounder',
	game: null,
	winners: [AUDIENCE_SEAT, CARO],
	value: 3,
};

/** Each phase's view, where the audience's seat took an award and has a row on the night's table. */
const VIEWS_WITH_SEAT = {
	intro: VIEWS.intro,
	award: { ...VIEWS.award, award: ALL_ROUNDER },
	table: {
		...VIEWS.table,
		awards: [...VIEWS.table.awards, ALL_ROUNDER],
		table: [
			...VIEWS.table.table,
			{ id: AUDIENCE_SEAT, played: 7, points: 24, wins: 1, awards: ['all_rounder'] },
		],
	},
} as const;

/** Someone in the audience's screen in `phase`, the audience's seat theirs. */
const audienceIn = (phase: keyof typeof VIEWS_WITH_SEAT): GameSnapshot => ({
	...snapshotOf(phase, { you: AUDIENCE_SEAT, host: ANA, view: VIEWS_WITH_SEAT[phase] }),
	inAudience: true,
	crowd: { count: 25, top: [], last: null },
});

/** Beto's screen, a guest's, in `phase`, with the same views. */
const betosIn = (phase: keyof typeof VIEWS_WITH_SEAT): GameSnapshot =>
	snapshotOf(phase, { you: BETO, host: ANA, view: VIEWS_WITH_SEAT[phase] });

/** Whether `html` names the seat as the player's: "The audience (you)". */
const namesTheirs = (html: string): boolean =>
	html.includes(kit('kit.you', { name: kit('scoreboard.audience') }));

describe('the night’s awards, for someone in the audience', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('offer nothing to press through the title card and each award, before and after its reveal', () => {
			for (const now of [0, VIEWS.award.revealAt + 1_000]) {
				for (const phase of ['intro', 'award'] as const) {
					expect(buttonsOf(draw(audienceIn(phase), t, now)), `${phase} at ${now}`).toEqual([]);
				}
			}
			// The host, on the same screens, has "End game" and "Next".
			const hosts = buttonsOf(draw({ ...betosIn('intro'), you: ANA }, t));
			expect(hosts).toContain(kit('kit.endGame'));
			expect(hosts.some((button) => button.startsWith(t('next')))).toBe(true);
		});

		it('offer on the night’s table only the rows’ awards, which unfold for everyone and send nothing', () => {
			const theirs = buttonsOf(draw(audienceIn('table'), t));
			expect(theirs).toEqual(buttonsOf(draw(betosIn('table'), t)));
			expect(theirs).not.toContain(kit('kit.toLobby'));
			expect(theirs).not.toContain(kit('kit.endGame'));
			expect(theirs.some((button) => button.startsWith(t('next')))).toBe(false);
		});

		it('name the audience’s seat as theirs where an award and the night’s table name it', () => {
			const revealed = draw(audienceIn('award'), t, VIEWS.award.revealAt + 1_000);
			expect(namesTheirs(revealed)).toBe(true);
			expect(namesTheirs(draw(audienceIn('table'), t))).toBe(true);
		});

		it('name the audience’s seat “The audience” on a player’s screen', () => {
			const revealed = draw(betosIn('award'), t, VIEWS.award.revealAt + 1_000);
			expect(revealed).toContain(`>${kit('scoreboard.audience')}<`);
			expect(namesTheirs(revealed)).toBe(false);
			expect(draw(betosIn('table'), t)).toContain(`>${kit('scoreboard.audience')}<`);
		});
	});

	it('covers every phase the API documents', () => {
		expect(Object.keys(VIEWS_WITH_SEAT).sort()).toEqual([...AWARDS_PHASES].sort());
	});
});
