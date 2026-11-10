// Trivia on a stream page, drawn to HTML in English and Spanish as the streamer plays it, with no
// private view: before the reveal, no option shows as their pick, even where a private view came;
// once the room says they answered, which everyone sees, every option is dimmed and "Answer sent"
// shows over "Hidden on stream", as the production client covers it. Off a stream page, the pick
// shows as before.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, contextOf, kit, snapshotOf, translatorOf, VIEWS, ZOE } from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = [
	['English', translatorOf(en)],
	['Spanish', translatorOf(es)],
] as const;

/** The screen's HTML, its options open, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en>): string =>
	render(Game, { props: { context: contextOf(room, t) } }).body.replace(/<!--.*?-->/g, '');

/** Beto's own view of the question on screen, holding his answer, Sydney. */
const ANSWER = { index: 3, role: 'player', choice: 0 };

/** The question with Beto's answer in, as the room says, or not. */
const question = (answered: boolean) => ({
	...VIEWS.question,
	answered: answered ? [ANA, BETO] : [ANA],
});

/** Beto's screen in the question, on a stream page or off it. */
const roomOf = (onStream: boolean, extra: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot => ({
	...snapshotOf('question', extra),
	onStream,
});

/** Each option's tile, by its look: ringed as the player's, dimmed, or open. */
const looksOf = (html: string): string[] =>
	[...html.matchAll(/<span class="fill([^"]*)"/g)].map(([, fill = '']) => {
		if (/\bmine\b/.test(fill)) return 'mine';
		return /\bfaded\b/.test(fill) ? 'dimmed' : 'open';
	});

/** Each "Hidden on stream" drawn, by its size. */
const coversIn = (html: string): ('full' | 'compact')[] =>
	[...html.matchAll(/class="hidden( compact)? svelte-[\w-]+"/g)].map(([, compact]) =>
		compact ? 'compact' : 'full',
	);

describe('Trivia on a stream page', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('opens every option before the player answers, with nothing covered', () => {
			for (const own of [null, { ...ANSWER, choice: null }]) {
				const html = draw(roomOf(true, { view: question(false), own }), t);
				expect(looksOf(html)).toEqual(['open', 'open', 'open', 'open']);
				expect(html).not.toContain(t('question.sent'));
				expect(coversIn(html)).toEqual([]);
			}
		});

		it('dims every option once they answered, with "Answer sent" over "Hidden on stream"', () => {
			for (const own of [null, ANSWER]) {
				const html = draw(roomOf(true, { view: question(true), own }), t);
				expect(looksOf(html)).toEqual(['dimmed', 'dimmed', 'dimmed', 'dimmed']);
				expect(html).not.toContain('aria-pressed="true"');
				expect(html).toMatch(
					new RegExp(
						`${t('question.sent')}[\\s\\S]*?${kit('kit.hiddenOnStream')}[\\s\\S]*?<div class="answered`,
					),
				);
				expect(coversIn(html)).toEqual(['compact']);
			}
		});

		it('tells a streamer who watches this question so, with nothing covered', () => {
			const html = draw(roomOf(true, { you: ZOE, watching: true, view: question(true) }), t);
			expect(html).toContain(t('watching'));
			expect(coversIn(html)).toEqual([]);
			expect(html).not.toContain(t('question.sent'));
		});
	});
});

describe('Trivia off a stream page', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('rings the player’s answer, with "Answer sent" and nothing covered, as before', () => {
			const left = snapshotOf('question', { view: question(true), own: ANSWER });
			for (const room of [left, { ...left, onStream: false }]) {
				const html = draw(room, t);
				expect(looksOf(html).filter((look) => look === 'mine')).toHaveLength(1);
				expect(html).toContain(t('question.sent'));
				expect(coversIn(html)).toEqual([]);
				expect(html).not.toContain(kit('kit.hiddenOnStream'));
			}
		});
	});
});
