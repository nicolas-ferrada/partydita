import { translator, type Locale } from '@partydita/core';
import type { GameLocales, GameTexts } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { gameTranslator, kitTranslator, textProblems } from './texts';

// The other language's texts are marked, not translated: Spanish lives in locale files alone.
const TEXTS: GameLocales<GameTexts> = {
	en: { turn: 'Your turn, {name}', score: '{points} points', ready: 'Ready' },
	es: { turn: '[es] Your turn, {name}', score: '[es] {points} points', ready: '[es] Ready' },
};

describe('gameTranslator', () => {
	it('gives the game’s text in the language on screen, as it switches', () => {
		let locale: Locale = 'en';
		const t = gameTranslator(TEXTS, () => locale);
		expect(t('ready')).toBe('Ready');
		locale = 'es';
		expect(t('ready')).toBe('[es] Ready');
	});

	it('fills in the parameters, a number the language’s way', () => {
		let locale: Locale = 'en';
		const t = gameTranslator(TEXTS, () => locale);
		expect(t('turn', { name: 'Ana' })).toBe('Your turn, Ana');
		expect(t('score', { points: 12000 })).toBe('12,000 points');
		locale = 'es';
		expect(t('score', { points: 12000 })).toBe(`[es] ${(12000).toLocaleString('es')} points`);
	});

	it('writes a decimal the language’s way, and a whole number without decimals', () => {
		let locale: Locale = 'en';
		const t = gameTranslator(TEXTS, () => locale);
		expect(t('score', { points: 4.7 })).toBe('4.7 points');
		expect(t('score', { points: 3 })).toBe('3 points');
		locale = 'es';
		expect(t('score', { points: 4.7 })).toBe('[es] 4,7 points');
		expect(t('score', { points: 3 })).toBe('[es] 3 points');
	});

	it('shows a key its texts lack as it is written', () => {
		expect(gameTranslator(TEXTS, () => 'en')('nothing')).toBe('nothing');
	});
});

describe('kitTranslator', () => {
	it('gives game-kit’s texts from the app’s dictionaries, in the language on screen', () => {
		let locale: Locale = 'en';
		const kit = kitTranslator(() => locale);
		const english = kit('kit.points', { count: 12000 });
		expect(english).toBe(translator('en')('kit.points', { count: 12000 }));
		locale = 'es';
		expect(kit('kit.points', { count: 12000 })).toBe(
			translator('es')('kit.points', { count: 12000 }),
		);
		expect(kit('kit.scores')).not.toBe(translator('en')('kit.scores'));
	});
});

describe('textProblems', () => {
	it('finds none in texts that hold in every language', () => {
		expect(textProblems(TEXTS)).toEqual([]);
	});

	it('finds a key a language lacks, or has besides English’s', () => {
		const es = {
			turn: '[es] Your turn, {name}',
			score: '[es] {points} points',
			extra: '[es] Extra',
		};
		expect(textProblems({ ...TEXTS, es })).toEqual([
			'es lacks ready',
			'es has extra, which English lacks',
		]);
	});

	it('finds a text with other parameters than English’s, or an empty one', () => {
		expect(
			textProblems({ ...TEXTS, es: { ...TEXTS.es, turn: '[es] Your turn', ready: ' ' } }),
		).toEqual(['es turn has other parameters than English', 'es has an empty ready']);
	});
});
