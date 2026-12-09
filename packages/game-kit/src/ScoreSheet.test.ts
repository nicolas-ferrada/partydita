// Everyone's points from the score chip, drawn to HTML: each one's place, face, name and total, the
// audience's seat with its crowd for a face, and named as the player's where they're in the audience.
import { LOCALES, translator } from '@partydita/core';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { GameSeat } from './context';
import { ICONS } from './icons';
import { sheetOf } from './points';
import ScoreSheet from './ScoreSheet.svelte';

// A preset's avatar, an icon with no letter in it, so that a row's text is only the sheet's.
const BETO: GameSeat = {
	id: 'p-beto',
	name: 'Beto',
	avatar: 'p:rocket',
	character: { body: 'pink', accessory: 'none', accent: 'pink' },
	bot: false,
	away: false,
};

const said = (html: string): string =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

describe('ScoreSheet', () => {
	it.each(LOCALES)(
		'in %s, lists the audience’s seat as the player’s, with its crowd, on the sheet of someone in it',
		(locale) => {
			const kit = translator(locale);
			const rows = sheetOf(
				[
					{ id: AUDIENCE_SEAT, total: 7 },
					{ id: BETO.id, total: 3 },
				],
				{
					kit,
					you: AUDIENCE_SEAT,
					seatOf: (id) => (id === BETO.id ? BETO : undefined),
					nameOf: (id) => (id === AUDIENCE_SEAT ? kit('scoreboard.audience') : 'Beto'),
				},
			);
			const html = render(ScoreSheet, {
				props: { kit, rows, claimBack: () => () => {}, onclose() {} },
			}).body.replace(/<!--.*?-->/g, '');
			const items = [...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, item]) => item ?? '');
			expect(items.map(said)).toEqual([
				`1 ${kit('kit.you', { name: kit('scoreboard.audience') })} ${kit('kit.points', { count: 7 })}`,
				`2 Beto ${kit('kit.points', { count: 3 })}`,
			]);
			expect(items.map((item) => item.includes(`<path d="${ICONS.groups.d}"`))).toEqual([
				true,
				false,
			]);
		},
	);
});
