import { describe, expect, it } from 'vitest';
import { FIRST_MESSAGES, LATER_MESSAGES } from './dictionaries';
import { loadLaterMessages, loadMessages, RELOAD_MAX_MS, reloadIn } from './load';
import { LOCALES } from './locale';

describe('loadMessages', () => {
	it.each(LOCALES)(
		'loads the texts of %s that the first screen waits for, and those alone',
		async (locale) => {
			expect(await loadMessages(locale)).toBe(FIRST_MESSAGES[locale]);
		},
	);
});

describe('loadLaterMessages', () => {
	it.each(LOCALES)(
		'loads the texts of %s that come after the first screen, and those alone',
		async (locale) => {
			expect(await loadLaterMessages(locale)).toBe(LATER_MESSAGES[locale]);
		},
	);
});

describe('reloadIn', () => {
	it('waits a second after the first failure, then twice as long after each one', () => {
		expect([1, 2, 3, 4].map(reloadIn)).toEqual([1000, 2000, 4000, 8000]);
	});

	it('never waits longer than the longest wait', () => {
		expect(reloadIn(5)).toBe(RELOAD_MAX_MS);
		expect(reloadIn(60)).toBe(RELOAD_MAX_MS);
	});
});
