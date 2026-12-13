// A public room's ways to other rooms, drawn to HTML: "Other rooms", a room in each other language
// the build offers, named in its own language, with how many play in it now, said in full to
// screen readers, and the player's own room where home is it; why the way pressed went nowhere,
// under it alone; and nothing out of a public room.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import OtherRooms from './OtherRooms.svelte';
import type { PeopleCounts } from './publicPeople';
import type { WaysState } from './publicWays';
import type { Home } from './rooms';

const holding = <Value>(value: Value) => ({
	subscribe(run: (value: Value) => void) {
		run(value);
		return () => {};
	},
	state: value,
});

const IN_ENGLISH: WaysState = { room: 'en', streaming: false };

function draw(
	state: WaysState,
	{
		locale = 'en',
		counts,
		home = 'mine',
		offered = LOCALES,
	}: {
		locale?: Locale;
		counts?: PeopleCounts;
		home?: Home;
		offered?: readonly Locale[];
	} = {},
): string {
	const i18n: I18n = { locale, offered, t: translator(locale), setLocale() {} };
	return render(OtherRooms, {
		props: {
			i18n,
			ways: { ...holding(state), go: () => Promise.resolve(undefined) },
			people: { ...holding(counts), watch: () => () => {} },
			home,
		},
	})
		.body.replace(/<!--.*?-->/g, '')
		.replace(/>\s+</g, '><');
}

/** Each way's row, as HTML, in its order. */
const rowsOf = (html: string): string[] =>
	[...html.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, row]) => row ?? '');

/** What screen readers hear of some HTML: its text, without what's hidden from them. */
const heard = (html: string): string =>
	html
		.replace(/<svg.*?<\/svg>/gs, '')
		.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

describe('OtherRooms', () => {
	it('offers a room in each other language, in its own words, then the own room', () => {
		const html = draw(IN_ENGLISH, { locale: 'es' });
		expect(html).toMatch(/<h3[^>]*>Otras salas<\/h3>/);
		const rows = rowsOf(html);
		expect(rows).toHaveLength(3);
		expect(rows[0]).toMatch(/<span class="name[^"]*" lang="es">Ir a una sala en español<\/span>/);
		expect(rows[1]).toMatch(
			/<span class="name[^"]*" lang="pt-BR">Ir para uma sala em português<\/span>/,
		);
		expect(heard(rows[2] ?? '')).toBe('Crear sala privada');
		expect(html).not.toContain('Go to a room in English');
	});

	it('says how many play in each, nobody included, in full to screen readers', () => {
		const rows = rowsOf(draw(IN_ENGLISH, { counts: { es: 12, en: 3, pt: 0 } }));
		expect(heard(rows[0] ?? '')).toBe('Ir a una sala en español 12 people playing now');
		expect(heard(rows[1] ?? '')).toBe('Ir para uma sala em português Nobody playing now');
		// The number it shows, beside the people's icon.
		expect(rows[0]).toMatch(/<span aria-hidden="true">12<\/span>/);
	});

	it('leaves out a language the server doesn’t count, and one the build doesn’t offer', () => {
		const counted = rowsOf(draw(IN_ENGLISH, { counts: { es: 12, en: 3 } }));
		expect(counted.map(heard)).toEqual([
			'Ir a una sala en español 12 people playing now',
			'Create a private room',
		]);
		const built = rowsOf(draw(IN_ENGLISH, { offered: ['es', 'en'] }));
		expect(built.map(heard)).toEqual(['Ir a una sala en español', 'Create a private room']);
	});

	it('offers the own room alone in streamer mode, and no own room inside an Activity', () => {
		expect(rowsOf(draw({ ...IN_ENGLISH, streaming: true })).map(heard)).toEqual([
			'Create a private room',
		]);
		expect(rowsOf(draw(IN_ENGLISH, { home: 'activity' })).map(heard)).toEqual([
			'Ir a una sala en español',
			'Ir para uma sala em português',
		]);
		// Neither: nothing, not even its heading.
		expect(draw({ ...IN_ENGLISH, streaming: true }, { home: 'activity' })).toBe('');
	});

	it('shows nothing out of a public room', () => {
		expect(draw({ streaming: false })).toBe('');
	});

	it('is busy on the way pressed while it looks, and says why none came under it alone', () => {
		const finding = rowsOf(
			draw({ ...IN_ENGLISH, look: { place: 'panel', to: 'es', finding: true } }),
		);
		expect(finding[0]).toContain('aria-busy="true"');
		expect(finding[1]).not.toContain('aria-busy');
		const failed = rowsOf(
			draw({
				...IN_ENGLISH,
				look: { place: 'panel', to: 'mine', finding: false, failure: 'room.tooManyRooms' },
			}),
		);
		expect(failed[2]).toMatch(
			/<\/button><p class="failure[^"]*" role="alert">You’ve created too many rooms lately/,
		);
		expect(failed.slice(0, 2).join('')).not.toContain('role="alert"');
		// Pressed in the settings: not the panel's to say.
		const elsewhere = draw({
			...IN_ENGLISH,
			look: { place: 'settings', to: 'es', finding: false, failure: 'failure.wait' },
		});
		expect(elsewhere).not.toContain('role="alert"');
	});
});
