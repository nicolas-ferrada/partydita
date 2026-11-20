// The writing's close drawn to HTML, in English and Spanish: who called STOP!, or that the time is
// up, and each way the player's last save can go, in its own words, "Try again" only where it may
// not have gone through.
import { ICONS as KIT_ICONS } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { kit, playOf, translatorOf } from '../fixtures';
import { ICONS } from '../icons';
import type { Delivery } from '../sheet';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Closing from './Closing.svelte';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) };

const draw = (
	t: (typeof LANGUAGES)['en'],
	delivery: Delivery,
	by: string | null = 'Beto',
): string =>
	render(Closing, {
		props: { round: 2, by, delivery, play: playOf(t), onretry() {} },
	}).body.replace(/<!--.*?-->/g, '');

const escaped = (text: string): string => text.replace(/&/g, '&amp;').replace(/'/g, '&#39;');

describe('Closing', () => {
	it('says who called STOP!, or that the time is up, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			expect(draw(t, 'sending'), language).toContain(t('closing.bastaBy', { name: 'Beto' }));
			const timeUp = draw(t, 'sending', null);
			expect(timeUp, language).toContain(escaped(t('closing.timeUp')));
			expect(timeUp, language).not.toContain(t('closing.bastaBy', { name: 'Beto' }));
		}
	});

	it('says how the last save went, each way in its own words, in each language', () => {
		const ways = {
			sending: 'closing.sending',
			sent: 'closing.sent',
			late: 'closing.late',
			unsure: 'closing.unsure',
		} as const;
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const [delivery, key] of Object.entries(ways)) {
				const html = draw(t, delivery as Delivery);
				const said = `${language} ${delivery}`;
				expect(html, said).toContain(escaped(t(key)));
				for (const other of Object.values(ways)) {
					if (other !== key) expect(html, said).not.toContain(escaped(t(other)));
				}
			}
		}
	});

	it('offers “Try again” only where the last save may not have gone through', () => {
		const t = LANGUAGES.en;
		expect(draw(t, 'unsure')).toContain(kit('kit.retry'));
		for (const delivery of ['sending', 'sent', 'late'] as const) {
			expect(draw(t, delivery), delivery).not.toContain(kit('kit.retry'));
		}
	});

	it('shows the answers sent with a check, in success, and on their way otherwise', () => {
		const t = LANGUAGES.en;
		const sent = draw(t, 'sent');
		expect(sent).toContain(KIT_ICONS.check.d);
		expect(sent).toMatch(/class="said [^"]*sent/);
		for (const delivery of ['sending', 'late', 'unsure'] as const) {
			const html = draw(t, delivery);
			expect(html, delivery).toContain(ICONS.cloudUpload.d);
			expect(html, delivery).not.toContain(KIT_ICONS.check.d);
			expect(html, delivery).not.toMatch(/class="said [^"]*sent/);
		}
	});
});
