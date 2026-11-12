import { describe, expect, it } from 'vitest';
import { es } from './es';
import { LOCALES } from './locale';
import { fillText, localeName, localeShortName, translator } from './translate';

// The Spanish expectations are read from the Spanish dictionary, so Spanish text stays in it alone.
describe('translator', () => {
	it('gives each locale’s text for a key', () => {
		expect(translator('en')('language.label')).toBe('Language');
		expect(translator('es')('language.label')).toBe(es['language.label']);
	});

	it('fills in the parameters', () => {
		expect(translator('en')('status.loading', { platform: 'Discord' })).toBe(
			'Connecting to Discord…',
		);
		expect(translator('es')('profile.founderProgress', { level: 'X', goal: 'Y' })).toBe(
			es['profile.founderProgress'].replace('{level}', 'X').replace('{goal}', 'Y'),
		);
	});

	it('writes a number parameter the locale’s way', () => {
		expect(translator('en')('status.loading', { platform: 12345.5 })).toBe(
			'Connecting to 12,345.5…',
		);
		expect(translator('es')('status.loading', { platform: 12345.5 })).toBe(
			es['status.loading'].replace('{platform}', '12.345,5'),
		);
	});

	it('leaves a parameter without a value as it is written, which is also a type error', () => {
		// @ts-expect-error: status.loading needs its platform.
		expect(translator('en')('status.loading')).toBe('Connecting to {platform}…');
		// @ts-expect-error: profile.founderProgress needs its goal too.
		expect(translator('en')('profile.founderProgress', { level: 7 })).toBe(
			'Founder: level 7 of {goal}',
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

describe('localeShortName', () => {
	it('names each locale shortly in its own language, at the start of its own name', () => {
		expect(localeShortName('es')).toBe(es['language.short']);
		expect(localeShortName('en')).toBe('EN');
		// A voice saying what shows presses it, its full name said for it.
		for (const locale of LOCALES) {
			const short = localeShortName(locale).toLowerCase();
			expect(localeName(locale).toLowerCase().startsWith(short), locale).toBe(true);
		}
	});
});
