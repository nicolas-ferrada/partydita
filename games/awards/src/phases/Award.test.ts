// One award drawn to HTML, as the production client's, in English and Spanish: its place in the
// header's chip, its icon in its color, its game, its title and the drumroll's line until the view's
// reveal on the server's clock; then the card ringed in its color under confetti, its winners with
// their faces and names, the quote of an award that quotes, and its line, which a screen reader
// hears.
import type { GameSnapshot, OtherGames } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	CARO,
	contextOf,
	DANI,
	gamesIn,
	kit,
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
} from '../fixtures';
import Game from '../Game.svelte';
import { AWARD_ICONS } from '../icons';
import { en } from '../texts/en';
import { es } from '../texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
type Language = keyof typeof LANGUAGES;

const SHOWN = VIEWS.award.shownAt;
const REVEAL = VIEWS.award.revealAt;
const ZOE = 'p-zoe';

/** The award on screen, changed by `award`, and its view by `view`, on Beto's screen unless told. */
const awardOf = (
	award: object = {},
	view: object = {},
	room: Parameters<typeof snapshotOf>[1] = {},
): GameSnapshot =>
	snapshotOf('award', {
		view: { ...VIEWS.award, ...view, award: { ...VIEWS.award.award, ...award } },
		...room,
	});

/** The screen's HTML in `language`, with the server's clock at `now`, without Svelte's markers. */
const draw = (
	room: GameSnapshot,
	now: number | null,
	language: Language = 'en',
	/** The other games by name, or null for none. */
	games: OtherGames | null = gamesIn(language),
): string =>
	render(Game, {
		props: { context: contextOf(room, LANGUAGES[language], now, games ?? undefined) },
	}).body.replace(/<!--.*?-->/g, '');

/** `html` without what screen readers skip, as a face's initial. */
function heard(html: string): string {
	const hidden = /<(\w+)[^>]*aria-hidden="true"[^>]*>[^<]*<\/\1>/g;
	let left = html;
	while (hidden.test(left)) left = left.replace(hidden, '');
	return left;
}

/** What a screen reader hears change as the award reveals its winners. */
const statusOf = (html: string): string =>
	heard(/<div class="who[^"]*" role="status">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** Each winner's name, as it reads. */
const winnersOf = (html: string): string[] =>
	[...html.matchAll(/<span class="name[^"]*">([^<]*)<\/span>/g)].map(([, name]) =>
		(name ?? '').trim(),
	);

/** Each winner's face, as drawn: faint or not, and the initial it shows, if any. */
const facesOf = (html: string): { faint: boolean; initial: string | null }[] =>
	[...html.matchAll(/<li class="winner[^"]*">([\s\S]*?)<\/li>/g)].map(([, winner = '']) => ({
		faint: /<span class="face[^"]*\baway\b/.test(winner),
		initial: /data-initial="([^"]*)"/.exec(winner)?.[1] ?? null,
	}));

/** The card's panel's classes. */
const panelOf = (html: string): string[] =>
	(/<div class="(panel[^"]*)">/.exec(html)?.[1] ?? '')
		.split(/\s+/)
		.filter((name) => !name.startsWith('svelte-'));

/** The icon's look: its color and its shape. */
const iconOf = (html: string): { teases: boolean; d: string } => {
	const found = /<div class="icon([^"]*)">[\s\S]*?<path d="([^"]*)"/.exec(html);
	return { teases: /\bteases\b/.test(found?.[1] ?? ''), d: found?.[2] ?? '' };
};

/** A text of the card, as it reads. */
const textOf = (html: string, name: string): string | undefined => {
	const found = new RegExp(`<(?:p|h3) class="${name}[^"]*">([^<]*)</(?:p|h3)>`).exec(html);
	return found?.[1]?.trim();
};

const confetti = (html: string): boolean => html.includes('class="confetti');

/** The award's place among the ceremony's, as the header's chip reads, for whoever isn't hosting. */
const placeOf = (html: string): string | undefined =>
	/<header[^>]*>[\s\S]*?<span class="round[^"]*">([^<]*)<\/span>[\s\S]*?<\/header>/
		.exec(html)?.[1]
		?.trim();

describe('an award', () => {
	it('opens on its place among the ceremony’s, its icon in gold, its game and its title', () => {
		for (const language of ['en', 'es'] as const) {
			const t = LANGUAGES[language];
			const html = draw(awardOf(), SHOWN, language);
			expect(placeOf(html), language).toBe(t('awardOf', { n: 4, total: 8 }));
			expect(iconOf(html), language).toEqual({ teases: false, d: AWARD_ICONS.telepath.d });
			expect(textOf(html, 'game'), language).toBe(gamesIn(language).name('rate'));
			expect(textOf(html, 'title'), language).toBe(t('award.telepath'));
		}
		const html = draw(awardOf(), SHOWN);
		expect(placeOf(html)).toBe('Award 4 of 8');
		expect(textOf(html, 'game')).toBe('Rate');
		expect(textOf(html, 'title')).toBe('Mind Reader');
	});

	it('says who it goes to only once the view reveals it, on the server’s clock', () => {
		for (const language of ['en', 'es'] as const) {
			const t = LANGUAGES[language];
			for (const now of [SHOWN, SHOWN + 1_300, REVEAL - 1, null]) {
				const html = draw(awardOf(), now, language);
				const at = `${language} ${now}`;
				expect(statusOf(html), at).toBe(t('drumroll'));
				expect(winnersOf(html), at).toEqual([]);
				expect(html, at).not.toContain(t('award.telepath.line', { n: 4 }));
				expect(panelOf(html), at).not.toContain('highlight');
				expect(confetti(html), at).toBe(false);
			}
		}
		expect(statusOf(draw(awardOf(), SHOWN))).toBe('And the award goes to…');
	});

	it('reveals its winners at the view’s reveal, ringed in gold under confetti, with its line', () => {
		for (const language of ['en', 'es'] as const) {
			const t = LANGUAGES[language];
			const html = draw(awardOf(), REVEAL, language);
			expect(winnersOf(html), language).toEqual(['Caro']);
			expect(facesOf(html), language).toEqual([{ faint: false, initial: 'C' }]);
			expect(textOf(html, 'line'), language).toBe(t('award.telepath.line', { n: 4 }));
			expect(html, language).not.toContain(t('drumroll'));
			expect(panelOf(html), language).toEqual(['panel', 'highlight', 'yellow']);
			expect(confetti(html), language).toBe(true);
			// Who takes it, and its line, as a screen reader hears it.
			expect(statusOf(html), language).toBe(`Caro ${t('award.telepath.line', { n: 4 })}`);
		}
		expect(statusOf(draw(awardOf(), REVEAL))).toBe('Caro Guessed the exact number 4 times');
	});

	it('shows the winners at once to a screen that comes in after the reveal', () => {
		const html = draw(awardOf(), REVEAL + 3_000);
		expect(winnersOf(html)).toEqual(['Caro']);
		expect(panelOf(html)).toEqual(['panel', 'highlight', 'yellow']);
	});

	it('rings an award that teases, and its icon, in pink', () => {
		for (const language of ['en', 'es'] as const) {
			const voided = { id: 'voided', game: 'tutti_frutti', value: 4 };
			const before = draw(awardOf(voided), SHOWN, language);
			expect(iconOf(before), language).toEqual({ teases: true, d: AWARD_ICONS.voided.d });
			const after = draw(awardOf(voided), REVEAL, language);
			expect(panelOf(after), language).toEqual(['panel', 'highlight']);
		}
	});

	it('says “(you)” for the player among the winners, and names three, long names whole', () => {
		const long = 'Bartholomew Maximilian Z';
		const seats = SEATS.map((seat) => (seat.id === DANI ? { ...seat, name: long } : seat));
		for (const language of ['en', 'es'] as const) {
			const room = { ...awardOf({ winners: [ANA, BETO, DANI] }), seats };
			expect(winnersOf(draw(room, REVEAL, language)), language).toEqual([
				'Ana',
				kit('kit.you', { name: 'Beto' }),
				long,
			]);
		}
	});

	it('names one who left by the name the ceremony kept, with a faint face, and the audience as such', () => {
		for (const language of ['en', 'es'] as const) {
			const names = { ...VIEWS.award.names, [ZOE]: 'Zoe', [AUDIENCE_SEAT]: AUDIENCE_SEAT };
			const left = awardOf({ winners: [ZOE] }, { names });
			const html = draw(left, REVEAL, language);
			expect(winnersOf(html), language).toEqual(['Zoe']);
			expect(facesOf(html), language).toEqual([{ faint: true, initial: 'Z' }]);
			const audience = draw(
				awardOf({ id: 'mvp', game: null, winners: [AUDIENCE_SEAT, CARO], value: 52 }, { names }),
				REVEAL,
				language,
			);
			expect(winnersOf(audience), language).toEqual([kit('scoreboard.audience'), 'Caro']);
		}
	});

	it('quotes what an award that quotes says was written, and where, over its line', () => {
		const disputed = {
			id: 'disputed',
			game: 'tutti_frutti',
			value: 3,
			text: 'Rhinoceros',
			context: 'Animals · R',
		};
		for (const language of ['en', 'es'] as const) {
			const t = LANGUAGES[language];
			const html = draw(awardOf(disputed), REVEAL, language);
			const quote = t('quote', { text: 'Rhinoceros', context: 'Animals · R' });
			expect(textOf(html, 'quote'), language).toBe(quote);
			expect(statusOf(html), language).toBe(`Caro ${quote} ${t('award.disputed.line', { n: 3 })}`);
			expect(textOf(draw(awardOf(disputed), SHOWN, language), 'quote'), language).toBeUndefined();
			expect(textOf(draw(awardOf(), REVEAL, language), 'quote'), language).toBeUndefined();
		}
		expect(textOf(draw(awardOf(disputed), REVEAL), 'quote')).toBe('“Rhinoceros” · Animals · R');
	});

	it('says the fastest answer’s seconds with one decimal, in the language’s format', () => {
		const fastest = { id: 'fastest', game: 'quiz', value: 1_234 };
		expect(textOf(draw(awardOf(fastest), REVEAL), 'line')).toBe('Got it right in 1.2 seconds');
		expect(textOf(draw(awardOf(fastest), REVEAL, 'es'), 'line')).toBe(
			LANGUAGES.es('award.fastest.line', { whole: 1, tenth: 2 }),
		);
		expect(textOf(draw(awardOf(fastest), REVEAL, 'es'), 'line')).toContain('1,2');
	});

	it('says the night’s own awards are about the night, the MVP’s with the trophy', () => {
		for (const language of ['en', 'es'] as const) {
			const t = LANGUAGES[language];
			const mvp = { id: 'mvp', game: null, winners: [ANA], value: 52 };
			const html = draw(awardOf(mvp), REVEAL, language);
			expect(textOf(html, 'game'), language).toBe(t('night'));
			expect(textOf(html, 'title'), language).toBe(t('award.mvp'));
			expect(iconOf(html), language).toEqual({ teases: false, d: AWARD_ICONS.mvp.d });
			expect(textOf(html, 'line'), language).toBe(t('award.mvp.line', { n: 52 }));
		}
		const html = draw(awardOf({ id: 'mvp', game: null, winners: [ANA], value: 52 }), REVEAL);
		expect(textOf(html, 'line')).toBe('52 points all night');
	});

	it('shows an award or a game this version doesn’t know generically', () => {
		for (const language of ['en', 'es'] as const) {
			const t = LANGUAGES[language];
			const newer = { id: 'karaoke_star', game: 'karaoke', value: 12 };
			const html = draw(awardOf(newer), REVEAL, language);
			expect(textOf(html, 'game'), language).toBe(t('anotherGame'));
			expect(textOf(html, 'title'), language).toBe(t('award.new'));
			expect(textOf(html, 'line'), language).toBe(t('award.new.line', { n: 12 }));
			expect(winnersOf(html), language).toEqual(['Caro']);
			// Without the other games' names, a game is one this version doesn't know.
			const named = draw(awardOf(), REVEAL, language, null);
			expect(textOf(named, 'game'), language).toBe(t('anotherGame'));
		}
		expect(textOf(draw(awardOf({ id: 'karaoke_star', game: 'karaoke' }), SHOWN), 'title')).toBe(
			'A new award',
		);
	});

	it('every number on it is the view’s', () => {
		const html = draw(awardOf({ value: 9 }, { index: 0, total: 3 }), REVEAL);
		expect(placeOf(html)).toBe('Award 1 of 3');
		expect(textOf(html, 'line')).toBe('Guessed the exact number 9 times');
	});
});
