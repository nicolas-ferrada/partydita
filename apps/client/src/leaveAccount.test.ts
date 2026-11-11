import { describe, expect, it } from 'vitest';
import { leaveOffer } from './leaveAccount';

describe('leaveOffer', () => {
	it('offers an account every way out where the platform has an entry', () => {
		expect(leaveOffer('user', true)).toEqual({
			logOut: true,
			everywhere: true,
			platformAccount: false,
		});
	});

	it('offers an account only logging out everywhere where the platform signs it in by itself, and says why', () => {
		expect(leaveOffer('user', false)).toEqual({
			logOut: false,
			everywhere: true,
			platformAccount: true,
		});
	});

	it('never offers a guest to log out, anywhere, nor says why', () => {
		const none = { logOut: false, everywhere: false, platformAccount: false };
		expect(leaveOffer('guest', true)).toEqual(none);
		expect(leaveOffer('guest', false)).toEqual(none);
	});
});
