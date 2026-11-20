import { describe, expect, it } from 'vitest';
import { languageCame, languageFailed, pickLanguage, type LocaleState } from './switch';

const ENGLISH: LocaleState = { current: 'en' };

describe('pickLanguage', () => {
	it('waits for the texts of a language that hasn’t come, the one on screen staying', () => {
		expect(pickLanguage(ENGLISH, 'es', false)).toEqual({ current: 'en', coming: 'es' });
	});

	it('switches at once to one whose texts came already', () => {
		expect(pickLanguage(ENGLISH, 'es', true)).toEqual({ current: 'es' });
	});

	it('drops a switch on its way when the language on screen is picked again', () => {
		expect(pickLanguage({ current: 'en', coming: 'es' }, 'en', true)).toEqual({ current: 'en' });
	});

	it('forgets a failure as the player picks again', () => {
		const failedBefore: LocaleState = { current: 'en', failed: 'es' };
		expect(pickLanguage(failedBefore, 'es', false)).toEqual({ current: 'en', coming: 'es' });
		expect(pickLanguage(failedBefore, 'en', true)).toEqual({ current: 'en' });
		const outdatedBefore: LocaleState = { current: 'en', failed: 'es', outdated: true };
		expect(pickLanguage(outdatedBefore, 'es', false)).toEqual({ current: 'en', coming: 'es' });
	});
});

describe('languageCame', () => {
	it('switches to the language picked as its texts come', () => {
		expect(languageCame({ current: 'en', coming: 'es' }, 'es')).toEqual({ current: 'es' });
	});

	it('leaves alone a switch a later pick dropped', () => {
		expect(languageCame(ENGLISH, 'es')).toEqual(ENGLISH);
	});
});

describe('languageFailed', () => {
	it('keeps the language on screen, and says which couldn’t come', () => {
		expect(languageFailed({ current: 'en', coming: 'es' }, 'es', 'offline')).toEqual({
			current: 'en',
			failed: 'es',
		});
	});

	it('says so too where a newer build took its texts away', () => {
		expect(languageFailed({ current: 'en', coming: 'es' }, 'es', 'outdated')).toEqual({
			current: 'en',
			failed: 'es',
			outdated: true,
		});
	});

	it('leaves alone a switch a later pick dropped', () => {
		expect(languageFailed(ENGLISH, 'es', 'offline')).toEqual(ENGLISH);
		expect(languageFailed(ENGLISH, 'es', 'outdated')).toEqual(ENGLISH);
	});
});
