import { ICONS } from '@partydita/game-kit';
import { DILEMMA_CATEGORIES } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { categoryIconOf, NEUTRAL_ICON } from './icons';

describe('a category’s icon', () => {
	it('is the production client’s own for each category the API documents, none alike', () => {
		const icons = DILEMMA_CATEGORIES.map(categoryIconOf);
		for (const [i, icon] of icons.entries()) {
			expect(icon, DILEMMA_CATEGORIES[i]).not.toBe(NEUTRAL_ICON);
		}
		expect(new Set(icons.map(({ d }) => d)).size).toBe(DILEMMA_CATEGORIES.length);
	});

	it('is the neutral one, the production client’s question mark, for a category it doesn’t know', () => {
		expect(NEUTRAL_ICON).toBe(ICONS.help);
		for (const cat of ['a_newer_category', 'Food', '', 'constructor', 'toString']) {
			expect(categoryIconOf(cat), cat).toBe(NEUTRAL_ICON);
		}
	});
});
