import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import {
	parseOAuthRedirect,
	pickUpWebSignIn,
	startWebSignIn,
	WEB_SIGN_IN_START_ERROR_CODES,
	type WebSignInStartErrorCode,
} from './webSignIn';

const url = 'https://discord.com/oauth2/authorize?client_id=1&response_type=code';

describe('parseOAuthRedirect', () => {
	it('reads the provider’s URL, ignoring fields it doesn’t know', () => {
		expect(parseOAuthRedirect({ url })).toEqual({ url });
		expect(parseOAuthRedirect({ url, provider: 'discord' })).toEqual({ url });
	});

	it('refuses anything but an https URL to navigate to', () => {
		for (const body of [{}, { url: 1 }, { url: 'javascript:alert(1)' }, { url: 'http://x.test' }]) {
			expect(() => parseOAuthRedirect(body)).toThrow(ProtocolError);
		}
	});
});

describe('the sign-in by redirect', () => {
	it('starts at each provider’s path, with the guest’s session if there is one', () => {
		expect(startWebSignIn('google')).toMatchObject({
			method: 'POST',
			path: '/api/auth/google/start',
			session: 'optional',
			body: {},
		});
		expect(startWebSignIn('discord', { intent: 'link', open: 'account' })).toMatchObject({
			path: '/api/auth/discord/start',
			body: { intent: 'link', open: 'account' },
		});
		const code: WebSignInStartErrorCode = 'link_needs_account';
		// @ts-expect-error: starting a sign-in never answers it.
		const other: WebSignInStartErrorCode = 'account_in_use';
		expect(WEB_SIGN_IN_START_ERROR_CODES).toContain(code);
		expect(WEB_SIGN_IN_START_ERROR_CODES).not.toContain(other);
	});

	it('picks up the session with no session of its own', () => {
		expect(pickUpWebSignIn()).toMatchObject({ path: '/api/auth/handoff', session: 'none' });
	});
});
