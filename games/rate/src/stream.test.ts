// Rate on a stream page, drawn to HTML in English and Spanish as the streamer plays it, with no
// private view: "Hidden on stream", full size, where the writing would show their number, their but
// and its ideas, and where the rating would show their numbers to guess, their guess, or that the
// but is theirs, with their number; nothing of any of them even where a private view came, and how
// many wrote or guessed as everyone sees it. Off a stream page, each draws as before.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { contextOf, kit, NUMBER, PRIVATE, snapshotOf, translatorOf, ZOE } from './fixtures';
import Game from './Game.svelte';
import { ratingPartOf } from './rating';
import { screenOf } from './screen';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = [
	['English', translatorOf(en)],
	['Spanish', translatorOf(es)],
] as const;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en>): string =>
	render(Game, { props: { context: contextOf(room, t) } }).body.replace(/<!--.*?-->/g, '');

/** Beto's screen in `phase`, on a stream page or off it. */
const roomOf = (
	phase: 'writing' | 'rating',
	onStream: boolean,
	extra: Parameters<typeof snapshotOf>[1] = {},
): GameSnapshot => ({ ...snapshotOf(phase, extra), onStream });

/** Each "Hidden on stream" drawn, by its size. */
const coversIn = (html: string): ('full' | 'compact')[] =>
	[...html.matchAll(/class="hidden( compact)? svelte-[\w-]+"/g)].map(([, compact]) =>
		compact ? 'compact' : 'full',
	);

/** The numbers to guess, as buttons. */
const GUESS = /<button[^>]*class="guess/;

/** What the player's writing would show: their number, their but, its idea, the field and Send. */
const writingOf = (t: GameTranslate<typeof en>): string[] => [
	t('writing.number'),
	`>${NUMBER}</strong>`,
	PRIVATE.writing().but,
	PRIVATE.writing().idea,
	t('writing.send'),
	t('writing.change'),
	'<input',
];

describe('Rate on a stream page', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('covers the writing with "Hidden on stream", over how many wrote, and nothing of it', () => {
			for (const own of [null, PRIVATE.writing()]) {
				const html = draw(roomOf('writing', true, { own }), t);
				expect(coversIn(html)).toEqual(['full']);
				for (const words of writingOf(t)) expect(html).not.toContain(words);
				expect(html).not.toContain(t('watching'));
				expect(html).toMatch(
					new RegExp(
						`${kit('kit.hiddenOnStream')}[\\s\\S]*?${t('writing.progress', { ready: 2, total: 4 })}`,
					),
				);
			}
		});

		it('covers the rating with "Hidden on stream", over how many guessed, and nothing of it', () => {
			for (const own of [
				null,
				PRIVATE.rating(),
				{ ...PRIVATE.rating(), own: true, rating: null },
			]) {
				const html = draw(roomOf('rating', true, { own }), t);
				expect(coversIn(html)).toEqual(['full']);
				expect(html).not.toMatch(GUESS);
				expect(html).not.toContain(t('rating.own', { number: NUMBER }));
				expect(html).not.toContain(t('watching'));
				expect(html).toContain(t('rating.count', { guessed: 1, guessers: 3 }));
			}
		});

		it('tells a streamer who watches this round so, with nothing covered', () => {
			for (const phase of ['writing', 'rating'] as const) {
				const html = draw(roomOf(phase, true, { you: ZOE, watching: true }), t);
				expect(html, phase).toContain(t('watching'));
				expect(coversIn(html), phase).toEqual([]);
			}
		});
	});

	it('says what the rating shows is hidden, unless the player watches', () => {
		const partOf = (extra: Parameters<typeof snapshotOf>[1], onStream = true) =>
			ratingPartOf(screenOf(roomOf('rating', onStream, extra)));
		expect(partOf({ own: null })).toBe('hidden');
		expect(partOf({ own: PRIVATE.rating() })).toBe('hidden');
		expect(partOf({ own: null, watching: true })).toBe('watching');
		expect(partOf({ own: PRIVATE.rating() }, false)).toBe('guess');
	});
});

describe('Rate off a stream page', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('shows the player’s number, field and idea in the writing, as before', () => {
			const left = snapshotOf('writing', { own: PRIVATE.writing() });
			for (const room of [left, { ...left, onStream: false }]) {
				const html = draw(room, t);
				expect(html).toContain(`>${NUMBER}</strong>`);
				expect(html).toContain(PRIVATE.writing().idea);
				expect(html).toContain('<input');
				expect(coversIn(html)).toEqual([]);
			}
		});

		it('shows the numbers to guess, or the player’s own but, in the rating, as before', () => {
			const guess = draw(roomOf('rating', false, { own: PRIVATE.rating() }), t);
			expect(guess).toMatch(GUESS);
			expect(coversIn(guess)).toEqual([]);
			const own = { ...PRIVATE.rating(), own: true, rating: null };
			const author = draw(roomOf('rating', false, { own }), t);
			expect(author).toContain(t('rating.own', { number: NUMBER }));
			expect(coversIn(author)).toEqual([]);
		});
	});
});
