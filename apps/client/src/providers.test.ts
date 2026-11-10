// What each provider's button says: Google's, whatever it does, one of the three texts its
// branding guidelines allow; Discord's, what the press does.
import { translator } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { PROVIDER_BUTTON_TEXTS, PROVIDER_NAMES, type ProviderAction } from './providers';

const ACTIONS: readonly ProviderAction[] = ['continue', 'signIn', 'link'];
const t = translator('en');
const text = (provider: 'discord' | 'google', action: ProviderAction): string =>
	t(PROVIDER_BUTTON_TEXTS[provider][action], { provider: t(PROVIDER_NAMES[provider]) });

describe("the providers' buttons' texts", () => {
	it('are always one Google allows on its button', () => {
		const allowed = ['Sign in with Google', 'Sign up with Google', 'Continue with Google'];
		for (const action of ACTIONS) expect(allowed, action).toContain(text('google', action));
	});

	it('say what the press does on Discord’s', () => {
		expect(ACTIONS.map((action) => text('discord', action))).toEqual([
			'Continue with Discord',
			'Sign in with Discord',
			'Link Discord',
		]);
	});
});
