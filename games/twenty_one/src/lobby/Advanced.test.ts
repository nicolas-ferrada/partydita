// 21's advanced options drawn to HTML from the options the room holds, as the production client's
// form: the hands it offers, the time to decide and the double last hand, each showing what the room
// holds.
import type { TwentyOneOptions } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { kit, translatorOf } from '../fixtures';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Advanced from './Advanced.svelte';

/** 21's options as the room holds them at the normal pace, defaults filled in. */
const HELD: TwentyOneOptions = { hands: 10, decideSec: 20, doubleLast: true };

/** The options' HTML, without the markers Svelte leaves for hydration. */
const draw = (
	options: Partial<TwentyOneOptions> = {},
	texts: Readonly<Record<keyof typeof en, string>> = en,
): string =>
	render(Advanced, {
		props: { t: translatorOf(texts), kit, options: { ...HELD, ...options }, onchange() {} },
	}).body.replace(/<!--.*?-->/g, '');

/** The choices of a row of segments, by its label, each as it reads, with the pressed one marked. */
function segmentsOf(html: string, label: string): string[] {
	const row = new RegExp(`aria-label="${label}">([\\s\\S]*?)</div>`).exec(html)?.[1] ?? '';
	return [...row.matchAll(/aria-pressed="(true|false)"[^>]*>([^<]*)</g)].map(
		([, pressed, name = '']) => `${name.trim()}${pressed === 'true' ? ' *' : ''}`,
	);
}

describe('21’s advanced options', () => {
	it('offer the hands the production client offers, the room’s pressed', () => {
		expect(segmentsOf(draw(), en['option.hands'])).toEqual(['5', '10 *', '15']);
		expect(segmentsOf(draw({ hands: 15 }), en['option.hands'])).toEqual(['5', '10', '15 *']);
	});

	it('press none where the room holds a number they don’t offer, as a Zapping’s one hand', () => {
		expect(segmentsOf(draw({ hands: 1 }), en['option.hands'])).toEqual(['5', '10', '15']);
	});

	it('offer the time to decide in seconds, the room’s pressed', () => {
		expect(segmentsOf(draw({ decideSec: 15 }), en['option.decideSec'])).toEqual([
			kit('kit.seconds', { seconds: 10 }),
			`${kit('kit.seconds', { seconds: 15 })} *`,
			kit('kit.seconds', { seconds: 20 }),
			kit('kit.seconds', { seconds: 30 }),
		]);
	});

	it('turn the double last hand on and off as the room holds it', () => {
		expect(draw()).toMatch(/role="switch" aria-checked="true"/);
		expect(draw({ doubleLast: false })).toMatch(/role="switch" aria-checked="false"/);
		expect(draw()).toContain(en['option.doubleLast']);
	});

	it('name each option in the player’s language', () => {
		const html = draw({}, es);
		for (const key of ['option.hands', 'option.decideSec', 'option.doubleLast'] as const) {
			expect(html, key).toContain(es[key]);
		}
	});
});
