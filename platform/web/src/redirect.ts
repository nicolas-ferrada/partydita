// Signing in with a provider by sending the whole page to its sign-in and back: the page's address
// carries the player both ways, and brings back how it went.
import type { SignInRedirect } from '@partydita/core';
import { LOGIN_RETURN_PARAMS, readLoginReturn } from '@partydita/protocol';

/** The part of the page's window that a sign-in by redirect uses, so that tests can stand in for it. */
export interface Page {
	readonly location: Pick<Location, 'assign' | 'pathname' | 'search' | 'hash'>;
	readonly history: Pick<History, 'state' | 'replaceState'>;
}

// What a page opened from no sign-in, but to go on to the account screen, drops from its address.
const OPEN: readonly (typeof LOGIN_RETURN_PARAMS)[number][] = ['open'];

/** The sign-in by redirect on the page that `page` returns, read only once it's used. */
export function createSignInRedirect(page: () => Page): SignInRedirect {
	let taken = false;
	return {
		go: (url) => page().location.assign(url),
		takeReturn() {
			if (taken) return undefined;
			taken = true;
			const { location, history } = page();
			const back = readLoginReturn(location.search);
			// A page opened with the account screen but from no sign-in, as the site's page on deleting
			// an account links it, goes on there as one that came back to it, and keeps a room it was
			// opened with, which its own link reads. One opened with neither keeps its address.
			const bare = back.outcome === undefined;
			const read = bare ? (back.open === undefined ? undefined : { open: back.open }) : back;
			if (read === undefined) return undefined;
			const rest = withoutLoginReturn(location.search, bare ? OPEN : LOGIN_RETURN_PARAMS);
			try {
				history.replaceState(history.state, '', `${location.pathname}${rest}${location.hash}`);
			} catch {
				// Nothing to do: a browser may refuse it, as Safari does past a number of calls. The
				// return still counts once on this page.
			}
			return read;
		},
	};
}

/**
 * A page's query without a sign-in's return parameters, or only `names` of them: with its `?`, or
 * empty when none is left.
 */
export function withoutLoginReturn(
	search: string,
	names: readonly string[] = LOGIN_RETURN_PARAMS,
): string {
	const params = new URLSearchParams(search);
	for (const name of names) params.delete(name);
	const rest = params.toString();
	return rest === '' ? '' : `?${rest}`;
}
