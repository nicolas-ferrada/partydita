import { ICONS } from '@partydita/game-kit';
import { QUIZ_CATEGORIES } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { categoryIcon } from './categories';

describe('categoryIcon', () => {
	it('gives every category the API documents an icon of its own', () => {
		const icons = QUIZ_CATEGORIES.map(categoryIcon);
		expect(new Set(icons).size).toBe(QUIZ_CATEGORIES.length);
		for (const [i, id] of QUIZ_CATEGORIES.entries()) {
			expect(icons[i], id).not.toBe(ICONS.help);
		}
	});

	it('gives a category this app doesn’t know a neutral one', () => {
		for (const id of ['cooking', '', 'constructor', 'toString']) {
			expect(categoryIcon(id), id).toBe(ICONS.help);
		}
	});
});
