import type { SessionState } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { reopenAccount } from './accountReturn';
import type { Destination, WebSignInState } from './webSignIn';

/** A sign-in that came back saying `destination`, whose state the test moves. */
function fakeSignIn(destination: Destination, first: WebSignInState) {
	let state = first;
	const runs = new Set<(state: WebSignInState) => void>();
	return {
		destination,
		subscribe(run: (state: WebSignInState) => void) {
			runs.add(run);
			run(state);
			return () => void runs.delete(run);
		},
		set(next: WebSignInState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

const PLAYER: SessionState = {
	user: { id: 'id', name: 'Luna', kind: 'user', avatar: null, level: 1 },
	claims: { aud: 'session', sub: 'id', name: 'Luna', kind: 'user', exp: 1_784_000_000 },
	consent: true,
};

/** Reopens the account screen for `webSignIn`, with a player in or none, counting each opening. */
function setup(webSignIn: ReturnType<typeof fakeSignIn>, player: SessionState = PLAYER) {
	const session = { state: player };
	let opened = 0;
	reopenAccount({ webSignIn, session, open: () => void (opened += 1) });
	return {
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
});
