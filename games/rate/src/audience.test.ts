// Rate drawn to HTML for someone in the audience, in English and Spanish, as the production client
// plays its seat: one more guesser, with no number and no but, who waits through the writing and
// guesses each but as a player does; named as theirs, "The audience (you)", on its reveal's tile
// and in the rankings, with its crowd; and never asked to say it's ready. Nothing of a number shows
// in the audience before its reveal makes it public, even where a private view came.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type RatePhase } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	audienceOf,
	BETO,
	contextOf,
	kit,
	NUMBER,
	PRIVATE,
	seatedView,
	snapshotOf,
	translatorOf,
	VIEWS,
} from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = [
	['English', translatorOf(en)],
	['Spanish', translatorOf(es)],
] as const;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en> = translatorOf(en)): string =>
	render(Game, { props: { context: contextOf(room, t) } }).body.replace(/<!--.*?-->/g, '');

/** A text as the HTML escapes it. */
const escaped = (text: string): string =>
	text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Each number to guess drawn, and whether it can be pressed. */
const numbersOf = (html: string): { value: number; enabled: boolean }[] =>
	[
		...html.matchAll(
			/<button([^>]*class="guess[^"]*"[^>]*)>(\d+)(?:<span class="ring[^>]*><\/span>)?<\/button>/g,
		),
	].map(([, tag, value]) => ({ value: Number(value), enabled: !/\sdisabled/.test(tag ?? '') }));

/** The player's own, from their private view: their number, their but and their idea. */
const ownWords = (t: GameTranslate<typeof en>): string[] => [
	t('writing.number'),
	t('rating.own', { number: NUMBER }),
	PRIVATE.writing().but,
	PRIVATE.writing().idea,
];

/** The audience's seat's guess of the but on screen, 9, exact, in its reveal. */
const revealed = (): object => {
	const view = seatedView('reveal') as typeof VIEWS.reveal;
	return {
		...view,
		rated: view.rated.map((but) =>
			but.id === view.current.id
				? {
						...but,
						guesses: { ...but.guesses, [AUDIENCE_SEAT]: 9 },
						points: { ...but.points, [AUDIENCE_SEAT]: 3 },
					}
				: but,
		),
	};
};

describe('Rate in the audience', () => {
	it('waits through the writing under the round’s card, with no number, field or idea', () => {
		for (const [language, t] of LANGUAGES) {
			const html = draw(audienceOf('writing'), t);
			expect(html, language).toMatch(
				new RegExp(`class="wait[^"]*"[\\s\\S]*?${escaped(t('audience.writing'))}`),
			);
			expect(html.indexOf(escaped(VIEWS.writing.prompt)), language).toBeLessThan(
				html.indexOf(escaped(t('audience.writing'))),
			);
			expect(html, language).not.toContain('<input');
			expect(html, language).not.toContain(t('writing.send'));
			expect(html, language).not.toContain(t('writing.number'));
			expect(html, language).not.toContain(escaped(t('watching')));
		}
	});

	it('guesses each but as a player does, any of the numbers', () => {
		for (const [language, t] of LANGUAGES) {
			const html = draw(audienceOf('rating'), t);
			expect(numbersOf(html), language).toEqual(
				[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((value) => ({ value, enabled: true })),
			);
			expect(html, language).not.toContain(escaped(t('watching')));
			expect(html, language).toContain(t('rating.count', { guessed: 1, guessers: 3 }));
		}
	});

	it('watches until the view seats the audience, with nothing to write or guess', () => {
		for (const [language, t] of LANGUAGES) {
			for (const phase of ['writing', 'rating'] as const) {
				const html = draw(audienceOf(phase, { view: VIEWS[phase] }), t);
				expect(html, `${language} ${phase}`).toContain(escaped(t('watching')));
				expect(html, `${language} ${phase}`).not.toContain(escaped(t('audience.writing')));
				expect(numbersOf(html), `${language} ${phase}`).toEqual([]);
			}
		}
	});

	it('shows nothing of a number before its reveal, even where a private view came', () => {
		const owns: readonly [RatePhase, unknown][] = [
			['writing', PRIVATE.writing()],
			['rating', PRIVATE.rating()],
			['rating', { ...PRIVATE.rating(), own: true }],
		];
		for (const [language, t] of LANGUAGES) {
			for (const [phase, own] of owns) {
				const html = draw(audienceOf(phase, { own }), t);
				for (const words of ownWords(t)) {
					expect(html, `${language} ${phase}`).not.toContain(escaped(words));
				}
			}
		}
	});

	it('names the audience’s seat as theirs on its reveal’s tile, with its crowd', () => {
		const html = draw(audienceOf('reveal', { view: revealed() }));
		expect(html).toMatch(
			new RegExp(
				`class="tile mine[^"]*"[^>]*>[\\s\\S]*?class="crowd[\\s\\S]*?${kit('kit.you', { name: kit('scoreboard.audience') })}`,
			),
		);
		// As everyone else sees it.
		const member = draw(snapshotOf('reveal', { view: revealed() }));
		expect(member).toMatch(
			new RegExp(`class="crowd[\\s\\S]*?class="name[^"]*">${kit('scoreboard.audience')}<`),
		);
		expect(member).toContain(`>${en.you}<`);
	});

	it('names the seat whole on its own tile, which alone may take two lines, in each language', () => {
		const theirs = kit('kit.you', { name: kit('scoreboard.audience') });
		for (const [language, t] of LANGUAGES) {
			const html = draw(audienceOf('reveal', { view: revealed() }), t);
			expect(html, language).toMatch(new RegExp(`<span class="name whole[^"]*">${theirs}</span>`));
			expect(html.match(/class="name whole/g), language).toHaveLength(1);
			// Everyone else's tiles keep their one line, the seat's included.
			const member = draw(snapshotOf('reveal', { view: revealed() }), t);
			expect(member, language).not.toContain('class="name whole');
		}
	});

	it('ranks the seat at the round’s result with its crowd, and never asks the audience for Ready', () => {
		const t = translatorOf(en);
		const html = draw(audienceOf('round_result'), t);
		expect(html).toContain(kit('kit.you', { name: kit('scoreboard.audience') }));
		expect(html).toMatch(/class="ranked[\s\S]*class="crowd/);
		expect(html).not.toContain('class="ready');
		const member = draw(snapshotOf('round_result', { view: seatedView('round_result') }), t);
		expect(member).toContain(t('result.ready', { ready: 1, total: 4 }));
	});

	it('ranks the seat as theirs at the game’s end', () => {
		const html = draw(audienceOf('game_over'));
		expect(html).toMatch(
			new RegExp(`class="rows[\\s\\S]*${kit('kit.you', { name: kit('scoreboard.audience') })}`),
		);
	});

	it('plays alike as a round of a match', () => {
		const t = translatorOf(en);
		const round = (phase: RatePhase): GameSnapshot => ({ ...audienceOf(phase), asRound: true });
		expect(draw(round('writing'), t)).toContain(escaped(t('audience.writing')));
		expect(numbersOf(draw(round('rating'), t)).filter(({ enabled }) => enabled)).toHaveLength(10);
	});
});

// Beto's own screen keeps what a member has, with the audience seated.
describe('a member’s screen, with the audience seated', () => {
	it('keeps their number, their field and their guess', () => {
		const t = translatorOf(en);
		const writing = draw(
			snapshotOf('writing', { view: seatedView('writing'), own: PRIVATE.writing() }),
			t,
		);
		expect(writing).toContain(t('writing.number'));
		expect(writing).not.toContain(escaped(t('audience.writing')));
		const rating = draw(
			snapshotOf('rating', { view: seatedView('rating'), own: PRIVATE.rating() }),
			t,
		);
		expect(numbersOf(rating).filter(({ enabled }) => enabled)).toHaveLength(10);
		expect(BETO).not.toBe(AUDIENCE_SEAT);
	});
});

describe('the header’s points chip, in the audience', () => {
	/** What the chip reads. */
	const chipOf = (html: string): string =>
		(/<span class="label[^"]*">([\s\S]*?)<\/span>\s*<\/button>/.exec(html)?.[1] ?? '')
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim();

	it('reads “Points” until the seat scores, then the seat’s total', () => {
		for (const [language, t] of LANGUAGES) {
			const none = {
				...seatedView('rating'),
				scores: { ...VIEWS.rating.scores, [AUDIENCE_SEAT]: 0 },
			};
			for (const view of [none, VIEWS.rating]) {
				expect(chipOf(draw(audienceOf('rating', { view }), t)), language).toBe(kit('kit.scores'));
			}
			expect(chipOf(draw(audienceOf('rating'), t)), language).toBe(t('points', { count: 2 }));
		}
	});
});
