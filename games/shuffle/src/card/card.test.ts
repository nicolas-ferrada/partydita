import { sceneProblems } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';
import { describe, expect, it } from 'vitest';
import { line as es } from './es';
import { card } from './index';

describe('the Zapping’s card', () => {
	it('says its line in each language', () => {
		expect(card.line).toEqual({ en: 'A bit of every game', es, pt: 'Um pouco de cada jogo' });
		expect(card.line.es.trim()).not.toBe('');
	});

	it('fills its tile with one of the palette’s colors', () => {
		expect(Object.keys(PALETTE)).toContain(card.color);
	});

	it('draws its scene with shapes alone, as the page takes it under Discord’s policy', () => {
		expect(sceneProblems(card.scene)).toEqual([]);
	});

	it('draws a wheel of six slices on its stand, with a pointer over it', () => {
		expect(card.scene.match(/ A36,36 0 0,1 /g)).toHaveLength(6);
		for (const color of [PALETTE.pink, PALETTE.yellow, PALETTE.mint, PALETTE.sky]) {
			expect(card.scene).toContain(`fill="${color}"`);
		}
		expect(card.scene).not.toContain('undefined');
	});
});
