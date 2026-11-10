// The Impostor in streamer mode, drawn to HTML in English and Spanish as it first shows: the
// player's role and word only in the secret card, face down, which holds nothing of them while it's
// down, and in the card's place a line that says so, the same for either role, so that the screen
// tells nothing of which they are. Out of streamer mode, no secret card, and the card where it
// always was.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { HIDE_WORD_MODES, type HideWordMode, type ImpostorPhase } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	audienceOf,
	contextOf,
	kit,
	PRIVATE,
	SEATED_PHASES,
	snapshotOf,
	translatorOf,
	VIEWS,
	WORD,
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

/** Beto's screen in `phase`, in streamer mode. */
const streaming = (
	phase: ImpostorPhase,
	extra: Parameters<typeof snapshotOf>[1] = {},
): GameSnapshot => ({ ...snapshotOf(phase, extra), streamerMode: true });

/** The secret card, face down, as game-kit draws it. */
const FACE_DOWN = /<button type="button" class="face down svelte-[\w-]+" aria-pressed="false">/;

/** Each run of text between the markup's tags, trimmed. */
const textsOf = (html: string): string[] =>
	html
		.split(/<[^>]+>/)
		.map((text) => text.trim())
		.filter((text) => text !== '');

/**
 * Everything of the player's card in `t`'s words, as it would show in `phase`: the word, but where
 * the impostor's guess shows it among its options to everyone, the role and the card's own lines.
 */
const cardWords = (t: GameTranslate<typeof en>, phase: ImpostorPhase): string[] => [
	...(phase === 'impostor_guess' ? [] : [WORD]),
	t('card.word'),
	t('card.impostor'),
	t('card.civilianHint'),
	t('card.impostorHint'),
	t('card.tapToSee'),
	t('card.tapToHide'),
	t('card.category', { name: 'Fruits & vegetables' }),
];

/** `phase`'s view, with the room's "hide the word" as `hideWord`. */
const viewWith = (phase: ImpostorPhase, hideWord: HideWordMode): object => {
	const view = VIEWS[phase] as { readonly options: object };
	return { ...view, options: { ...view.options, hideWord } };
};

describe('the Impostor in streamer mode', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it.each(SEATED_PHASES)(
			'in %s, draws the role and the word only in the secret card, face down, with nothing of them',
			(phase) => {
				for (const hideWord of HIDE_WORD_MODES) {
					for (const own of [PRIVATE.civilian(), PRIVATE.impostor()]) {
						const html = draw(streaming(phase, { view: viewWith(phase, hideWord), own }), t);
						expect(html, hideWord).toMatch(FACE_DOWN);
						expect(html, hideWord).toContain(kit('kit.secretDown'));
						const texts = textsOf(html);
						for (const words of cardWords(t, phase)) expect(texts, words).not.toContain(words);
					}
				}
			},
		);

		it.each(SEATED_PHASES)(
			'in %s, draws the same screen for a civilian and the impostor',
			(phase) => {
				const civilian = draw(streaming(phase, { own: PRIVATE.civilian() }), t);
				const impostor = draw(streaming(phase, { own: PRIVATE.impostor() }), t);
				expect(impostor).toBe(civilian);
			},
		);

		it.each(['role_reveal', 'clues', 'discussion'] as const)(
			'in %s, says in the card’s place that it’s in the secret card',
			(phase) => {
				for (const own of [PRIVATE.civilian(), PRIVATE.impostor()]) {
					const html = draw(streaming(phase, { own }), t);
					expect(html).toContain(t('card.inSecret'));
				}
			},
		);

		it('draws no secret card for one who watches, nor for the audience, who have no card', () => {
			for (const phase of SEATED_PHASES) {
				const watching = streaming(phase, { you: ZOE, watching: true, own: PRIVATE.spectator() });
				const audience = { ...audienceOf(phase), streamerMode: true };
				for (const room of [watching, audience]) {
					const html = draw(room, t);
					expect(html, phase).not.toMatch(FACE_DOWN);
					expect(html, phase).not.toContain(t('card.inSecret'));
				}
			}
		});

		it('draws no secret card once the word is public', () => {
			for (const phase of ['round_result', 'game_over'] as const) {
				expect(draw(streaming(phase), t), phase).not.toMatch(FACE_DOWN);
			}
		});
	});
});

describe('the Impostor out of streamer mode', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it.each(['role_reveal', 'clues', 'discussion'] as const)(
			'shows the card in %s, as before, with no secret card',
			(phase) => {
				const left = snapshotOf(phase, { own: PRIVATE.civilian() });
				for (const room of [left, { ...left, streamerMode: false }]) {
					const html = draw(room, t);
					expect(html).toContain(`>${WORD}<`);
					expect(html).toContain(t('card.word'));
					expect(html).not.toMatch(FACE_DOWN);
					expect(html).not.toContain(t('card.inSecret'));
				}
			},
		);
	});
});
