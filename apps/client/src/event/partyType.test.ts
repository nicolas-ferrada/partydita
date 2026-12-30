// The page's own letters over the theme's type: Fredoka first in the big words and the buttons, each
// at its own size, and the words to read at length as the theme has them.
import { themeProperties } from '@partydita/ui';
import { describe, expect, it } from 'vitest';
import { applyPartyType } from './partyType';

describe('the page’s type', () => {
	const theme = themeProperties('phone');
	const written = new Map(Object.entries(theme));
	applyPartyType({
		style: {
			getPropertyValue: (name: string) => written.get(name) ?? '',
			setProperty: (name: string, value: string) => written.set(name, value),
		},
	} as unknown as HTMLElement);

	it('draws the big words and the buttons in Fredoka, then in the theme’s font', () => {
		for (const step of ['display', 'title', 'heading', 'button', 'button-small', 'chip']) {
			const name = `--ui-text-${step}`;
			expect(written.get(name), step).toBe(theme[name]?.replace('Roboto', 'Fredoka, Roboto'));
			expect(written.get(name), step).toContain('Fredoka, Roboto');
		}
		expect(written.get('--event-font')).toBe(`Fredoka, ${theme['--ui-font']}`);
	});

	it('leaves the rest as it was', () => {
		for (const name of ['--ui-font', '--ui-text-body', '--ui-text-small', '--ui-text-field']) {
			expect(written.get(name)).toBe(theme[name]);
		}
	});
});
