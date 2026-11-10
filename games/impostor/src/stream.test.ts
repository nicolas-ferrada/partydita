// The Impostor on a stream page, drawn to HTML in English and Spanish as the streamer plays it, with
// no private view: "Hidden on stream" in the card's place, full size at the role's reveal and compact
// beside the clues and the discussion, and beside "Voted" once the room says they voted, with no
// choice of theirs, and nothing of the card or the vote even where a private view came. Off a stream
// page, each phase draws as before.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import type { ImpostorPhase } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	BETO,
	contextOf,
	DANI,
	kit,
	PRIVATE,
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

/** Beto's screen in `phase`, on a stream page or off it. */
const roomOf = (
	phase: ImpostorPhase,
	onStream: boolean,
	extra: Parameters<typeof snapshotOf>[1] = {},
): GameSnapshot => ({ ...snapshotOf(phase, extra), onStream });

/** Each "Hidden on stream" drawn, by its size. */
const coversIn = (html: string): ('full' | 'compact')[] =>
	[...html.matchAll(/class="hidden( compact)? svelte-[\w-]+"/g)].map(([, compact]) =>
		compact ? 'compact' : 'full',
	);

/** Everything of the player's card, in `t`'s words: the word, the role and the card's own lines. */
const cardWords = (t: GameTranslate<typeof en>): string[] => [
	`>${WORD}<`,
	t('card.word'),
	t('card.impostor'),
	t('card.civilianHint'),
	t('card.impostorHint'),
	t('card.tapToSee'),
];

const CARD_PHASES = [
	['role_reveal', 'full'],
	['clues', 'compact'],
	['discussion', 'compact'],
] as const;

describe('the Impostor on a stream page', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it.each(CARD_PHASES)(
			'covers the card in %s with "Hidden on stream", %s, and nothing of it',
			(phase, size) => {
				for (const own of [null, PRIVATE.civilian(), PRIVATE.impostor()]) {
					const html = draw(roomOf(phase, true, { own }), t);
					expect(coversIn(html)).toEqual([size]);
					expect(html).toContain(kit('kit.hiddenOnStream'));
					for (const words of cardWords(t)) expect(html).not.toContain(words);
				}
			},
		);

		it('marks no choice in the vote, and says nothing before the room says they voted', () => {
			const html = draw(roomOf('vote', true, { own: PRIVATE.civilian(2, DANI) }), t);
			expect(html).not.toContain('aria-pressed="true"');
			expect(html).toContain('aria-pressed="false"');
			expect(coversIn(html)).toEqual([]);
			expect(html).not.toContain(t('vote.voted'));
		});

		it('says they voted, beside "Hidden on stream", once the room says so, and never for whom', () => {
			const view = { ...VIEWS.vote, voted: [BETO] };
			for (const own of [null, PRIVATE.civilian(2, DANI)]) {
				const html = draw(roomOf('vote', true, { view, own }), t);
				expect(html).toMatch(
					new RegExp(
						`<p class="voted[^"]*" role="status">[\\s\\S]*?${t('vote.voted')}[\\s\\S]*?${kit('kit.hiddenOnStream')}[\\s\\S]*?</p>`,
					),
				);
				expect(coversIn(html)).toEqual(['compact']);
				expect(html).not.toContain('aria-pressed="true"');
			}
		});

		it('tells a streamer who watches this round they’ll play the next, with nothing covered', () => {
			for (const phase of ['role_reveal', 'clues', 'discussion', 'vote'] as const) {
				const room = roomOf(phase, true, { you: ZOE, watching: true });
				const html = draw(room, t);
				expect(html, phase).toContain(t('watching'));
				expect(coversIn(html), phase).toEqual([]);
			}
		});
	});
});

describe('the Impostor off a stream page', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it.each(CARD_PHASES)('shows the card in %s, as before, with nothing covered', (phase) => {
			const left = snapshotOf(phase, { own: PRIVATE.civilian() });
			for (const room of [left, { ...left, onStream: false }]) {
				const html = draw(room, t);
				expect(html).toContain(`>${WORD}<`);
				expect(html).toContain(t('card.word'));
				expect(coversIn(html)).toEqual([]);
				expect(html).not.toContain(kit('kit.hiddenOnStream'));
			}
		});

		it('marks the player’s vote as the room holds it, with no "Voted" line', () => {
			const view = { ...VIEWS.vote, voted: [BETO] };
			const html = draw(roomOf('vote', false, { view, own: PRIVATE.civilian(2, DANI) }), t);
			expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
			expect(html).toMatch(/aria-pressed="true"[^>]*aria-label="Dani/);
			expect(html).not.toContain(t('vote.voted'));
			expect(coversIn(html)).toEqual([]);
		});
	});
});
