import type { SessionState } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { wayToAccount } from './accountReturn';
import { createMenu } from './menu';
import type { Destination, WebSignInState } from './webSignIn';

/** A sign-in that came back saying `destination`, whose state the test moves. */
function fakeSignIn(destination: Destination, first: WebSignInState) {
	let state = first;
	const runs = new Set<(state: WebSignInState) => void>();
	const set = (next: WebSignInState) => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	return {
		destination,
		get state() {
			return state;
		},
		subscribe(run: (state: WebSignInState) => void) {
			runs.add(run);
			run(state);
			return () => void runs.delete(run);
		},
		set,
		dismiss() {
			if (state.kind === 'failed') set({ kind: 'idle' });
		},
	};
}

const PLAYER: SessionState = {
	user: { id: 'id', name: 'Luna', kind: 'user', avatar: null, character: null, level: 1 },
	claims: { aud: 'session', sub: 'id', name: 'Luna', kind: 'user', exp: 1_784_000_000 },
	consent: true,
};

/** Follows the way to the account screen for `webSignIn`, with a player in or none, counting each opening. */
function setup(
	webSignIn: ReturnType<typeof fakeSignIn>,
	player: SessionState = PLAYER,
	checked?: Promise<unknown>,
) {
	let state = player;
	const sessionRuns = new Set<(state: SessionState) => void>();
	const session = {
		get state() {
			return state;
		},
		subscribe(run: (state: SessionState) => void) {
			sessionRuns.add(run);
			run(state);
			return () => void sessionRuns.delete(run);
		},
	};
	const setSession = (next: SessionState) => {
		state = next;
		for (const run of [...sessionRuns]) run(state);
	};
	const menu = createMenu();
	let opened = 0;
	const account = {
		subscribe: menu.subscribe,
		get open() {
			return menu.open;
		},
		setOpen(open: boolean) {
			if (open) opened += 1;
			menu.setOpen(open);
		},
	};
	const way = wayToAccount({ webSignIn, session, account, ...(checked ? { checked } : {}) });
	const waits: boolean[] = [];
	way.subscribe((now) => waits.push(now));
	return {
		account,
		way,
		waits,
		opened: () => opened,
		signOut: () => setSession(null),
		signIn: () => setSession(PLAYER),
	};
}

describe('wayToAccount', () => {
	it('waits for a saved session to be checked, and keeps the way where the server no longer takes it', async () => {
		let check = (): void => {};
		const checked = new Promise<void>((resolve) => (check = resolve));
		const webSignIn = fakeSignIn({ open: 'account' }, { kind: 'idle' });
		const { opened, signIn, signOut, way } = setup(webSignIn, PLAYER, checked);
		expect(opened()).toBe(0);
		// The start's renewal finds the saved session dead, and forgets it.
		signOut();
		check();
		await checked;
		expect(opened()).toBe(0);
		expect(way.waits).toBe(true);
		signIn();
		expect(opened()).toBe(1);
		expect(way.waits).toBe(false);
	});

	it('opens it once a saved session is checked and still holds', async () => {
		let check = (): void => {};
		const checked = new Promise<void>((resolve) => (check = resolve));
		const { opened } = setup(fakeSignIn({ open: 'account' }, { kind: 'idle' }), PLAYER, checked);
		expect(opened()).toBe(0);
		check();
		await checked;
		expect(opened()).toBe(1);
	});

	it('opens the account screen once the session the sign-in left is picked up, once', () => {
		const webSignIn = fakeSignIn({ open: 'account' }, { kind: 'signingIn' });
		const { opened, way } = setup(webSignIn);
		expect(opened()).toBe(0);
		expect(way.waits).toBe(true);
		webSignIn.set({ kind: 'idle' });
		webSignIn.set({ kind: 'failed', text: 'signIn.expired' });
		expect(opened()).toBe(1);
		expect(way.waits).toBe(false);
	});

	it('opens it to show why a sign-in failed, for a player who’s in', () => {
		const webSignIn = fakeSignIn(
			{ open: 'account' },
			{ kind: 'failed', text: 'signIn.accountInUse' },
		);
		expect(setup(webSignIn).opened()).toBe(1);
	});

	it('waits while the sign-in waits for the terms', () => {
		const webSignIn = fakeSignIn({ open: 'account' }, { kind: 'terms' });
		const { opened } = setup(webSignIn);
		expect(opened()).toBe(0);
		webSignIn.set({ kind: 'idle' });
		expect(opened()).toBe(1);
	});

	it('opens nothing for a player who isn’t in once it’s over, and waits for them', () => {
		const webSignIn = fakeSignIn({ open: 'account' }, { kind: 'signingIn' });
		const { opened, signOut, way } = setup(webSignIn);
		signOut();
		webSignIn.set({ kind: 'failed', text: 'signIn.expired' });
		webSignIn.set({ kind: 'idle' });
		expect(opened()).toBe(0);
		expect(way.waits).toBe(true);
	});

	it('opens it at once on a page opened with it, for a player who’s in', () => {
		const webSignIn = fakeSignIn({ open: 'account' }, { kind: 'idle' });
		const { opened, waits } = setup(webSignIn);
		expect(opened()).toBe(1);
		expect(waits).toEqual([false]);
	});

	it('waits on such a page for a player who isn’t in, and opens it once they are, once', () => {
		const webSignIn = fakeSignIn({ open: 'account' }, { kind: 'idle' });
		const { opened, waits, signIn, signOut, account } = setup(webSignIn, null);
		expect(opened()).toBe(0);
		expect(waits).toEqual([true]);
		signIn();
		expect(opened()).toBe(1);
		expect(waits).toEqual([true, false]);
		account.setOpen(false);
		signOut();
		signIn();
		expect(opened()).toBe(1);
		expect(waits).toEqual([true, false]);
	});

	it('opens nothing, and never waits, where the page doesn’t go on to the account screen', () => {
		for (const destination of [{}, { room: 'ABCD' }]) {
			const webSignIn = fakeSignIn(destination, { kind: 'signingIn' });
			const { opened, signIn, waits } = setup(webSignIn, null);
			webSignIn.set({ kind: 'idle' });
			signIn();
			expect(opened()).toBe(0);
			expect(waits).toEqual([false]);
		}
	});

	it('shows why the sign-in failed once: closing the screen clears it', () => {
		const webSignIn = fakeSignIn(
			{ open: 'account' },
			{ kind: 'failed', text: 'signIn.accountInUse' },
		);
		const { account } = setup(webSignIn);
		expect(account.open).toBe(true);
		expect(webSignIn.state).toEqual({ kind: 'failed', text: 'signIn.accountInUse' });
		account.setOpen(false);
		account.setOpen(true);
		expect(webSignIn.state).toEqual({ kind: 'idle' });
	});

	it('clears it once the screen closes, whoever opened it', () => {
		const webSignIn = fakeSignIn({ open: 'account' }, { kind: 'signingIn' });
		const { account, signOut } = setup(webSignIn);
		signOut();
		webSignIn.set({ kind: 'failed', text: 'failure.offline', retry: true });
		expect(account.open).toBe(false);
		account.setOpen(true);
		expect(webSignIn.state.kind).toBe('failed');
		account.setOpen(false);
		expect(webSignIn.state).toEqual({ kind: 'idle' });
	});

	it('leaves a failure the screen doesn’t show where the sign-in didn’t come back to it', () => {
		const webSignIn = fakeSignIn({}, { kind: 'failed', text: 'signIn.expired' });
		const { account } = setup(webSignIn);
		account.setOpen(true);
		account.setOpen(false);
		expect(webSignIn.state).toEqual({ kind: 'failed', text: 'signIn.expired' });
	});
});
