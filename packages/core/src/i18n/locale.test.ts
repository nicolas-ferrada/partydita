import { describe, expect, it } from 'vitest';
import { matchLocale, pickLocale } from './locale';

describe('pickLocale', () => {
	it('takes the saved pick first', () => {
		expect(pickLocale({ saved: 'en', platform: 'es-ES', browser: ['es-CL'] })).toBe('en');
	});

	it('takes the platform’s locale when nothing is saved', () => {
		expect(pickLocale({ saved: undefined, platform: 'es-419', browser: ['en-US'] })).toBe('es');
	});

	it('takes the browser’s languages, in order, when the platform reports none', () => {
		expect(pickLocale({ saved: undefined, platform: undefined, browser: ['es-MX', 'en'] })).toBe(
			'es',
		);
	});

	it('skips any source the app has no locale for', () => {
		expect(pickLocale({ saved: 'pt', platform: 'fr-FR', browser: ['de', 'es-AR', 'en'] })).toBe(
			'es',
		);
	});

	it('falls back to English when no source names a locale the app has', () => {
		expect(pickLocale({ saved: undefined, platform: undefined, browser: [] })).toBe('en');
		expect(pickLocale({ saved: 'xx', platform: 'pt-BR', browser: ['ja'] })).toBe('en');
	});
});

describe('matchLocale', () => {
	it('matches by the language, whatever the region', () => {
		expect(matchLocale('es')).toBe('es');
		expect(matchLocale('es-CL')).toBe('es');
		expect(matchLocale('es-419')).toBe('es');
		expect(matchLocale('en-GB')).toBe('en');
	});

	it('reads tags written with an underscore or in any case', () => {
		expect(matchLocale('es_ES')).toBe('es');
		expect(matchLocale('EN-us')).toBe('en');
	});

	it('matches nothing for a language the app doesn’t have, or for no language', () => {
		expect(matchLocale('pt-BR')).toBeUndefined();
		expect(matchLocale('')).toBeUndefined();
		expect(matchLocale('-ES')).toBeUndefined();
	});
});
