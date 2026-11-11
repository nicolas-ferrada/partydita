import { describe, expect, it } from 'vitest';
import { createSignInRedirect, withoutLoginReturn, type Page } from './redirect';

/** A page at `address`, which records where it was sent and each address it was given. */
function pageAt(address: string, refuses = false) {
	const url = new URL(address, 'https://partydita.test');
	const sentTo: string[] = [];
	const replaced: { readonly state: unknown; readonly url: string }[] = [];
	const state = { kept: true };
	const page: Page = {
		location: {
			assign: (to) => void sentTo.push(String(to)),
			pathname: url.pathname,
			search: url.search,
			hash: url.hash,
		},
		history: {
			state,
			replaceState: (next, _unused, to) => {
				if (refuses) throw new Error('SecurityError');
				replaced.push({ state: next, url: String(to) });
			},
		},
	};
	let reads = 0;
	const redirect = createSignInRedirect(() => {
		reads += 1;
		return page;
	});
	return { redirect, sentTo, replaced, state, reads: () => reads };
}

describe('createSignInRedirect', () => {
	it('sends the whole page to the provider', () => {
		const { redirect, sentTo } = pageAt('/');
		redirect.go('https://discord.com/oauth2/authorize?client_id=1');
		expect(sentTo).toEqual(['https://discord.com/oauth2/authorize?client_id=1']);
	});

	it('reads nothing of the page until it’s used', () => {
		const { reads } = pageAt('/?login=discord');
		expect(reads()).toBe(0);
	});

	it('takes a sign-in’s return once, and removes it from the address', () => {
		const { redirect, replaced, state } = pageAt('/?login=google&open=account#top');
		expect(redirect.takeReturn()).toEqual({ outcome: { kind: 'signed-in' }, open: 'account' });
		expect(replaced).toEqual([{ state, url: '/#top' }]);
		expect(redirect.takeReturn()).toBeUndefined();
		expect(replaced).toHaveLength(1);
	});

	it('keeps the address’s other parameters', () => {
		const { redirect, replaced } = pageAt(
			'/?utm_source=x&login=discord&login_error=consent_required&room=ABCD',
		);
		expect(redirect.takeReturn()).toEqual({
			outcome: { kind: 'consent-required' },
			room: 'ABCD',
		});
		expect(replaced.map(({ url }) => url)).toEqual(['/?utm_source=x']);
	});

	it('takes a failure’s code', () => {
		const { redirect, replaced } = pageAt('/?login_error=login_denied');
		expect(redirect.takeReturn()).toEqual({ outcome: { kind: 'failed', error: 'login_denied' } });
		expect(replaced.map(({ url }) => url)).toEqual(['/']);
	});

	it('leaves the address of a page that isn’t a sign-in’s return alone', () => {
		for (const address of ['/', '/?room=ABCD', '/?open=other&lang=es', '/?open=']) {
			const { redirect, replaced } = pageAt(address);
			expect(redirect.takeReturn()).toBeUndefined();
			expect(replaced).toEqual([]);
		}
	});

	it('takes a page opened with the account screen from no sign-in once, dropping only that', () => {
		const { redirect, replaced, state } = pageAt('/?open=account#top');
		expect(redirect.takeReturn()).toEqual({ open: 'account' });
		expect(replaced).toEqual([{ state, url: '/#top' }]);
		expect(redirect.takeReturn()).toBeUndefined();
		expect(replaced).toHaveLength(1);
	});

	it('keeps the room such a page was opened with in its address, for its own link', () => {
		const { redirect, replaced } = pageAt('/?room=ABCD&open=account&lang=es');
		expect(redirect.takeReturn()).toEqual({ open: 'account' });
		expect(replaced.map(({ url }) => url)).toEqual(['/?room=ABCD&lang=es']);
	});

	it('still takes the return when the browser refuses to change the address', () => {
		const { redirect } = pageAt('/?login=discord', true);
		expect(redirect.takeReturn()).toEqual({ outcome: { kind: 'signed-in' } });
		expect(redirect.takeReturn()).toBeUndefined();
	});
});

describe('withoutLoginReturn', () => {
	it('removes every parameter a sign-in’s return sets, and keeps the rest', () => {
		expect(withoutLoginReturn('?login=discord&login_error=x&room=ABCD&open=account')).toBe('');
		expect(withoutLoginReturn('?a=1&login=discord&b=2')).toBe('?a=1&b=2');
		expect(withoutLoginReturn('login=discord&a=1')).toBe('?a=1');
		expect(withoutLoginReturn('')).toBe('');
	});

	it('removes only the parameters it’s given', () => {
		expect(withoutLoginReturn('?room=ABCD&open=account', ['open'])).toBe('?room=ABCD');
	});
});
