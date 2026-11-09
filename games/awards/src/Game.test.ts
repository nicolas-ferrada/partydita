// The ceremony's screen drawn to HTML, in every phase, in English and Spanish: the ceremony's title
// over each phase's own opening words, from the view's numbers, until each phase's screen comes.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { AWARDS_PHASES } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { contextOf, kit, snapshotOf, translatorOf, VIEWS } from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en> = LANGUAGES.en): string =>
	render(Game, { props: { context: contextOf(room, t) } }).body.replace(/<!--.*?-->/g, '');

/** The header's title as it reads. */
const titleOf = (html: string): string =>
	(/<h2 class="title[^"]*">([\s\S]*?)<\/h2>/.exec(html)?.[1] ?? '').trim();

describe('Game', () => {
	it('frames every phase under the ceremony’s title, in each language', () => {
		for (const t of Object.values(LANGUAGES)) {
			for (const phase of AWARDS_PHASES) {
				expect(titleOf(draw(snapshotOf(phase), t)), phase).toBe(t('title'));
			}
		}
	});

	it('opens each phase on its own words, the award’s place from the view', () => {
		for (const t of Object.values(LANGUAGES)) {
			expect(draw(snapshotOf('intro'), t)).toContain(t('introTitle'));
			expect(draw(snapshotOf('award'), t)).toContain(
				t('awardOf', { n: VIEWS.award.index + 1, total: VIEWS.award.total }),
			);
			expect(draw(snapshotOf('table'), t)).toContain(t('tableTitle'));
		}
		expect(draw(snapshotOf('award'))).toContain('Award 4 of 8');
	});

	it('says a phase it doesn’t know doesn’t show in this version, and the ceremony goes on', () => {
		for (const t of Object.values(LANGUAGES)) {
			const html = draw(snapshotOf('encore'), t);
			expect(html).toContain(t('unknown'));
			expect(titleOf(html)).toBe(t('title'));
		}
		expect(draw(snapshotOf('award', { view: VIEWS.intro }))).toContain(en.unknown);
	});

	it('says while the room opens again', () => {
		expect(draw(snapshotOf('intro', { live: false }))).toContain(kit('kit.reconnecting'));
		expect(draw(snapshotOf('intro'))).not.toContain(kit('kit.reconnecting'));
	});
});
