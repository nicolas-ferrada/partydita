import { describe, expect, it } from 'vitest';
import { createBlockedLink } from './blockedLink';

const ADDRESS = 'https://example.com/terms?lang=en';

describe('createBlockedLink', () => {
	it('shows no address at first', () => {
		const link = createBlockedLink();
		expect(link.shown).toBeUndefined();
	});

	it('shows the address it’s given, to its subscribers too, until it closes', () => {
		const link = createBlockedLink();
		const seen: (string | undefined)[] = [];
		link.subscribe((address) => seen.push(address));
		link.show(ADDRESS);
		expect(link.shown).toBe(ADDRESS);
		link.close();
		expect(link.shown).toBeUndefined();
		expect(seen).toEqual([undefined, ADDRESS, undefined]);
	});

	it('takes Back while it shows an address, and closes', () => {
		const link = createBlockedLink();
		link.show(ADDRESS);
		expect(link.back()).toBe(true);
		expect(link.shown).toBeUndefined();
	});

	it('leaves Back alone while it shows none', () => {
		expect(createBlockedLink().back()).toBe(false);
	});
});
