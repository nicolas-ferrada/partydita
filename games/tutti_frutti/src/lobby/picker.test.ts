import {
	TUTTI_FRUTTI_CATEGORY_NAME,
	TUTTI_FRUTTI_CLASSIC,
	TUTTI_FRUTTI_DECK,
	TUTTI_FRUTTI_RANGES,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { translatorOf } from '../fixtures';
import { en } from '../texts/en';
import { es } from '../texts/es';
import { canPick, canRemove, cleanName, customProblem, pickedOf, sayProblem } from './picker';

const { picked, custom } = TUTTI_FRUTTI_RANGES;

/** The deck's first `count` categories, picked. */
const firstOf = (count: number): readonly string[] => TUTTI_FRUTTI_DECK.slice(0, count);

const sheet = (chosen: readonly string[], customs: readonly string[] = []) => ({
	chosen,
	custom: customs,
});

describe('the categories picked', () => {
	it('counts the deck’s and the host’s own together', () => {
		expect(pickedOf(sheet(['animal', 'color'], ['Pizza toppings']))).toBe(3);
	});

	it('picks one more only while fewer than the most are picked', () => {
		expect(canPick(sheet(firstOf(picked.max - 1)), 'has_buttons')).toBe(true);
		expect(canPick(sheet(firstOf(picked.max)), 'has_buttons')).toBe(false);
		expect(canPick(sheet(firstOf(picked.max - 2), ['A', 'B']), 'has_buttons')).toBe(false);
	});

	it('drops one only while more than the fewest are picked', () => {
		expect(canPick(sheet(firstOf(picked.min + 1)), 'first_name')).toBe(true);
		expect(canPick(sheet(firstOf(picked.min)), 'first_name')).toBe(false);
		expect(canRemove(sheet(firstOf(picked.min - 1), ['Pizza toppings']))).toBe(false);
		expect(canRemove(sheet(firstOf(picked.min), ['Pizza toppings']))).toBe(true);
	});
});

describe('cleanName', () => {
	it('collapses spaces and trims, as the room keeps a name', () => {
		expect(cleanName('  Pizza \t  toppings ')).toBe('Pizza toppings');
	});
});

describe('customProblem', () => {
	const classic = sheet(TUTTI_FRUTTI_CLASSIC);

	it('takes a name of the documented length, with a letter and no link', () => {
		expect(customProblem(classic, 'Pizza toppings')).toBeNull();
		const { min, max } = TUTTI_FRUTTI_CATEGORY_NAME;
		expect(customProblem(classic, 'x'.repeat(min))).toBeNull();
		expect(customProblem(classic, 'x'.repeat(max))).toBeNull();
		expect(customProblem(classic, ` ${'x'.repeat(max)}  `)).toBeNull();
		for (const name of ['x'.repeat(min - 1), 'x'.repeat(max + 1), '1234', 'www.site.com', '@ana']) {
			expect(customProblem(classic, name), name).toBe('name');
		}
	});

	it('refuses a name already picked, the host’s own or a deck category’s in either language', () => {
		const held = sheet(['animal', 'color', 'country', 'fruit_veg'], ['Pizza toppings']);
		for (const name of ['pizza   TOPPINGS', 'Animal', 'País', 'pais', 'Fruta o verdura']) {
			expect(customProblem(held, name), name).toBe('taken');
		}
		// A deck category the host didn't pick is free to write.
		expect(customProblem(held, 'City')).toBeNull();
	});

	it('refuses one more once the most are picked, or the host has the most of their own', () => {
		expect(customProblem(sheet(firstOf(picked.max)), 'Pizza toppings')).toBe('full');
		const own = Array.from({ length: custom.max }, (_, i) => `Mine ${'abcdefghijk'[i]}`);
		expect(customProblem(sheet([], own), 'Pizza toppings')).toBe('most');
	});
});

describe('sayProblem', () => {
	const t = translatorOf(en);

	it('says why the field can’t add a name, with the limits the server’s API documents', () => {
		const { min, max } = TUTTI_FRUTTI_CATEGORY_NAME;
		expect(sayProblem(t, 'name')).toBe(
			`Write a category of ${min} to ${max} characters, no links.`,
		);
		expect(sayProblem(t, 'taken')).toBe(en['option.customTaken']);
		expect(sayProblem(t, 'full')).toContain(String(picked.max));
		expect(sayProblem(t, 'most')).toContain(String(custom.max));
	});

	it('says each in the player’s language', () => {
		const said = (['full', 'most', 'name', 'taken'] as const).map((problem) =>
			sayProblem(translatorOf(es), problem),
		);
		expect(said).toEqual([
			`Caben ${picked.max} categorías como máximo`,
			`Hasta ${custom.max} categorías propias`,
			`Escribe una categoría de ${TUTTI_FRUTTI_CATEGORY_NAME.min} a ${TUTTI_FRUTTI_CATEGORY_NAME.max} caracteres, sin links.`,
			'Prueba con otra categoría',
		]);
	});
});
