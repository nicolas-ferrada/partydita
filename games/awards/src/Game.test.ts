// The ceremony's screen drawn to HTML, in every phase, in English and Spanish, as the host, a guest
// and a host who only watches: the ceremony's title alone in its header, with the host's "End game";
// the title card, from the view's numbers and the server's clock; each award's place among them;
// the host's "Next" under them, waiting through an award's drumroll; and the night's table, with the
// seated host's "Back to the lobby".
import { ICONS, type GameSnapshot, type GameTranslate } from '@partydita/game-kit';
import { AWARDS_PHASES } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ANA, contextOf, kit, snapshotOf, translatorOf, VIEWS } from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;

const MINUTE = 60_000;

/** The screen's HTML, with the server's clock at `now`, without the markers Svelte leaves for hydration. */
const draw = (
	room: GameSnapshot,
	t: GameTranslate<typeof en> = LANGUAGES.en,
	now: number | null = 0,
): string =>
	render(Game, { props: { context: contextOf(room, t, now) } }).body.replace(/<!--.*?-->/g, '');

/** The header's title as it reads. */
const titleOf = (html: string): string =>
	(/<h2 class="title[^"]*">([\s\S]*?)<\/h2>/.exec(html)?.[1] ?? '').trim();

/** The header's HTML. */
const headerOf = (html: string): string =>
	/<header[^>]*>([\s\S]*?)<\/header>/.exec(html)?.[1] ?? '';

/** Each button's words, and whether it waits or is off, in order. */
const buttonsOf = (html: string): string[] =>
	[...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].map(([, attributes = '', words]) => {
		const said = (words ?? '').replace(/<[^>]+>/g, '').trim();
		if (attributes.includes('aria-disabled="true"')) return `${said} (waiting)`;
		return /(^|\s)disabled(=|\s|$)/.test(attributes) ? `${said} (off)` : said;
	});

/** The host's "Next" as the screen shows it, or undefined where it has none. */
const nextOf = (html: string, t: GameTranslate<typeof en> = LANGUAGES.en): string | undefined =>
	buttonsOf(html).find((button) => button.startsWith(t('next')));

describe('Game', () => {
	it('frames every phase under the ceremony’s title alone: no timer, no points, no rules', () => {
		for (const t of Object.values(LANGUAGES)) {
			for (const phase of AWARDS_PHASES) {
				for (const you of [ANA, undefined]) {
					const html = draw(snapshotOf(phase, you === undefined ? {} : { you }), t);
					const at = `${phase} ${you ?? 'guest'}`;
					expect(titleOf(html), at).toBe(t('title'));
					expect(html, at).not.toContain('role="timer"');
					expect(html, at).not.toContain(kit('kit.rules'));
					// The row for the points, the timer and the rules, which holds the host's "End game"
					// alone.
					expect(html.includes('class="tools'), at).toBe(you === ANA);
				}
			}
		}
	});

	it('gives any host “End game” in the header, through the whole ceremony, and nobody else', () => {
		for (const phase of [...AWARDS_PHASES, 'encore']) {
			for (const watching of [false, true]) {
				const header = headerOf(draw(snapshotOf(phase, { you: ANA, watching })));
				expect(buttonsOf(header), `${phase} ${watching}`).toEqual([kit('kit.endGame')]);
			}
			expect(buttonsOf(headerOf(draw(snapshotOf(phase)))), phase).toEqual([]);
		}
	});

	it('gives the host who’s seated “Next” under the title card and each award, never at the table', () => {
		for (const t of Object.values(LANGUAGES)) {
			const host = (phase: string) =>
				draw(snapshotOf(phase, { you: ANA }), t, VIEWS.award.revealAt);
			expect(nextOf(host('intro'), t)).toBe(t('next'));
			expect(nextOf(host('award'), t)).toBe(t('next'));
			expect(nextOf(host('table'), t)).toBeUndefined();
			expect(nextOf(host('encore'), t)).toBeUndefined();
			for (const phase of AWARDS_PHASES) {
				expect(nextOf(draw(snapshotOf(phase), t), t), phase).toBeUndefined();
				const watching = draw(snapshotOf(phase, { you: ANA, watching: true }), t);
				expect(nextOf(watching, t), phase).toBeUndefined();
			}
		}
	});

	it('keeps “Next” within reach but waiting through an award’s drumroll, and while the room opens again', () => {
		const award = (now: number | null, live = true) =>
			nextOf(draw(snapshotOf('award', { you: ANA, live }), LANGUAGES.en, now));
		expect(award(VIEWS.award.shownAt)).toBe(`${en.next} (waiting)`);
		expect(award(VIEWS.award.revealAt - 1)).toBe(`${en.next} (waiting)`);
		expect(award(null)).toBe(`${en.next} (waiting)`);
		expect(award(VIEWS.award.revealAt)).toBe(en.next);
		expect(award(VIEWS.award.revealAt, false)).toBe(`${en.next} (waiting)`);
		const intro = (live: boolean) =>
			nextOf(draw(snapshotOf('intro', { you: ANA, live }), LANGUAGES.en, VIEWS.intro.shownAt));
		expect(intro(true)).toBe(en.next);
		expect(intro(false)).toBe(`${en.next} (waiting)`);
	});

	it('opens the title card with the trophy and its title, in each language', () => {
		for (const t of Object.values(LANGUAGES)) {
			const html = draw(snapshotOf('intro'), t);
			expect(html).toContain('class="trophy');
			expect(html).toContain(`d="${ICONS.trophy.d}"`);
			expect(html).toContain(t('introTitle'));
			expect(html).not.toContain(t('unknown'));
		}
	});

	it('says how many games the night played and for how long, from the view and the server’s clock', () => {
		const since = VIEWS.intro.since;
		for (const t of Object.values(LANGUAGES)) {
			const at = (view: object, now: number | null) =>
				draw(snapshotOf('intro', { view: { ...VIEWS.intro, ...view } }), t, now);
			expect(at({}, since + 72 * MINUTE)).toContain(
				t('introSummary', { games: 7, time: t('durationHours', { h: 1, m: 12 }) }),
			);
			expect(at({ played: 12 }, since + 59 * MINUTE)).toContain(
				t('introSummary', { games: 12, time: t('durationMinutes', { m: 59 }) }),
			);
			expect(at({ played: 1, since: 5 * MINUTE }, 65 * MINUTE)).toContain(
				t('introSummaryOne', { time: t('durationHours', { h: 1, m: 0 }) }),
			);
			expect(at({}, null)).toContain(
				t('introSummary', { games: 7, time: t('durationMinutes', { m: 0 }) }),
			);
		}
		expect(draw(snapshotOf('intro'), LANGUAGES.en, since + 72 * MINUTE)).toContain(
			'7 games in 1 h 12 min',
		);
	});

	it('says there are no awards this time only where the ceremony has none', () => {
		for (const t of Object.values(LANGUAGES)) {
			const none = { ...VIEWS.intro, total: 0 };
			expect(draw(snapshotOf('intro', { view: none }), t)).toContain(t('introNone'));
			expect(draw(snapshotOf('intro'), t)).not.toContain(t('introNone'));
		}
	});

	it('says the award’s place among them from the view', () => {
		for (const t of Object.values(LANGUAGES)) {
			expect(draw(snapshotOf('award'), t)).toContain(
				t('awardOf', { n: VIEWS.award.index + 1, total: VIEWS.award.total }),
			);
			const first = { ...VIEWS.award, index: 0, total: 3 };
			expect(draw(snapshotOf('award', { view: first }), t)).toContain(
				t('awardOf', { n: 1, total: 3 }),
			);
			expect(draw(snapshotOf('table'), t)).toContain(t('tableTitle'));
		}
		expect(draw(snapshotOf('award'))).toContain('Award 4 of 8');
	});

	it('ends on the night’s table, with “Back to the lobby” for the host who’s seated alone', () => {
		const back = kit('kit.toLobby');
		for (const t of Object.values(LANGUAGES)) {
			const html = draw(snapshotOf('table', { you: ANA }), t);
			const rows = [...html.matchAll(/<span class="place[^"]*">([^<]*)<\/span>/g)].map(
				([, place]) => place,
			);
			expect(rows).toEqual(['1.', '2.']);
			expect(html).toContain(t('points', { count: VIEWS.table.table[0].points }));
			expect(html).toContain(t('tableAwardsOf', { name: 'Caro' }));
			expect(buttonsOf(html)).toContain(back);
			expect(buttonsOf(html)).not.toContain(t('next'));
			// The refusal's line comes after it, at the foot.
			expect(html.indexOf('class="back')).toBeLessThan(html.lastIndexOf('role="alert"'));
		}
		expect(buttonsOf(draw(snapshotOf('table')))).not.toContain(back);
		expect(buttonsOf(draw(snapshotOf('table', { you: ANA, watching: true })))).not.toContain(back);
	});

	it('says a phase it doesn’t know doesn’t show in this version, and the ceremony goes on', () => {
		for (const t of Object.values(LANGUAGES)) {
			const html = draw(snapshotOf('encore'), t);
			expect(html).toContain(t('unknown'));
			expect(titleOf(html)).toBe(t('title'));
		}
		expect(draw(snapshotOf('award', { view: VIEWS.intro }))).toContain(en.unknown);
	});

	it('says while the room opens again, and ends nothing meanwhile', () => {
		expect(draw(snapshotOf('intro', { live: false }))).toContain(kit('kit.reconnecting'));
		expect(draw(snapshotOf('intro'))).not.toContain(kit('kit.reconnecting'));
		const header = headerOf(draw(snapshotOf('intro', { you: ANA, live: false })));
		expect(buttonsOf(header)).toEqual([`${kit('kit.endGame')} (off)`]);
	});
});

describe('the audience’s top', () => {
	const TOP = [{ id: 'p-zoe', name: 'Zoe', points: 120 }];
	/** The game's end, with the room's audience whose top is `top`. */
	const withTop = (top: typeof TOP): GameSnapshot => ({
		...snapshotOf('table'),
		crowd: { count: 2, top, last: null },
	});

	it('shows under the game’s end where it has anyone, after the ranking', () => {
		const html = draw(withTop(TOP));
		expect(html).toMatch(/<div class="audience[^"]*">[\s\S]*?>Zoe<[\s\S]*?>120</);
		expect(html.indexOf('class="rows')).toBeLessThan(html.indexOf('class="audience'));
	});

	it('shows nothing where it has nobody, or where the screen knows nothing of the audience', () => {
		expect(draw(withTop([]))).not.toContain('class="audience');
		expect(draw(snapshotOf('table'))).not.toContain('class="audience');
	});
});
