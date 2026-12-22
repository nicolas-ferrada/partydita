// The character over the entry drawn to HTML: the look it shows is the one it tells the entry to
// save, and the nickname over it is the field's, as the field has it.
import { LOCALES, translator } from '@partydita/core';
import type { ApiRequest, AuthResult } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import EntryCharacter from './EntryCharacter.svelte';
import { pickLook } from './entryLook';

const I18N: I18n = { locale: 'es', offered: LOCALES, t: translator('es'), setLocale() {} };

/** The character drawn with `nickname` in the field, and what it told the entry to save. */
function draw(nickname: string) {
	const told: (ApiRequest<AuthResult, string> | undefined)[] = [];
	const { body } = render(EntryCharacter, {
		props: {
			i18n: I18N,
			nickname,
			top: 56,
			threeD: false,
			waves: 0,
			random: () => 0.42,
			onLook: (save) => told.push(save),
		},
	});
	return { html: body.replace(/<!--.*?-->/gs, ''), told };
}

describe('EntryCharacter', () => {
	it('tells the entry, once, to save the look it shows', () => {
		const { html, told } = draw('Taco Bailarín');
		expect(told).toEqual([pickLook(() => 0.42).save]);
		expect(html).toContain('role="img"');
		expect(html).toContain(`aria-label="${I18N.t('account.characterPreview')}"`);
	});

	it('writes the field’s nickname over the character, which screen readers hear from the field', () => {
		expect(draw('Taco Bailarín').html).toMatch(
			/<p class="name[^"]*" aria-hidden="true">Taco Bailarín<\/p>/,
		);
		expect(draw('  Luna  ').html).toMatch(/>Luna<\/p>/);
	});

	it('writes no name while the field is empty', () => {
		expect(draw('   ').html).not.toContain('class="name');
	});
});
