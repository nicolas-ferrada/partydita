// What the suspended screen says, in each language the app carries: until when, in the time zone
// given, or for good; why, for each reason and for one this app doesn't know; and how to appeal,
// the address once, as a link, where each language puts it.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { BAN_REASONS, parseErrorBody, type Ban } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { APPEAL_ADDRESS, suspendedTexts, type AppealPart } from './suspendedTexts';

const ZONE = 'America/Santiago';
// Monday, December 21, 2026, at 14:31 in Santiago.
const UNTIL = Date.UTC(2026, 11, 21, 17, 31);
const NOW = Date.UTC(2026, 11, 20, 18, 0);

const i18nOf = (locale: Locale) => ({ t: translator(locale), locale });
const textsOf = (locale: Locale, ban: Ban, now = NOW) =>
	suspendedTexts(i18nOf(locale), ban, now, ZONE);

/** The appeal as a player reads it, the address by its words. */
const read = (parts: readonly AppealPart[]): string =>
	parts.map((part) => ('text' in part ? part.text : part.address)).join('');

describe('suspendedTexts', () => {
	it('says until when as a weekday, day, month and time in the time zone, in each language', () => {
		const ban: Ban = { until: UNTIL, reason: 'drawing' };
		expect(textsOf('en', ban).until).toBe('Until Monday, December 21 at 2:31 PM');
		expect(textsOf('es', ban).until).toBe('Hasta el lunes, 21 de diciembre, 14:31');
		expect(textsOf('pt', ban).until).toBe('Até segunda-feira, 21 de dezembro às 14:31');
	});

	it('says the year too where it ends in another one', () => {
		const ban: Ban = { until: Date.UTC(2027, 0, 4, 17, 31), reason: 'name' };
		expect(textsOf('en', ban).until).toBe('Until Monday, January 4, 2027 at 2:31 PM');
		expect(textsOf('es', ban).until).toBe('Hasta el lunes, 4 de enero de 2027, 14:31');
	});

	it('says a suspension for good is for ever, with no date', () => {
		const ban: Ban = { until: null, reason: 'behavior' };
		expect(textsOf('en', ban).until).toBe('Forever');
		expect(textsOf('es', ban).until).toBe('Para siempre');
		expect(textsOf('pt', ban).until).toBe('Para sempre');
	});

	it('says why for each reason, in plain words', () => {
		const why = (reason: Ban['reason']) => textsOf('en', { until: UNTIL, reason }).why;
		expect(why('name')).toBe('Because of your nickname.');
		expect(why('avatar')).toBe('Because of your photo.');
		expect(why('drawing')).toBe('Because of a drawing you made.');
		expect(why('behavior')).toBe('Because of how you behaved with others.');
		expect(why('other')).toBe('For breaking the rules.');
		expect(textsOf('es', { until: UNTIL, reason: 'name' }).why).toBe('Por tu apodo.');
	});

	it('says a reason this app doesn’t know as breaking the rules', () => {
		const { ban } = parseErrorBody({ error: 'banned', until: UNTIL, reason: 'spam' });
		if (ban === undefined) throw new Error('a banned body carries its suspension');
		expect(textsOf('en', ban).why).toBe('For breaking the rules.');
	});

	it('cuts the appeal where the address goes, as a link of its own', () => {
		expect(textsOf('en', { until: null, reason: 'other' }).appeal).toEqual([
			{ text: 'Think it’s a mistake? Write to ' },
			{ address: APPEAL_ADDRESS },
			{ text: ' with your nickname. We answer within 7 days.' },
		]);
		expect(APPEAL_ADDRESS).toBe('hello@partydita.com');
	});

	describe.each(LOCALES)('in %s', (locale) => {
		const ban: Ban = { until: UNTIL, reason: 'drawing' };

		it('names the address once, and says every part', () => {
			const texts = textsOf(locale, ban);
			expect(texts.appeal.filter((part) => 'address' in part)).toEqual([
				{ address: APPEAL_ADDRESS },
			]);
			expect(read(texts.appeal)).not.toMatch(/[{}]/);
			expect(read(texts.appeal)).toContain('7');
			for (const text of [texts.until, texts.why]) expect(text).not.toBe('');
		});

		it('has a different line for each reason', () => {
			const lines = BAN_REASONS.map((reason) => textsOf(locale, { ...ban, reason }).why);
			expect(new Set(lines).size).toBe(BAN_REASONS.length);
		});
	});
});
