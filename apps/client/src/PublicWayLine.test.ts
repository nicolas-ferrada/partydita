// The settings' way out of a public room, drawn to HTML: the room's language by its own name, and
// the way to a room in the one picked, in its words; busy while it looks, and why none came under
// it; nothing in the room's language, out of a public room or in streamer mode.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { WaysState } from './publicWays';
import PublicWayLine from './PublicWayLine.svelte';

const IN_ENGLISH: WaysState = { room: 'en', streaming: false };

function draw(state: WaysState, locale: Locale = 'es'): string {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(PublicWayLine, {
		props: {
			i18n,
			ways: {
				subscribe: (run: (state: WaysState) => void) => (run(state), () => {}),
				state,
				go: () => Promise.resolve(undefined),
			},
		},
	})
		.body.replace(/<!--.*?-->/g, '')
		.replace(/>\s+</g, '><');
}

describe('PublicWayLine', () => {
	it('names the room’s language in itself, and offers a room in the one picked', () => {
		const html = draw(IN_ENGLISH);
		expect(html).toMatch(/<span class="label[^"]*">Idioma de esta sala<\/span>/);
		expect(html).toMatch(/<span class="room[^"]*" lang="en">English<\/span>/);
		expect(html).toMatch(/<button[^>]*>Ir a una sala en español<\/button>/);
		expect(html).not.toContain('role="alert"');
	});

	it('shows nothing in the room’s language, out of a public room, or in streamer mode', () => {
		expect(draw(IN_ENGLISH, 'en')).toBe('');
		expect(draw({ streaming: false })).toBe('');
		expect(draw({ ...IN_ENGLISH, streaming: true })).toBe('');
	});

	it('is busy while it looks, and says why none came under it, its press going again', () => {
		expect(draw({ ...IN_ENGLISH, look: { place: 'settings', to: 'es', finding: true } })).toMatch(
			/<button[^>]*aria-busy="true"[^>]*>Ir a una sala en español<\/button>/,
		);
		const failed = draw({
			...IN_ENGLISH,
			look: { place: 'settings', to: 'es', finding: false, failure: 'room.serversFull' },
		});
		expect(failed).toMatch(
			/Ir a una sala en español<\/button><p class="failure[^"]*" role="alert">Los servidores/,
		);
		expect(failed).not.toContain('aria-busy');
	});
});
