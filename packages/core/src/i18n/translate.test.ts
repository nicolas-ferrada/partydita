import { describe, expect, it } from 'vitest';
import { es } from './es';
import { fillText, localeName, translator } from './translate';

// The Spanish expectations are read from the Spanish dictionary, so Spanish text stays in it alone.
describe('translator', () => {
	it('gives each locale’s text for a key', () => {
		expect(translator('en')('language.label')).toBe('Language');
		expect(translator('es')('language.label')).toBe(es['language.label']);
	});

	it('fills in the parameters', () => {
		expect(translator('en')('home.runningIn', { platform: 'Discord' })).toBe('Running in Discord');
		expect(translator('es')('home.runningInOn', { platform: 'Discord', device: 'X' })).toBe(
			es['home.runningInOn'].replace('{platform}', 'Discord').replace('{device}', 'X'),
		);
	});

	it('writes a number parameter the locale’s way', () => {
		expect(translator('en')('home.runningIn', { platform: 12345.5 })).toBe('Running in 12,345.5');
		expect(translator('es')('home.runningIn', { platform: 12345.5 })).toBe(
			es['home.runningIn'].replace('{platform}', '12.345,5'),
		);
	});

	it('leaves a parameter without a value as it is written, which is also a type error', () => {
		// @ts-expect-error: home.runningIn needs its platform.
		expect(translator('en')('home.runningIn')).toBe('Running in {platform}');
		// @ts-expect-error: home.runningInOn needs its device too.
		expect(translator('en')('home.runningInOn', { platform: 'Discord' })).toBe(
			'Running in Discord ({device})',
		);
	});
});

describe('fillText', () => {
	const numbers = new Intl.NumberFormat('en');

	it('fills in each parameter, a number the given way', () => {
		expect(fillText('{who} has {points} points', { who: 'Ana', points: 1200 }, numbers)).toBe(
			'Ana has 1,200 points',
		);
	});

	it('leaves a parameter without a value as it is written', () => {
		expect(fillText('{who} wins', undefined, numbers)).toBe('{who} wins');
		expect(fillText('{who} wins', { other: 'x' }, numbers)).toBe('{who} wins');
	});
});

describe('localeName', () => {
	it('names each locale in its own language', () => {
		expect(localeName('es')).toBe(es['language.name']);
		expect(localeName('en')).toBe('English');
	});
});
