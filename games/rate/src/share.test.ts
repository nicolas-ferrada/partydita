// The game's end shows "Share" under its podium where the app offers sharing the game's result, to
// a player and to one who only watches, and nowhere the app doesn't: game-kit's end draws it, from
// the context the app fills.
import type { ShareResult } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { contextOf, kit, snapshotOf, translatorOf } from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';

const t = translatorOf(en);

/** The game's end, with the app offering `share` or not, as Beto or as one who watches. */
const draw = (share: ShareResult | undefined, watching = false): string =>
	render(Game, {
		props: {
			context: {
				...contextOf(snapshotOf('game_over', { watching }), t),
				...(share === undefined ? {} : { share }),
			},
		},
	}).body.replace(/<!--.*?-->/g, '');

const SHARE = new RegExp(`class="share[^"]*"><button[^>]*>[\\s\\S]*?${kit('share.share')}`);

describe('Sharing the game’s result', () => {
	it('shows “Share” under the podium where the app offers it, for everyone who sees it', () => {
		for (const watching of [false, true]) {
			const html = draw(() => {}, watching);
			expect(html, String(watching)).toMatch(SHARE);
			expect(html.indexOf('class="share')).toBeGreaterThan(html.indexOf('class="podium'));
		}
	});

	it('shows none where the app doesn’t offer it', () => {
		expect(draw(undefined)).not.toContain('class="share');
	});
});
