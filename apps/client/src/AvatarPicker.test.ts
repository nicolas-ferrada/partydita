// The avatar picker drawn to HTML: its choices are choices rather than the player, so none wears the
// ring of the player's rank, whatever their level.
import { LOCALES, translator } from '@partydita/core';
import type { Me } from '@partydita/protocol';
import { provideLevels, type I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { afterEach, describe, expect, it } from 'vitest';
import { avatarOptions } from './avatarChoices';
import AvatarPicker from './AvatarPicker.svelte';

const ID = '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11';

const ME: Me = {
	user: { id: ID, name: 'Luna', kind: 'user', avatar: null, character: null, level: 20 },
	avatar: { choice: 'initial', photos: [{ provider: 'discord', key: 'u:discord1' }] },
	accounts: [{ provider: 'discord' }],
};

const i18n: I18n = { locale: 'en', offered: LOCALES, t: translator('en'), setLocale() {} };

afterEach(() => provideLevels(undefined));

describe('AvatarPicker', () => {
	it('puts none of its choices in the ring of the player’s rank', () => {
		provideLevels({
			subscribe(run) {
				run(new Map([[ID, 20]]));
				return () => {};
			},
		});
		const html = render(AvatarPicker, {
			props: {
				i18n,
				// Nothing is picked: the picker is only drawn.
				session: { replaceWith: () => new Promise<never>(() => {}) },
				playerId: ID,
				nickname: 'Luna',
				options: avatarOptions(ME),
				marked: 'initial',
				onSaved: () => {},
				onMaintenance: () => {},
			},
		}).body;
		expect(html.match(/class="avatar\b/g)).toHaveLength(avatarOptions(ME).length);
		expect(html).not.toContain('--ring');
	});
});
