import { sceneProblems } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';
import { describe, expect, it } from 'vitest';
import { line as es } from './es';
import { card } from './index';

describe('21’s card', () => {
	it('says its line in each language', () => {
		expect(card.line).toEqual({
			en: 'Get close, don’t go over',
			es,
			pt: 'Get close, don’t go over',
		});
		expect(card.line.es.trim()).not.toBe('');
	});

	it('fills its tile with one of the palette’s colors: the plaza’s red, as its concept', () => {
		expect(Object.keys(PALETTE)).toContain(card.color);
		expect(card.color).toBe('red');
	});

	it('draws its scene with shapes alone, as the page takes it under Discord’s policy', () => {
		expect(sceneProblems(card.scene)).toEqual([]);
	});

	it('draws an ace and a king', () => {
		expect(card.scene).toMatch(/>A<\/text>/);
		expect(card.scene).toMatch(/>K<\/text>/);
	});
});
