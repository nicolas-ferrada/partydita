// The translations as the page starts them and as the player switches: only the texts of the
// language on screen are asked for, the first screen waits for its own, asking again until they
// come, and its number format is made meanwhile; the texts that come after it come with the first
// chunk that waits for them; and a switch keeps the language on screen until all of the new one's
// texts come, says so if they can't, and why, once the version watch answers, and is tried again by
// picking again.
import { LOCALES, loadLaterMessages, loadMessages, translator, type Locale } from '@partydita/core';
import { describe, expect, it, vi } from 'vitest';
import { createI18n } from './i18n.svelte';

interface Asked {
	readonly locale: Locale;
	/** The texts the first screen waits for, or those that come after it. */
	readonly part: 'first' | 'later';
	readonly settle: (ok: boolean) => void;
}

/** A device's storage the test reads back. */
function storage(saved?: string) {
	const items = new Map<string, string>(saved === undefined ? [] : [['locale', saved]]);
	return {
		items,
		available: true as const,
		get: (key: string) => items.get(key),
		set: (key: string, value: string) => (items.set(key, value), true),
	};
}

/**
 * The translations over texts the test lets come or fail, one request at a time, its timers, and a
 * version watch whose checks the test answers.
 */
function started({
	saved,
	languages = ['en-US'],
	offered = LOCALES,
}: { saved?: string; languages?: string[]; offered?: readonly Locale[] } = {}) {
	const asked: Asked[] = [];
	const checks: ((newer: boolean) => void)[] = [];
	const version = {
		checkNow: () => new Promise<boolean>((resolve) => checks.push(resolve)),
	};
	const ask =
		<Texts>(part: Asked['part'], texts: (locale: Locale) => Promise<Texts>) =>
		(locale: Locale) =>
			new Promise<Texts>((resolve, reject) =>
				asked.push({
					locale,
					part,
					settle: (ok) => (ok ? resolve(texts(locale)) : reject(new Error('offline'))),
				}),
			);
	const waits: { run: () => void; ms: number }[] = [];
	const timers = {
		setTimeout: (run: () => void, ms: number) => waits.push({ run, ms }),
	};
	const device = storage(saved);
	const i18n = createI18n({
		platform: { storage: device, locale: undefined },
		languages,
		offered,
		load: ask('first', loadMessages),
		loadLater: ask('later', loadLaterMessages),
		version,
		timers,
	});
	return { i18n, asked, waits, device, checks };
}

/** Lets the promises that settled run on. */
const settled = () => new Promise((resolve) => setTimeout(resolve));

/** What was asked for, as locale and part. */
const parts = (asked: readonly Asked[]): string[] =>
	asked.map(({ locale, part }) => `${locale} ${part}`);

describe('the translations as the page starts', () => {
	it('asks for the texts of the player’s language alone, and is ready once they come', async () => {
		const { i18n, asked } = started({ languages: ['es-CL', 'en'] });
		expect(i18n.locale).toBe('es');
		expect(asked.map(({ locale }) => locale)).toEqual(['es']);
		let ready = false;
		void i18n.ready.then(() => (ready = true));
		await settled();
		expect(ready).toBe(false);
		asked[0]!.settle(true);
		await settled();
		expect(ready).toBe(true);
		expect(i18n.t('language.label')).toBe(translator('es')('language.label'));
	});

	it('shows no text of any language, or a key, before its texts come', () => {
		const { i18n } = started();
		expect(i18n.t('language.label')).toBe('');
	});

	it('takes the saved pick first', () => {
		const { asked } = started({ saved: 'es', languages: ['en-US'] });
		expect(asked.map(({ locale }) => locale)).toEqual(['es']);
	});

	it('takes a language the build offers besides Spanish and English, and lists what it offers', () => {
		const { i18n, asked } = started({ languages: ['pt-BR', 'en'], offered: ['es', 'en', 'pt'] });
		expect(asked.map(({ locale }) => locale)).toEqual(['pt']);
		expect(i18n.offered).toEqual(['es', 'en', 'pt']);
	});

	it('skips a language the build doesn’t offer, saved or the browser’s, as one the app doesn’t have', () => {
		const { i18n, asked } = started({
			saved: 'pt',
			languages: ['pt-BR', 'en-US'],
			offered: ['es', 'en'],
		});
		expect(asked.map(({ locale }) => locale)).toEqual(['en']);
		expect(i18n.offered).toEqual(['es', 'en']);
	});

	it('makes its language’s number format in a task of its own while the texts come, and writes numbers with it', async () => {
		const expected = translator('es')('status.loading', { platform: 12345.5 });
		const made = vi.spyOn(Intl, 'NumberFormat');
		try {
			const { i18n, asked, waits } = started({ languages: ['es-CL'] });
			expect(made).not.toHaveBeenCalled();
			expect(waits.map(({ ms }) => ms)).toEqual([0]);
			waits[0]!.run();
			expect(made).toHaveBeenCalledExactlyOnceWith('es');
			asked[0]!.settle(true);
			await i18n.ready;
			expect(i18n.t('status.loading', { platform: 12345.5 })).toBe(expected);
			expect(made).toHaveBeenCalledOnce();
		} finally {
			made.mockRestore();
		}
	});

	it('asks again, later each time, until the texts come', async () => {
		const { i18n, asked, waits } = started();
		// The first wait is the number format's.
		const retries = () => waits.slice(1);
		asked[0]!.settle(false);
		await settled();
		expect(retries().map(({ ms }) => ms)).toEqual([1000]);
		retries()[0]!.run();
		asked[1]!.settle(false);
		await settled();
		expect(retries().map(({ ms }) => ms)).toEqual([1000, 2000]);
		retries()[1]!.run();
		expect(asked.map(({ locale }) => locale)).toEqual(['en', 'en', 'en']);
		asked[2]!.settle(true);
		await i18n.ready;
		expect(i18n.t('language.label')).toBe('Language');
	});
});

describe('the texts that come after the first screen', () => {
	async function inEnglish() {
		const setup = started({ languages: ['en-US'] });
		setup.asked[0]!.settle(true);
		await setup.i18n.ready;
		return setup;
	}

	it('aren’t asked for as the page starts: the first screen waits for its own alone', async () => {
		const { i18n, asked } = await inEnglish();
		expect(parts(asked)).toEqual(['en first']);
		expect(i18n.t('language.label')).toBe('Language');
	});

	it('come beside the first chunk that waits for them, which settles once both are there', async () => {
		const { i18n, asked } = await inEnglish();
		let came: string | undefined;
		void i18n
			.withLaterTexts(() => Promise.resolve('chunk'))()
			.then((module) => (came = module));
		expect(parts(asked)).toEqual(['en first', 'en later']);
		await settled();
		expect(came).toBeUndefined();
		asked[1]!.settle(true);
		await settled();
		expect(came).toBe('chunk');
		expect(i18n.t('profile.edit')).toBe(translator('en')('profile.edit'));
		expect(i18n.t('language.label')).toBe('Language');
	});

	it('are asked for once by every chunk that waits for them meanwhile, and never again once there', async () => {
		const { i18n, asked } = await inEnglish();
		const waiting = [
			i18n.withLaterTexts(() => Promise.resolve('one'))(),
			i18n.withLaterTexts(() => Promise.resolve('two'))(),
		];
		expect(parts(asked)).toEqual(['en first', 'en later']);
		asked[1]!.settle(true);
		expect(await Promise.all(waiting)).toEqual(['one', 'two']);
		expect(await i18n.withLaterTexts(() => Promise.resolve('three'))()).toBe('three');
		expect(asked).toHaveLength(2);
	});

	it('fail the chunk that waits for them where they can’t come, and are asked for again by the next', async () => {
		const { i18n, asked } = await inEnglish();
		const failed = i18n.withLaterTexts(() => Promise.resolve('chunk'))();
		asked[1]!.settle(false);
		await expect(failed).rejects.toThrow('offline');
		const again = i18n.withLaterTexts(() => Promise.resolve('chunk'))();
		expect(parts(asked)).toEqual(['en first', 'en later', 'en later']);
		asked[2]!.settle(true);
		expect(await again).toBe('chunk');
		expect(i18n.t('profile.edit')).toBe(translator('en')('profile.edit'));
	});

	it('leave a chunk whose code can’t come failed, as before', async () => {
		const { i18n, asked } = await inEnglish();
		const failed = i18n.withLaterTexts(() => Promise.reject(new Error('no code')))();
		asked[1]!.settle(true);
		await expect(failed).rejects.toThrow('no code');
		await settled();
		expect(i18n.t('profile.edit')).toBe(translator('en')('profile.edit'));
	});

	it('are asked for by a text of theirs asked before they came, which shows as they come', async () => {
		const { i18n, asked } = await inEnglish();
		expect(i18n.t('profile.edit')).toBe('');
		expect(i18n.t('account.save')).toBe('');
		expect(parts(asked)).toEqual(['en first', 'en later']);
		asked[1]!.settle(false);
		await settled();
		expect(i18n.t('profile.edit')).toBe('');
		expect(parts(asked)).toEqual(['en first', 'en later', 'en later']);
		asked[2]!.settle(true);
		await settled();
		expect(i18n.t('profile.edit')).toBe(translator('en')('profile.edit'));
		expect(i18n.t('language.label')).toBe('Language');
		expect(asked).toHaveLength(3);
	});

	it('are the language on screen’s, which a switch brought with it', async () => {
		const { i18n, asked } = await inEnglish();
		i18n.setLocale('es');
		asked[1]!.settle(true);
		asked[2]!.settle(true);
		await settled();
		expect(i18n.locale).toBe('es');
		expect(await i18n.withLaterTexts(() => Promise.resolve('chunk'))()).toBe('chunk');
		expect(parts(asked)).toEqual(['en first', 'es first', 'es later']);
		expect(i18n.t('profile.edit')).toBe(translator('es')('profile.edit'));
	});
});

describe('a switch of language', () => {
	async function inEnglish() {
		const setup = started({ languages: ['en-US'] });
		setup.asked[0]!.settle(true);
		await setup.i18n.ready;
		return setup;
	}

	it('keeps the language on screen until all of the new one’s texts come, then switches and remembers it', async () => {
		const { i18n, asked, device } = await inEnglish();
		i18n.setLocale('es');
		expect(i18n.locale).toBe('en');
		expect(i18n.coming).toBe('es');
		expect(parts(asked)).toEqual(['en first', 'es first', 'es later']);
		expect(i18n.t('language.label')).toBe('Language');
		expect(device.items.has('locale')).toBe(false);
		asked[1]!.settle(true);
		await settled();
		expect(i18n.locale).toBe('en');
		asked[2]!.settle(true);
		await settled();
		expect(i18n.locale).toBe('es');
		expect(i18n.coming).toBeUndefined();
		expect(i18n.t('language.label')).toBe(translator('es')('language.label'));
		expect(i18n.t('profile.edit')).toBe(translator('es')('profile.edit'));
		expect(device.items.get('locale')).toBe('es');
	});

	it('asks once for a language already on its way', async () => {
		const { i18n, asked } = await inEnglish();
		i18n.setLocale('es');
		i18n.setLocale('es');
		expect(parts(asked)).toEqual(['en first', 'es first', 'es later']);
	});

	it('says which failed, in the language on screen, and tries again as it’s picked again', async () => {
		const { i18n, asked, device, checks } = await inEnglish();
		i18n.setLocale('es');
		asked[1]!.settle(false);
		await settled();
		// Nothing said until the version watch answers that no newer build is out.
		expect(i18n.coming).toBe('es');
		expect(i18n.failed).toBeUndefined();
		checks[0]!(false);
		await settled();
		expect(i18n.locale).toBe('en');
		expect(i18n.coming).toBeUndefined();
		expect(i18n.failed).toBe('es');
		expect(i18n.outdated).toBeUndefined();
		expect(i18n.t('language.failed')).toBe(translator('en')('language.failed'));
		i18n.setLocale('es');
		expect(i18n.failed).toBeUndefined();
		expect(i18n.coming).toBe('es');
		// The texts that come later, still on their way, aren't asked for twice.
		expect(parts(asked)).toEqual(['en first', 'es first', 'es later', 'es first']);
		asked[3]!.settle(true);
		asked[2]!.settle(true);
		await settled();
		expect(i18n.locale).toBe('es');
		expect(device.items.get('locale')).toBe('es');
	});

	it('says a newer build took its texts away, where the version watch finds one out', async () => {
		const { i18n, asked, device, checks } = await inEnglish();
		i18n.setLocale('es');
		asked[1]!.settle(true);
		asked[2]!.settle(false);
		await settled();
		checks[0]!(true);
		await settled();
		expect(i18n.locale).toBe('en');
		expect(i18n.failed).toBe('es');
		expect(i18n.outdated).toBe(true);
		expect(device.items.has('locale')).toBe(false);
	});

	it('asks the version watch nothing where the texts came', async () => {
		const { i18n, asked, checks } = await inEnglish();
		i18n.setLocale('es');
		asked[1]!.settle(true);
		asked[2]!.settle(true);
		await settled();
		expect(i18n.locale).toBe('es');
		expect(checks).toHaveLength(0);
	});

	it('drops a switch on its way when the player picks the language on screen again', async () => {
		const { i18n, asked } = await inEnglish();
		i18n.setLocale('es');
		i18n.setLocale('en');
		expect(i18n.coming).toBeUndefined();
		asked[1]!.settle(true);
		asked[2]!.settle(true);
		await settled();
		expect(i18n.locale).toBe('en');
	});

	it('switches back at once to a language all of whose texts came already', async () => {
		const { i18n, asked } = await inEnglish();
		void i18n.withLaterTexts(() => Promise.resolve('chunk'))();
		asked[1]!.settle(true);
		i18n.setLocale('es');
		asked[2]!.settle(true);
		asked[3]!.settle(true);
		await settled();
		expect(i18n.locale).toBe('es');
		i18n.setLocale('en');
		expect(i18n.locale).toBe('en');
		expect(asked).toHaveLength(4);
	});

	it('waits for the texts that come later of a language whose first screen’s alone came', async () => {
		const { i18n, asked } = await inEnglish();
		i18n.setLocale('es');
		asked[1]!.settle(true);
		asked[2]!.settle(true);
		await settled();
		i18n.setLocale('en');
		expect(i18n.locale).toBe('es');
		expect(parts(asked)).toEqual(['en first', 'es first', 'es later', 'en later']);
		asked[3]!.settle(true);
		await settled();
		expect(i18n.locale).toBe('en');
		expect(i18n.t('profile.edit')).toBe(translator('en')('profile.edit'));
	});
});
