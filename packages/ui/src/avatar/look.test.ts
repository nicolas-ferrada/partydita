import { AVATAR_PRESETS, avatarPhotoPath } from '@partydita/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { avatarLook, initialColor, initialOf, INITIAL_COLORS, INK, PRESET_COLORS } from './look';

const ID = '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11';

/** WCAG's contrast ratio between two colors written as #RRGGBB. */
function contrast(a: string, b: string): number {
	const luminance = (hex: string): number => {
		const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
			const value = parseInt(hex.slice(at, at + 2), 16) / 255;
			return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
		});
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	};
	const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

describe('avatarLook', () => {
	it('draws the initial on the player’s color for no key', () => {
		expect(avatarLook(ID, 'luna', null)).toEqual({
			kind: 'initial',
			initial: 'L',
			color: initialColor(ID),
		});
	});

	it('draws each preset on its colors', () => {
		for (const preset of AVATAR_PRESETS) {
			expect(avatarLook(ID, 'luna', `p:${preset}`)).toEqual({
				kind: 'preset',
				preset,
				...PRESET_COLORS[preset],
			});
		}
	});

	it('draws the server’s photo of the player, with the initial for while it loads or if it fails', () => {
		expect(avatarLook(ID, 'luna', 'u:1k9xq3zf')).toEqual({
			kind: 'photo',
			src: avatarPhotoPath(ID, '1k9xq3zf'),
			initial: 'L',
			color: initialColor(ID),
		});
	});

	it('draws a character’s portrait by its key, with the initial for until it’s there or if it fails', () => {
		expect(avatarLook(ID, 'luna', 'c:pink.bow.white')).toEqual({
			kind: 'portrait',
			key: 'pink.bow.white',
			character: { body: 'pink', accessory: 'bow', accent: 'white' },
			initial: 'L',
			color: initialColor(ID),
		});
	});

	it('draws the initial for a preset it doesn’t know, or a key off the shape', () => {
		for (const key of ['p:dragon', 'x:paw', 'u:', 'P:paw', 'u:ABC', '', 'c:purple.bow.white']) {
			expect(avatarLook(ID, 'luna', key)).toEqual({
				kind: 'initial',
				initial: 'L',
				color: initialColor(ID),
			});
		}
	});
});

describe('initialColor', () => {
	it('gives a player the same color every time', () => {
		// Pinned, so that a change to how it's picked, which would recolor every player, shows here.
		expect(initialColor(ID)).toBe('#B388FF');
		expect(initialColor('9a7c3e1f-4b2d-4e6a-8c5f-1d3b5a7c9e2f')).toBe('#06D6A0');
		expect(initialColor('e8f1a2b3-c4d5-4e6f-9a7b-8c9d0e1f2a3b')).toBe('#4CC9F0');
		expect(initialColor(ID)).toBe(initialColor(ID));
	});

	it('spreads players evenly over every color', () => {
		const counts = new Map<string, number>();
		for (let n = 0; n < 600; n++) {
			const color = initialColor(`00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`);
			counts.set(color, (counts.get(color) ?? 0) + 1);
		}
		expect([...counts.keys()].sort()).toEqual([...INITIAL_COLORS].sort());
		for (const count of counts.values()) expect(count).toBeGreaterThan(70);
	});
});

describe('initialOf', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('takes the nickname’s first letter, in capitals', () => {
		expect(initialOf('luna')).toBe('L');
		expect(initialOf('Ana María')).toBe('A');
		expect(initialOf('  sol')).toBe('S');
		expect(initialOf('7even')).toBe('7');
	});

	it('keeps an accented letter or an emoji whole', () => {
		expect(initialOf('ñandú')).toBe('Ñ');
		expect(initialOf('ñandu')).toBe('Ñ');
		expect(initialOf('élan')).toBe('É');
		expect(initialOf('🐱 gato')).toBe('🐱');
		expect(initialOf('🇨🇱 Chile')).toBe('🇨🇱');
		expect(initialOf('👩‍🚀 astro')).toBe('👩‍🚀');
	});

	it('takes the first code point where the browser can’t split text into characters', () => {
		vi.stubGlobal('Intl', { Segmenter: undefined });
		expect(initialOf('luna')).toBe('L');
		expect(initialOf('ñandu')).toBe('Ñ');
		expect(initialOf('🐱 gato')).toBe('🐱');
	});

	it('is empty for an empty nickname', () => {
		expect(initialOf('')).toBe('');
		expect(initialOf('   ')).toBe('');
	});
});

describe('the colors', () => {
	it('keep an initial readable as text on every color', () => {
		for (const color of INITIAL_COLORS)
			expect(contrast(INK, color), color).toBeGreaterThanOrEqual(4.5);
	});

	it('keep each preset’s icon apart from its color, as a graphic must be', () => {
		for (const preset of AVATAR_PRESETS) {
			const { color, ink } = PRESET_COLORS[preset];
			expect(contrast(ink, color), preset).toBeGreaterThanOrEqual(3);
		}
	});

	it('give each preset its own color', () => {
		const colors = AVATAR_PRESETS.map((preset) => PRESET_COLORS[preset].color);
		expect(new Set(colors).size).toBe(AVATAR_PRESETS.length);
	});
});
