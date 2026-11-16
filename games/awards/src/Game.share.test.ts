// The night's table shows "Share the night" under its rows where the app offers sharing the night,
// to a player and to one who only watches, and nowhere the app doesn't: game-kit's end draws it, from
// the context the app fills, with the night the game hands over.
import type { ShareResult } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ANA, contextOf, snapshotOf, translatorOf, VIEWS } from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';

const t = translatorOf(en);

// The night's table with the MVP featured, a second after it showed.
const TABLE = { ...VIEWS.table, highlight: 'mvp' };

/** The night's table, with the app offering `share` or not, as Beto or as one who watches. */
const draw = (share: ShareResult | undefined, watching = false): string =>
	render(Game, {
		props: {
			context: {
				...contextOf(snapshotOf('table', { view: TABLE, watching, host: ANA }), t, 33_500),
				...(share === undefined ? {} : { share }),
			},
		},
	}).body.replace(/<!--.*?-->/g, '');

const SHARE = new RegExp(`<button[^>]*>(?:(?!</button>)[\\s\\S])*${t('shareNight')}\\s*</button>`);

describe('Sharing the night', () => {
	it('shows “Share the night” under the table where the app offers it, for everyone who sees it', () => {
		for (const watching of [false, true]) {
			const html = draw(() => {}, watching);
			expect(html, String(watching)).toMatch(SHARE);
			expect(html.search(SHARE)).toBeGreaterThan(html.indexOf('class="rows'));
		}
	});

	it('shows none where the app doesn’t offer it', () => {
		expect(draw(undefined)).not.toMatch(SHARE);
	});
});
