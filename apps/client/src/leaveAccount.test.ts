import { describe, expect, it } from 'vitest';
import { leaveOffer } from './leaveAccount';

describe('leaveOffer', () => {
	it('offers an account every way out where the platform has an entry', () => {
		expect(leaveOffer('user', true)).toEqual({ logOut: true, everywhere: true });
	});

	it('offers an account only logging out everywhere where the platform signs it in by itself', () => {
		expect(leaveOffer('user', false)).toEqual({ logOut: false, everywhere: true });
	});

	it('never offers a guest to log out, anywhere', () => {
		expect(leaveOffer('guest', true)).toEqual({ logOut: false, everywhere: false });
		expect(leaveOffer('guest', false)).toEqual({ logOut: false, everywhere: false });
	});
});
