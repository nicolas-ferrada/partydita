// A player's face in a game, drawn to HTML: their avatar, faint while away, in the ring of their
// rank; one who left by their name's initial on their color, faint, as the app draws one with no
// picture, and never in a ring; and the audience's seat as a crowd, never in a ring either.
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { Avatar, provideLevels } from '@partydita/ui';
import { render } from 'svelte/server';
import { afterEach, describe, expect, it } from 'vitest';
import type { GameSeat } from './context';
import Face from './Face.svelte';
import { ICONS } from './icons';

/** `component` drawn to HTML with `props`, without Svelte's markers. */
function draw(props: Parameters<typeof Face>[1]): string {
	return render(Face, { props }).body.replace(/<!--.*?-->/gs, '');
}

/** The app's avatar for `id` and `nickname`, with no picture, as a face holds it. */
function avatar(id: string, nickname: string, size = 30): string {
	return render(Avatar, { props: { id, nickname, avatar: null, size } }).body.replace(
		/<!--.*?-->/gs,
		'',
	);
}

/** Whether `html`'s outer element has `name` among its classes. */
const outerHasClass = (html: string, name: string): boolean =>
	new RegExp(`^<span class="([^"]*\\s)?${name}[\\s"]`).test(html);

const ana: GameSeat = {
	id: 'p-ana',
	name: 'Ana',
	avatar: null,
	character: { body: 'pink', accessory: 'none', accent: 'pink' },
	bot: false,
	away: false,
};

describe('Face', () => {
	it('draws one who left by their initial on their color, faint', () => {
		const html = draw({ seat: undefined, left: { id: 'p-zoe', name: 'zoe' }, size: 26 });
		expect(html).toContain(avatar('p-zoe', 'zoe', 26));
		expect(html).toContain('data-initial="Z"');
		expect(outerHasClass(html, 'away')).toBe(true);
	});

	it('draws a seat as before, even with a name for one who left', () => {
		const here = draw({ seat: ana });
		expect(here).toContain(avatar('p-ana', 'Ana'));
		expect(outerHasClass(here, 'away')).toBe(false);
		expect(draw({ seat: ana, left: { id: 'p-ana', name: 'Someone else' } })).toBe(here);
		expect(outerHasClass(draw({ seat: { ...ana, away: true } }), 'away')).toBe(true);
	});

	it('keeps only an avatar’s room for one with no seat and no name', () => {
		for (const html of [draw({ seat: undefined }), draw({ seat: undefined, id: 'p-zoe' })]) {
			expect(html).toMatch(/^<span class="[^"]*" style="width: 30px; height: 30px;"><\/span>$/);
		}
	});

	it('draws the audience’s seat as a crowd, the audience’s icon on the palette’s sky, by its id', () => {
		for (const html of [
			draw({ seat: undefined, id: AUDIENCE_SEAT, size: 22 }),
			draw({ seat: undefined, left: { id: AUDIENCE_SEAT, name: 'The audience' }, size: 22 }),
		]) {
			expect(html).toMatch(
				/^<span class="[^"]*" style="width: 22px; height: 22px;"><span class="crowd/,
			);
			expect(html).toContain(`<path d="${ICONS.groups.d}"`);
			expect(html).toMatch(/<svg[^>]*width="13" height="13"/);
			expect(outerHasClass(html, 'away')).toBe(false);
			// Never a letter, which a list would read as a name's.
			expect(html).not.toMatch(/>[A-Z]<\/span>/);
		}
	});

	it('draws the crowd only where the seat is the audience’s', () => {
		expect(draw({ seat: ana, id: 'p-ana' })).toBe(draw({ seat: ana }));
		expect(draw({ seat: undefined, id: 'p-zoe' })).not.toContain('crowd');
	});

	describe('with the players’ levels provided', () => {
		afterEach(() => provideLevels(undefined));

		const levels = (byId: Readonly<Record<string, number>>) =>
			provideLevels({
				subscribe(run) {
					run(new Map(Object.entries(byId)));
					return () => {};
				},
			});

		it('wears the ring of the player’s rank, faint with them while they’re away', () => {
			levels({ 'p-ana': 12 });
			expect(draw({ seat: ana })).toContain('--ring:');
			const away = draw({ seat: { ...ana, away: true } });
			expect(outerHasClass(away, 'away')).toBe(true);
			expect(away).toContain('--ring:');
		});

		it('never puts one who left in a ring, nor the audience’s seat', () => {
			levels({ 'p-zoe': 20, [AUDIENCE_SEAT]: 20 });
			expect(draw({ seat: undefined, left: { id: 'p-zoe', name: 'zoe' } })).not.toContain('--ring');
			expect(
				draw({ seat: undefined, left: { id: AUDIENCE_SEAT, name: AUDIENCE_SEAT } }),
			).not.toContain('--ring');
			expect(draw({ seat: undefined, id: AUDIENCE_SEAT })).not.toContain('--ring');
		});
	});
});
