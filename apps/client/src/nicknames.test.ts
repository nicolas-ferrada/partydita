import { LOCALES, translator, type MessageKey } from '@partydita/core';
import { NICKNAME_MAX_LENGTH } from '@partydita/protocol';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { NICKNAME_SUGGESTIONS, suggestNickname, type NicknameSuggestion } from './nicknames';

describe('the nickname suggestions', () => {
	it.each(LOCALES)('fit the nickname field in %s', (locale) => {
		const t = translator(locale);
		for (const key of NICKNAME_SUGGESTIONS) {
			const nickname = t(key);
			expect(nickname.trim(), key).not.toBe('');
			// The field's maxlength counts UTF-16 code units, as length does.
			expect(nickname.length, key).toBeLessThanOrEqual(NICKNAME_MAX_LENGTH);
		}
	});

	it.each(LOCALES)('are all different in %s', (locale) => {
		const t = translator(locale);
		const nicknames = NICKNAME_SUGGESTIONS.map((key) => t(key));
		expect(new Set(nicknames).size).toBe(nicknames.length);
	});

	it('are every nickname the locales have', () => {
		expectTypeOf<NicknameSuggestion>().toEqualTypeOf<Extract<MessageKey, `nickname.${string}`>>();
	});
});

describe('suggestNickname', () => {
	it('picks across the whole list, from its first to its last', () => {
		expect(suggestNickname(() => 0)).toBe(NICKNAME_SUGGESTIONS[0]);
		expect(suggestNickname(() => 0.999_999)).toBe(NICKNAME_SUGGESTIONS.at(-1));
		const picked = new Set(
			NICKNAME_SUGGESTIONS.map((_, index) =>
				suggestNickname(() => (index + 0.5) / NICKNAME_SUGGESTIONS.length),
			),
		);
		expect(picked.size).toBe(NICKNAME_SUGGESTIONS.length);
	});

	it('stays within the list for a number at or past its ends', () => {
		expect(suggestNickname(() => 1)).toBe(NICKNAME_SUGGESTIONS.at(-1));
		expect(suggestNickname(() => -0.5)).toBe(NICKNAME_SUGGESTIONS[0]);
	});
});
