// The night's table drawn to HTML, in English and Spanish, on game-kit's end: its best three on the
// podium, by position, then its title; everyone in the view's order, numbered by position, with the
// view's games, wins and points; three award icons, each in its look's color, then "+N", one button
// that unfolds every award a row took, by its title and its game; the audience's seat, with its
// crowd, and one who left by name; when the room goes back to the lobby; and the seated host's way
// back now.
import { ICONS, type OtherGames } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type Award, type AwardsPhaseViews } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, gamesIn, kit, snapshotOf, translatorOf, VIEWS } from '../fixtures';
import { AWARD_ICONS } from '../icons';
import { ceremonyNames } from '../names';
import type { Play } from '../play';
import { screenOf } from '../screen';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Table from './Table.svelte';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
type Language = keyof typeof LANGUAGES;
const t = LANGUAGES.en;

const GUS = 'p-gus';

const award = (id: string, game: string | null, winners: readonly string[]): Award => ({
	id,
	game,
	winners,
	value: 3,
});

const AWARDS: readonly Award[] = [
	award('encyclopedia', 'quiz', [ANA]),
	award('kamikaze', 'twenty_one', [CARO]),
	award('telepath', 'rate', [ANA]),
	award('voided', 'tutti_frutti', [ANA, GUS]),
	award('random_guess', 'quiz', [ANA]),
	award('all_rounder', null, [AUDIENCE_SEAT]),
	award('mvp', null, [ANA]),
];

/** The night's table as the server sends it: by points, then wins, then games. */
const TABLE: AwardsPhaseViews['table'] = {
	...VIEWS.table,
	names: { ...VIEWS.table.names, [GUS]: 'Gus', [AUDIENCE_SEAT]: AUDIENCE_SEAT },
	awards: AWARDS,
	table: [
		{
			id: ANA,
			played: 7,
			points: 52,
			wins: 4,
			awards: ['mvp', 'encyclopedia', 'telepath', 'voided', 'random_guess'],
		},
		{ id: AUDIENCE_SEAT, played: 7, points: 30, wins: 1, awards: ['all_rounder'] },
		{ id: BETO, played: 1, points: 30, wins: 0, awards: [] },
		{ id: GUS, played: 3, points: 12, wins: 1, awards: ['voided', 'newer_one'] },
		{ id: CARO, played: 7, points: 7, wins: 0, awards: ['kamikaze', 'encyclopedia', 'telepath'] },
		{ id: DANI, played: 0, points: 0, wins: 0, awards: [] },
	],
};

/** Each award's id by its icon's shape. */
const BY_SHAPE = new Map(Object.entries(AWARD_ICONS).map(([id, { d }]) => [d, id]));

/** The table on Beto's screen, unless told otherwise, without the markers Svelte leaves. */
function draw({
	view = TABLE,
	you = BETO,
	host = ANA,
	live = true,
	watching = false,
	sending = false,
	language = 'en',
	games = gamesIn(language),
}: {
	view?: AwardsPhaseViews['table'];
	you?: string;
	host?: string;
	live?: boolean;
	watching?: boolean;
	sending?: boolean;
	language?: Language;
	games?: OtherGames | undefined;
} = {}): string {
	const screen = screenOf(snapshotOf('table', { view, you, host, live, watching }));
	const play: Play = {
		t: LANGUAGES[language],
		kit,
		clock: { now: () => 0 },
		seatOf: (id) => screen.seats.get(id),
		games,
		...ceremonyNames(
			kit,
			() => screen,
			() => view.names,
		),
		send() {},
	};
	return render(Table, { props: { view, screen, play, sending } }).body.replace(/<!--.*?-->/g, '');
}

/** Each row's HTML, in order. */
const rowsOf = (html: string): string[] => html.split(/<div class="row[\s"]/).slice(1);

/** What the element with `name` among its classes says, where it holds text alone. */
const textOf = (html: string, name: string): string | undefined =>
	new RegExp(`class="${name}[\\s"][^>]*>([^<]*)<`).exec(html)?.[1]?.trim();

/** A row as it reads: its place, name, line, "+N" and points. */
const readRow = (row: string): string =>
	['place', 'name', 'detail', 'more', 'points']
		.map((name) => textOf(row, name))
		.filter((said) => said !== undefined)
		.join(' | ');

/** The button that unfolds a row's awards, or undefined for none. */
const buttonOf = (row: string): string | undefined =>
	/<button[^>]*class="marks[\s"][^>]*>[\s\S]*?<\/button>/.exec(row)?.[0];

/** The award icons in `html`, by the award whose icon they draw, with "!" for one that teases. */
const looksOf = (html: string): string[] =>
	[...html.matchAll(/<span class="look( teases)?[\s"][^>]*>[\s\S]*?<path d="([^"]*)"/g)].map(
		([, teases, d = '']) => `${BY_SHAPE.get(d) ?? '?'}${teases ? '!' : ''}`,
	);

/** The unfolded list of a row: its tag, what each line says, and its icons. */
const unfoldedOf = (row: string) => {
	const list = /<ul([^>]*)>([\s\S]*?)<\/ul>/.exec(row);
	return {
		tag: list?.[1] ?? '',
		said: [...(list?.[2] ?? '').matchAll(/<span class="said[^"]*">([^<]*)<\/span>/g)].map(
			([, said]) => said,
		),
		looks: looksOf(list?.[2] ?? ''),
	};
};

const points = (count: number, language: Language = 'en'): string =>
	LANGUAGES[language]('points', { count });

describe('the night’s table', () => {
	it('stands the night’s best three on the podium, by position, then its title, in each language', () => {
		for (const language of ['en', 'es'] as const) {
			const html = draw({ language });
			const steps = [...html.matchAll(/<div class="stand[^"]*">([\s\S]*?)<\/span>\s*<\/div>/g)].map(
				([, step]) =>
					(step ?? '')
						.replace(/<[^>]+>/g, ' ')
						.replace(/\s+/g, ' ')
						.trim(),
			);
			expect(steps, language).toEqual([
				`${kit('scoreboard.audience')} ${points(30, language)} 2`,
				`Ana ${points(52, language)} 1`,
				`Beto ${points(30, language)} 3`,
			]);
			expect(html).toMatch(
				new RegExp(
					`<p class="headline[^"]*" role="status">${LANGUAGES[language]('tableTitle')}</p>`,
				),
			);
			expect(html.indexOf('class="podium')).toBeLessThan(html.indexOf('class="headline'));
			expect(html).toContain('class="confetti');
		}
	});

	it('heads it with who won the night, as the view names them, over its title, in each language', () => {
		const headline = (html: string) => textOf(html, 'headline');
		const detail = (html: string) => textOf(html, 'detail');
		for (const language of ['en', 'es'] as const) {
			const say = LANGUAGES[language];
			const won = draw({ language, view: { ...TABLE, final: true, champion: [ANA] } });
			expect(headline(won), language).toBe(say('champion', { names: 'Ana' }));
			expect(detail(won), language).toBe(say('tableTitle'));
			// The champion is the view's, even where another stands first, as one who left.
			const gone = draw({ language, view: { ...TABLE, champion: [GUS] } });
			expect(headline(gone), language).toBe(say('champion', { names: 'Gus' }));
			const tied = draw({ language, view: { ...TABLE, champion: [ANA, AUDIENCE_SEAT] } });
			expect(headline(tied), language).toBe(
				say('champions', { names: `Ana ${say('and')} ${kit('scoreboard.audience')}` }),
			);
		}
		expect(headline(draw({ view: { ...TABLE, champion: [ANA] } }))).toBe('Ana won the night!');
		expect(headline(draw({ view: { ...TABLE, champion: [BETO] } }))).toBe('You won the night!');
		expect(headline(draw({ view: { ...TABLE, champion: [ANA, BETO] }, language: 'es' }))).toBe(
			'¡Ana y Beto ganaron la noche!',
		);
	});

	it('heads it with its title alone where the view names no champion', () => {
		for (const view of [TABLE, { ...TABLE, champion: [] }]) {
			const html = draw({ view });
			expect(textOf(html, 'headline')).toBe(t('tableTitle'));
			expect(html).not.toContain('<p class="detail');
		}
	});

	it('keeps the view’s order, numbered by position, with its games, wins and points', () => {
		for (const language of ['en', 'es'] as const) {
			const say = LANGUAGES[language];
			const line = (games: string, wins: string) => say('tableLine', { games, wins });
			expect(rowsOf(draw({ language })).map(readRow)).toEqual([
				`1. | Ana | ${line(say('tableGames', { count: 7 }), say('tableWins', { count: 4 }))} | ${say('tableMore', { count: 2 })} | ${points(52, language)}`,
				`2. | ${kit('scoreboard.audience')} | ${line(say('tableGames', { count: 7 }), say('tableWinsOne'))} | ${points(30, language)}`,
				`3. | ${kit('kit.you', { name: 'Beto' })} | ${line(say('tableGamesOne'), say('tableWinsNone'))} | ${points(30, language)}`,
				`4. | Gus | ${line(say('tableGames', { count: 3 }), say('tableWinsOne'))} | ${points(12, language)}`,
				`5. | Caro | ${line(say('tableGames', { count: 7 }), say('tableWinsNone'))} | ${points(7, language)}`,
				`6. | Dani | ${line(say('tableGames', { count: 0 }), say('tableWinsNone'))} | ${points(0, language)}`,
			]);
		}
		expect(readRow(rowsOf(draw())[0] ?? '')).toBe('1. | Ana | 7 games · 4 wins | +2 | 52 pts');
	});

	it('follows the view’s numbers and order as they come, never its own', () => {
		const view = {
			...TABLE,
			table: [
				{ id: DANI, played: 12, points: 3, wins: 2, awards: [] },
				{ id: CARO, played: 2, points: 140, wins: 1, awards: [] },
			],
		};
		expect(rowsOf(draw({ view })).map(readRow)).toEqual([
			`1. | Dani | 12 games · 2 wins | ${points(3)}`,
			`2. | Caro | 2 games · 1 win | ${points(140)}`,
		]);
	});

	it('shows a row’s first three awards as icons, each in its color, then how many more', () => {
		const [ana, audience, beto, gus, caro] = rowsOf(draw());
		expect(looksOf(buttonOf(ana ?? '') ?? '')).toEqual(['mvp', 'encyclopedia', 'telepath']);
		expect(textOf(buttonOf(ana ?? '') ?? '', 'more')).toBe(t('tableMore', { count: 2 }));
		// Pink for one that teases.
		expect(looksOf(buttonOf(caro ?? '') ?? '')).toEqual(['kamikaze!', 'encyclopedia', 'telepath']);
		expect(textOf(caro ?? '', 'more')).toBeUndefined();
		expect(looksOf(buttonOf(audience ?? '') ?? '')).toEqual(['all_rounder']);
		// An award the ceremony didn't give isn't one to show.
		expect(looksOf(buttonOf(gus ?? '') ?? '')).toEqual(['voided!']);
		expect(textOf(gus ?? '', 'more')).toBeUndefined();
		// No award, no button.
		expect(buttonOf(beto ?? '')).toBeUndefined();
		expect(beto).not.toContain('<ul');
	});

	it('makes the icons and “+N” one button, folded, that unfolds every award the row took, by title and game', () => {
		for (const language of ['en', 'es'] as const) {
			const say = LANGUAGES[language];
			const games = gamesIn(language);
			const [ana] = rowsOf(draw({ language }));
			const button = buttonOf(ana ?? '') ?? '';
			expect(button).toContain(`aria-label="${say('tableAwardsOf', { name: 'Ana' })}"`);
			expect(button).toContain('aria-expanded="false"');
			const controls = /aria-controls="([^"]+)"/.exec(button)?.[1];
			const unfolded = unfoldedOf(ana ?? '');
			expect(unfolded.tag).toContain(`id="${controls}"`);
			expect(unfolded.tag).toMatch(/\shidden(=|\s|$)/);
			const line = (title: string, game: string | null) =>
				say('tableAward', { title, game: game ?? '' });
			expect(unfolded.said).toEqual([
				line(say('award.mvp'), say('night')),
				line(say('award.encyclopedia'), games.name('quiz')),
				line(say('award.telepath'), games.name('rate')),
				// A game the app doesn't name.
				line(say('award.voided'), say('anotherGame')),
				line(say('award.random_guess'), games.name('quiz')),
			]);
			expect(unfolded.looks).toEqual([
				'mvp',
				'encyclopedia',
				'telepath',
				'voided!',
				'random_guess!',
			]);
		}
		expect(unfoldedOf(rowsOf(draw())[0] ?? '').said.slice(0, 3)).toEqual([
			'MVP of the Night · The night',
			'Walking Encyclopedia · Trivia',
			'Mind Reader · Rate',
		]);
	});

	it('names the audience’s seat, drawn as its crowd, and one who left, drawn by their initial, faint', () => {
		const [, audience, , gus] = rowsOf(draw());
		expect(textOf(audience ?? '', 'name')).toBe(kit('scoreboard.audience'));
		expect(textOf(gus ?? '', 'name')).toBe('Gus');
		expect(buttonOf(gus ?? '')).toContain(`aria-label="${t('tableAwardsOf', { name: 'Gus' })}"`);
		expect(gus).toMatch(/class="face away[\s"]/);
		expect(gus).toContain('data-initial="G"');
		// The audience's seat draws its crowd, never faint.
		expect(audience).toMatch(/<span class="face[\s"][^>]*><span class="crowd[\s"]/);
		expect(audience).toContain(`<path d="${ICONS.groups.d}"`);
	});

	it('says when the room goes back to the lobby, by the phase’s deadline', () => {
		expect(draw()).toContain(kit('kit.lobbyIn', { seconds: 40 }));
	});

	it('gives only the host who’s seated “Back to the lobby”, off while it can’t be pressed', () => {
		const back = kit('kit.toLobby');
		expect(draw({ you: ANA })).toMatch(
			new RegExp(`<button(?![^>]*disabled)[^>]*>\\s*${back}\\s*</button>`),
		);
		expect(draw()).not.toContain(back);
		expect(draw({ you: ANA, watching: true })).not.toContain(back);
		expect(draw({ you: ANA, live: false })).toMatch(
			new RegExp(`<button[^>]*disabled[^>]*>\\s*${back}`),
		);
		expect(draw({ you: ANA, sending: true })).toMatch(
			new RegExp(`<button[^>]*disabled[^>]*>\\s*${back}`),
		);
	});
});
