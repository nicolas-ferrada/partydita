import { describe, expect, it } from 'vitest';
import { LOCALES, localeTag, matchLocale, offeredLocales, pickLocale, type Locale } from './locale';

const BOTH: readonly Locale[] = ['es', 'en'];
const WITH_PT: readonly Locale[] = ['es', 'en', 'pt'];

describe('offeredLocales', () => {
	it('offers Spanish and English with nothing named', () => {
		expect(offeredLocales(undefined)).toEqual(['es', 'en']);
		expect(offeredLocales('')).toEqual(['es', 'en']);
	});

	it('offers besides each locale the app carries that the setting names, in the app’s order', () => {
		expect(offeredLocales('pt')).toEqual(['es', 'en', 'pt']);
		expect(offeredLocales(' PT , es ')).toEqual(['es', 'en', 'pt']);
	});

	it('leaves out a code the app doesn’t carry', () => {
		expect(offeredLocales('fr,pt-BR')).toEqual(['es', 'en']);
	});

	it('names every locale the app carries when the setting names them all', () => {
		expect(offeredLocales(LOCALES.join(','))).toEqual(LOCALES);
	});
});

describe('localeTag', () => {
	it('names Spanish and English by their language, and Portuguese as Brazil’s', () => {
		expect(localeTag('es')).toBe('es');
		expect(localeTag('en')).toBe('en');
		expect(localeTag('pt')).toBe('pt-BR');
	});
});

describe('pickLocale', () => {
	it('takes the saved pick first', () => {
		expect(pickLocale({ saved: 'en', platform: 'es-ES', browser: ['es-CL'] }, BOTH)).toBe('en');
	});

	it('takes the platform’s locale when nothing is saved', () => {
		expect(pickLocale({ saved: undefined, platform: 'es-419', browser: ['en-US'] }, BOTH)).toBe(
			'es',
		);
	});

	it('takes the browser’s languages, in order, when the platform reports none', () => {
		expect(
			pickLocale({ saved: undefined, platform: undefined, browser: ['es-MX', 'en'] }, BOTH),
		).toBe('es');
	});

	it('skips any source the app has no locale for', () => {
		expect(
			pickLocale({ saved: 'xx', platform: 'fr-FR', browser: ['de', 'es-AR', 'en'] }, WITH_PT),
		).toBe('es');
	});

	it('falls back to English when no source names a locale the app has', () => {
		expect(pickLocale({ saved: undefined, platform: undefined, browser: [] }, BOTH)).toBe('en');
		expect(pickLocale({ saved: 'xx', platform: 'fr-FR', browser: ['ja'] }, WITH_PT)).toBe('en');
	});

	it('takes Portuguese where the build offers it', () => {
		expect(pickLocale({ saved: 'pt', platform: undefined, browser: ['en'] }, WITH_PT)).toBe('pt');
		expect(
			pickLocale({ saved: undefined, platform: undefined, browser: ['pt-BR', 'en'] }, WITH_PT),
		).toBe('pt');
	});

	it('skips Portuguese where the build doesn’t offer it, as a language the app doesn’t have', () => {
		expect(pickLocale({ saved: 'pt', platform: undefined, browser: ['pt-BR'] }, BOTH)).toBe('en');
		expect(
			pickLocale({ saved: 'pt', platform: undefined, browser: ['pt-BR', 'pt', 'es'] }, BOTH),
		).toBe('es');
	});
});

describe('matchLocale', () => {
	it('matches by the language, whatever the region', () => {
		expect(matchLocale('es', BOTH)).toBe('es');
		expect(matchLocale('es-CL', BOTH)).toBe('es');
		expect(matchLocale('es-419', BOTH)).toBe('es');
		expect(matchLocale('en-GB', BOTH)).toBe('en');
		expect(matchLocale('pt-BR', WITH_PT)).toBe('pt');
		expect(matchLocale('pt-PT', WITH_PT)).toBe('pt');
	});

	it('reads tags written with an underscore or in any case', () => {
		expect(matchLocale('es_ES', BOTH)).toBe('es');
		expect(matchLocale('EN-us', BOTH)).toBe('en');
		expect(matchLocale('PT_br', WITH_PT)).toBe('pt');
	});

	it('matches nothing for a language outside those it’s given, or for no language', () => {
		expect(matchLocale('pt-BR', BOTH)).toBeUndefined();
		expect(matchLocale('fr', WITH_PT)).toBeUndefined();
		expect(matchLocale('', WITH_PT)).toBeUndefined();
		expect(matchLocale('-ES', WITH_PT)).toBeUndefined();
	});
});
