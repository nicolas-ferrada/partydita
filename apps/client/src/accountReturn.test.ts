import type { SessionState } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { reopenAccount } from './accountReturn';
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

/** Reopens the account screen for `webSignIn`, with a player in or none, counting each opening. */
function setup(webSignIn: ReturnType<typeof fakeSignIn>, player: SessionState = PLAYER) {
	const session = { state: player };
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
	reopenAccount({ webSignIn, session, account });
	return {
		account,
		opened: () => opened,
		signOut: () => {
			session.state = null;
		},
	};
}

describe('reopenAccount', () => {
	it('opens the account screen once the session the sign-in left is picked up, once', () => {
		const webSignIn = fakeSignIn({ open: 'account' }, { kind: 'signingIn' });
		const { opened } = setup(webSignIn);
		expect(opened()).toBe(0);
		webSignIn.set({ kind: 'idle' });
		webSignIn.set({ kind: 'failed', text: 'signIn.expired' });
		expect(opened()).toBe(1);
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

	it('opens nothing for a player who isn’t in once it’s over', () => {
		const webSignIn = fakeSignIn({ open: 'account' }, { kind: 'signingIn' });
		const { opened, signOut } = setup(webSignIn);
		signOut();
		webSignIn.set({ kind: 'failed', text: 'signIn.expired' });
		webSignIn.set({ kind: 'idle' });
		expect(opened()).toBe(0);
	});

	it('opens nothing where the sign-in didn’t come back to the account screen', () => {
		for (const destination of [{}, { room: 'ABCD' }]) {
			const webSignIn = fakeSignIn(destination, { kind: 'signingIn' });
			const { opened } = setup(webSignIn);
			webSignIn.set({ kind: 'idle' });
			expect(opened()).toBe(0);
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
