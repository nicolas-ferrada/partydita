// An avatar drawn to HTML with the players' levels provided: no ring under level 5, then silver,
// gold, platinum and diamond, each inside the avatar's own size, its face shrinking within it; and
// none for a player whose level isn't known, none where it's told not to wear one, and none with no
// levels provided.
import { render } from 'svelte/server';
import { afterEach, describe, expect, it } from 'vitest';
import Avatar from './Avatar.svelte';
import { provideLevels, type Levels } from './levels';
import { RANK_RINGS } from './ring';

/** Levels that stay as they are, by id. */
const levels = (byId: Readonly<Record<string, number>>): Levels => ({
	subscribe(run) {
		run(new Map(Object.entries(byId)));
		return () => {};
	},
});

const LEVELS = levels({ 'p-ana': 4, 'p-beto': 5, 'p-caro': 10, 'p-dani': 15, 'p-eva': 20 });

/** The avatar's outer element's style, by property. */
function styleOf(props: {
	id: string;
	size?: number | { phone: number; computer: number };
	framed?: boolean;
}): Map<string, string> {
	const html = render(Avatar, {
		props: { nickname: 'Someone', avatar: null, size: 32, ...props },
	}).body.replace(/<!--.*?-->/gs, '');
	const style = /^<span [^>]*\bstyle="([^"]*)"/.exec(html)?.[1] ?? '';
	return new Map(
		style
			.split(';')
			.map((declaration) => declaration.split(':'))
			.filter(([property]) => property?.trim())
			.map(([property = '', ...value]) => [property.trim(), value.join(':').trim()]),
	);
}

afterEach(() => provideLevels(undefined));

describe('Avatar', () => {
	it('wears no ring under level 5, then silver, gold, platinum and diamond, at the same size', () => {
		provideLevels(LEVELS);
		const [ana, beto, caro, dani, eva] = ['p-ana', 'p-beto', 'p-caro', 'p-dani', 'p-eva'].map(
			(id) => styleOf({ id }),
		);
		expect(ana?.has('--ring')).toBe(false);
		expect(ana?.has('--ring-colors')).toBe(false);
		for (const [style, colors] of [
			[beto, RANK_RINGS.silver],
			[caro, RANK_RINGS.gold],
			[dani, RANK_RINGS.platinum],
			[eva, RANK_RINGS.diamond],
		] as const) {
			expect(style?.get('--ring')).toBe('2.88px');
			expect(style?.get('--ring-colors')).toContain(colors?.join(', '));
		}
		for (const style of [ana, beto, caro, dani, eva]) expect(style?.get('--size')).toBe('32px');
	});

	it('takes the ring’s width from its own size', () => {
		provideLevels(LEVELS);
		expect(styleOf({ id: 'p-eva', size: 22 }).get('--ring')).toBe('2px');
		expect(styleOf({ id: 'p-eva', size: 72 }).get('--ring')).toBe('6px');
	});

	it('takes a phone’s size and a computer’s, each with its ring, for the layout to pick', () => {
		provideLevels(LEVELS);
		const style = styleOf({ id: 'p-eva', size: { phone: 22, computer: 72 } });
		expect(style.get('--size-phone')).toBe('22px');
		expect(style.get('--size-computer')).toBe('72px');
		expect(style.get('--ring-phone')).toBe('2px');
		expect(style.get('--ring-computer')).toBe('6px');
		expect(style.has('--size')).toBe(false);
		expect(style.has('--ring')).toBe(false);
		const plain = styleOf({ id: 'p-ana', size: { phone: 22, computer: 28 } });
		expect(plain.has('--ring-phone')).toBe(false);
		expect(plain.has('--ring-computer')).toBe(false);
	});

	it('wears none for a player whose level isn’t known', () => {
		provideLevels(LEVELS);
		expect(styleOf({ id: 'p-zoe' }).has('--ring')).toBe(false);
	});

	it('wears none where it’s told not to, as a choice rather than the player', () => {
		provideLevels(LEVELS);
		expect(styleOf({ id: 'p-eva', framed: false }).has('--ring')).toBe(false);
	});

	it('wears none with no levels provided', () => {
		expect(styleOf({ id: 'p-eva' }).has('--ring')).toBe(false);
	});
});
