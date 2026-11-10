// Dilemma on a stream page, drawn to HTML in English and Spanish as the streamer plays it, with no
// private view: before the reveal, no half shows as their pick, even where a private view came;
// once the room says they picked, which everyone sees, "Picked" shows beside "Hidden on stream", as
// the production client covers it. Off a stream page, the pick shows as before.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, contextOf, kit, snapshotOf, translatorOf, VIEWS, ZOE } from './fixtures';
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

/** Beto's own view of the dilemma on screen, holding his pick, the second side. */
const PICK = { index: 3, role: 'player', choice: 1 };

/** The pick, with Beto's in, as the room says, or not. */
const choose = (picked: boolean) => ({
	...VIEWS.choose,
	picked: picked ? [ANA, CARO, BETO] : [ANA, CARO],
});

/** Beto's screen in the pick, on a stream page or off it. */
const roomOf = (onStream: boolean, extra: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot => ({
	...snapshotOf('choose', extra),
	onStream,
});

/** Each half's look, by its side. */
const looksOf = (html: string): string[] =>
	[...html.matchAll(/class="half ([a-z]+)/g)].map(([, look = '']) => look);

/** Each "Hidden on stream" drawn, by its size. */
const coversIn = (html: string): ('full' | 'compact')[] =>
	[...html.matchAll(/class="hidden( compact)? svelte-[\w-]+"/g)].map(([, compact]) =>
		compact ? 'compact' : 'full',
	);

describe('Dilemma on a stream page', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('shows both halves open before the player picks, with nothing covered', () => {
			const html = draw(roomOf(true, { view: choose(false) }), t);
			expect(looksOf(html)).toEqual(['open', 'open']);
			expect(html).not.toContain('class="done-on-stream');
			expect(coversIn(html)).toEqual([]);
		});

		it('says they picked, beside "Hidden on stream", once the room says so, and never which', () => {
			for (const own of [null, PICK]) {
				const html = draw(roomOf(true, { view: choose(true), own }), t);
				expect(looksOf(html)).toEqual(['open', 'open']);
				expect(html).not.toContain('aria-pressed="true"');
				expect(html).not.toContain(t('choose.yourPick'));
				expect(html).toMatch(
					new RegExp(
						`<p class="done-on-stream[^"]*" role="status">[\\s\\S]*?${t('choose.done')}[\\s\\S]*?${kit('kit.hiddenOnStream')}[\\s\\S]*?</p>`,
					),
				);
				expect(coversIn(html)).toEqual(['compact']);
			}
		});

		it('tells a streamer who watches this dilemma so, with nothing covered', () => {
			const html = draw(roomOf(true, { you: ZOE, watching: true, view: choose(true) }), t);
			expect(html).toContain(t('watching'));
			expect(coversIn(html)).toEqual([]);
			expect(html).not.toContain('class="done-on-stream');
		});
	});
});

describe('Dilemma off a stream page', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('marks the player’s pick as theirs, with nothing covered, as before', () => {
			const left = snapshotOf('choose', { view: choose(true), own: PICK });
			for (const room of [left, { ...left, onStream: false }]) {
				const html = draw(room, t);
				expect(looksOf(html)).toEqual(['other', 'mine']);
				expect(html).not.toContain('class="done-on-stream');
				expect(coversIn(html)).toEqual([]);
				expect(html).not.toContain(kit('kit.hiddenOnStream'));
			}
		});
	});
});
