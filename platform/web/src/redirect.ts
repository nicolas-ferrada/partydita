// Signing in with a provider by sending the whole page to its sign-in and back: the page's address
// carries the player both ways, and brings back how it went.
import type { SignInRedirect } from '@partydita/core';
import { LOGIN_RETURN_PARAMS, readLoginReturn } from '@partydita/protocol';

/** The part of the page's window that a sign-in by redirect uses, so that tests can stand in for it. */
export interface Page {
	readonly location: Pick<Location, 'assign' | 'pathname' | 'search' | 'hash'>;
	readonly history: Pick<History, 'state' | 'replaceState'>;
}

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
			// A page opened with a room or the account screen, but from no sign-in, keeps its address.
			if (back.outcome === undefined) return undefined;
			const rest = withoutLoginReturn(location.search);
			try {
				history.replaceState(history.state, '', `${location.pathname}${rest}${location.hash}`);
			} catch {
				// Nothing to do: a browser may refuse it, as Safari does past a number of calls. The
				// return still counts once on this page.
			}
			return back;
		},
	};
}

/** A page's query without a sign-in's return parameters: with its `?`, or empty when none is left. */
export function withoutLoginReturn(search: string): string {
	const params = new URLSearchParams(search);
	for (const name of LOGIN_RETURN_PARAMS) params.delete(name);
	const rest = params.toString();
	return rest === '' ? '' : `?${rest}`;
}
