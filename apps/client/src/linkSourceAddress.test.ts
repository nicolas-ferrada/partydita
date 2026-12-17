import { describe, expect, it } from 'vitest';
import { dropLinkSourceFromAddress } from './linkSourceAddress';
import type { AddressPage } from './roomAddress';

/** A page at `address`, which records each address the history is told to show. */
function fakePage(address: string, refuse = false) {
	const url = new URL(address, 'https://partydita.com');
	const shown: string[] = [];
	const page: AddressPage = {
		location: {
			get pathname() {
				return url.pathname;
			},
			get search() {
				return url.search;
			},
			get hash() {
				return url.hash;
			},
		},
		history: {
			state: { kept: true },
			replaceState(state: unknown, _unused: string, next?: string | URL | null) {
				if (refuse) throw new DOMException('Too many calls', 'SecurityError');
				expect(state).toEqual({ kept: true });
				const target = new URL(String(next), url);
				url.pathname = target.pathname;
				url.search = target.search;
				url.hash = target.hash;
				shown.push(`${url.pathname}${url.search}${url.hash}`);
			},
		},
	};
	return { page, shown };
}

describe('dropLinkSourceFromAddress', () => {
	it("takes an ad's source out, leaving the bare address", () => {
		const { page, shown } = fakePage('/?from=ad-tiktok');
		dropLinkSourceFromAddress(page);
		expect(shown).toEqual(['/']);
	});

	it('keeps the room an invite opens and everything else, the hash too', () => {
		const { page, shown } = fakePage('/?room=MTSS&from=invite&lang=es#top');
		dropLinkSourceFromAddress(page);
		expect(shown).toEqual(['/?room=MTSS&lang=es#top']);
	});

	it('leaves an address without a source alone', () => {
		const { page, shown } = fakePage('/?room=MTSS');
		dropLinkSourceFromAddress(page);
		expect(shown).toEqual([]);
	});

	it('goes on where the browser refuses to change the address', () => {
		const { page, shown } = fakePage('/?from=ad-ig', true);
		expect(() => dropLinkSourceFromAddress(page)).not.toThrow();
		expect(shown).toEqual([]);
	});
});
