// A player's face in a game, drawn to HTML: their avatar, faint while away; one who left by their
// name's initial on their color, faint, as the app draws one with no picture; and nothing but its
// room for the audience's seat.
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { Avatar } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { GameSeat } from './context';
import Face from './Face.svelte';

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

const ana: GameSeat = { id: 'p-ana', name: 'Ana', avatar: null, bot: false, away: false };

describe('Face', () => {
	it('draws one who left by their initial on their color, faint', () => {
		const html = draw({ seat: undefined, left: { id: 'p-zoe', name: 'zoe' }, size: 26 });
		expect(html).toContain(avatar('p-zoe', 'zoe', 26));
		expect(html).toContain('>Z</span>');
		expect(outerHasClass(html, 'away')).toBe(true);
	});

	it('draws a seat as before, even with a name for one who left', () => {
		const here = draw({ seat: ana });
		expect(here).toContain(avatar('p-ana', 'Ana'));
		expect(outerHasClass(here, 'away')).toBe(false);
		expect(draw({ seat: ana, left: { id: 'p-ana', name: 'Someone else' } })).toBe(here);
		expect(outerHasClass(draw({ seat: { ...ana, away: true } }), 'away')).toBe(true);
	});

	it('keeps only an avatar’s room for one with no seat and no name, and for the audience’s seat', () => {
		for (const html of [
			draw({ seat: undefined }),
			draw({ seat: undefined, left: { id: AUDIENCE_SEAT, name: AUDIENCE_SEAT } }),
		]) {
			expect(html).toMatch(/^<span class="[^"]*" style="width: 30px; height: 30px;"><\/span>$/);
		}
	});
});
