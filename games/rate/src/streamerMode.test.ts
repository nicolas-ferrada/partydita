// Rate in streamer mode, drawn to HTML in English and Spanish as it first shows: the player's secret
// number only in the secret card, face down, which holds nothing of it while it's down, as they
// write, rate and see each but revealed; where the writing showed it, a line that says so, and on
// their own but, its panel without it. Out of streamer mode, no secret card, and the number where it
// always was.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	audienceOf,
	contextOf,
	kit,
	NUMBER,
	PRIVATE,
	snapshotOf,
	translatorOf,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = [
	['English', translatorOf(en)],
	['Spanish', translatorOf(es)],
] as const;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en>): string =>
	render(Game, { props: { context: contextOf(room, t) } }).body.replace(/<!--.*?-->/g, '');

/** Each run of text between the markup's tags, trimmed. */
const textsOf = (html: string): string[] =>
	html
		.split(/<[^>]+>/)
		.map((text) => text.trim())
		.filter((text) => text !== '');

/** Beto's screen in `phase`, in streamer mode. */
const streaming = (
	phase: 'writing' | 'rating' | 'reveal' | 'round_result',
	extra: Parameters<typeof snapshotOf>[1] = {},
): GameSnapshot => ({ ...snapshotOf(phase, extra), streamerMode: true });

/** The secret card, face down, as game-kit draws it. */
const FACE_DOWN = /<button type="button" class="face down svelte-[\w-]+" aria-pressed="false">/;

/** The numbers to guess, as buttons. */
const GUESS = /<button[^>]*class="guess/;

/** Beto's own but on screen, which he can't guess. */
const OWN_BUT = { ...PRIVATE.rating(), own: true, rating: null };

/** Every text that would say the player's number. */
const sayingIt = (t: GameTranslate<typeof en>): string[] => [
	`>${NUMBER}</strong>`,
	t('tip.write', { number: NUMBER }),
	t('rating.own', { number: NUMBER }),
];

describe('Rate in streamer mode', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('writes with the number only in the secret card, face down, and a line where it showed', () => {
			const html = draw(streaming('writing', { own: PRIVATE.writing() }), t);
			expect(html).toMatch(FACE_DOWN);
			expect(html).toContain(kit('kit.secretDown'));
			expect(html).toContain(t('writing.inCard'));
			for (const words of sayingIt(t)) expect(html).not.toContain(words);
			expect(textsOf(html)).not.toContain(String(NUMBER));
			// The writing goes on as ever: the field, Send and the idea.
			expect(html).toContain('<input');
			expect(html).toContain(t('writing.send'));
			expect(html).toContain(PRIVATE.writing().idea);
		});

		it('rates the others’ buts with the numbers to guess, the number only in the card', () => {
			const html = draw(streaming('rating', { own: PRIVATE.rating() }), t);
			expect(html).toMatch(FACE_DOWN);
			expect(html).toMatch(GUESS);
			for (const words of sayingIt(t)) expect(html).not.toContain(words);
		});

		it('says the player’s own but is theirs without the number, which only the card holds', () => {
			const html = draw(streaming('rating', { own: OWN_BUT }), t);
			expect(html).toMatch(FACE_DOWN);
			expect(html).toContain(t('rating.ownInCard'));
			for (const words of sayingIt(t)) expect(html).not.toContain(words);
			expect(textsOf(html)).not.toContain(String(NUMBER));
		});

		it('keeps the card through each but’s reveal, face down', () => {
			const html = draw(streaming('reveal', { own: PRIVATE.reveal() }), t);
			expect(html).toMatch(FACE_DOWN);
		});

		it('draws no secret card for one who watches, nor for the audience, nor after the round', () => {
			for (const phase of ['writing', 'rating', 'reveal'] as const) {
				const watching = streaming(phase, { you: ZOE, watching: true, own: PRIVATE.spectator() });
				const audience = { ...audienceOf(phase), streamerMode: true };
				for (const room of [watching, audience]) {
					const html = draw(room, t);
					expect(html, phase).not.toMatch(FACE_DOWN);
					expect(html, phase).not.toContain(t('writing.inCard'));
				}
			}
			expect(draw(streaming('round_result', { own: PRIVATE.over() }), t)).not.toMatch(FACE_DOWN);
		});
	});
});

describe('Rate out of streamer mode', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('shows the player’s number in the writing, as before, with no secret card', () => {
			const left = snapshotOf('writing', { own: PRIVATE.writing() });
			for (const room of [left, { ...left, streamerMode: false }]) {
				const html = draw(room, t);
				expect(html).toContain(`>${NUMBER}</strong>`);
				expect(html).not.toMatch(FACE_DOWN);
				expect(html).not.toContain(t('writing.inCard'));
			}
		});

		it('shows the player’s number on their own but, as before, with no secret card', () => {
			const html = draw(snapshotOf('rating', { own: OWN_BUT }), t);
			expect(html).toContain(t('rating.own', { number: NUMBER }));
			expect(html).not.toMatch(FACE_DOWN);
		});
	});
});
