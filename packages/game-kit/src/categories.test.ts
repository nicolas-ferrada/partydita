import { IMPOSTOR_CATEGORIES, IMPOSTOR_MIX } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { CATEGORY_NAMES, categoryIcon, categoryName } from './categories';
import { CATEGORY_ICONS, OTHER_CATEGORY } from './categoryIcons';

const EVERY = Object.values(IMPOSTOR_CATEGORIES).flat();

describe('the word categories', () => {
	it('each have a name of their own in both languages, and an icon', () => {
		for (const id of EVERY) {
			expect(categoryName(id), id).toBe(`category.${id}`);
			expect(CATEGORY_NAMES.en[categoryName(id)], id).toBeTruthy();
			expect(CATEGORY_NAMES.es[categoryName(id)], id).toBeTruthy();
			expect(categoryIcon(id), id).toBe(CATEGORY_ICONS[id]);
		}
	});

	it('name and draw one this app doesn’t know as another category', () => {
		for (const id of ['a_newer_one', 'constructor', 'other', IMPOSTOR_MIX]) {
			expect(categoryName(id), id).toBe('category.other');
			expect(categoryIcon(id), id).toBe(OTHER_CATEGORY);
		}
	});

	it('name every category, and another one, in both languages, and nothing else', () => {
		const keys = [...EVERY.map((id) => `category.${id}`), 'category.other'].sort();
		expect(Object.keys(CATEGORY_NAMES.en).sort()).toEqual(keys);
		expect(Object.keys(CATEGORY_NAMES.es).sort()).toEqual(keys);
	});

	it('use the production client’s names', () => {
		expect(CATEGORY_NAMES.en['category.fruits_vegetables']).toBe('Fruits & vegetables');
		expect(CATEGORY_NAMES.es['category.gaming_gear']).toBe('Consolas y setup gamer');
	});
});
