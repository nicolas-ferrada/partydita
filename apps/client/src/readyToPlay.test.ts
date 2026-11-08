import type { SessionState, SignedIn } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import type { SignInState } from './activitySignIn';
import { createReadyToPlay } from './readyToPlay';
import type { WebSignInState } from './webSignIn';

/** A store that tells its subscribers each value it's set to. */
function store<T>(initial: T) {
	let state = initial;
	const runs = new Set<(value: T) => void>();
	return {
		subscribe(run: (value: T) => void) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
		get state() {
			return state;
		},
		set(next: T) {
			state = next;
			for (const run of runs) run(state);
		},
	};
}

const player = (consent: boolean): SignedIn => ({
	user: { id: 'p-1', name: 'Luna', kind: 'guest', avatar: null, character: null, level: 1 },
	claims: { aud: 'session', sub: 'p-1', name: 'Luna', kind: 'guest', exp: 1_784_000_000 },
	consent,
});

const SIGNED_IN = player(true);

describe('createReadyToPlay', () => {
	it('is ready once a player is signed in with the current terms, and not without them', () => {
		const session = store<SessionState>(null);
		const ready = createReadyToPlay({ session, signIn: undefined, webSignIn: undefined });
		expect(ready.state).toBe(false);
		session.set(player(false));
		expect(ready.state).toBe(false);
		session.set(SIGNED_IN);
		expect(ready.state).toBe(true);
		session.set(null);
		expect(ready.state).toBe(false);
	});

	it('where the platform signs the player in by itself, waits for its sign-in to have them in', () => {
		const session = store<SessionState>(SIGNED_IN);
		const signIn = store<SignInState>({ kind: 'signingIn' });
		const ready = createReadyToPlay({ session, signIn, webSignIn: undefined });
		expect(ready.state).toBe(false);
		signIn.set({ kind: 'in' });
		expect(ready.state).toBe(true);
		signIn.set({ kind: 'out' });
		expect(ready.state).toBe(false);
	});

	it('waits while a sign-in that came back picks up its session or waits on the terms', () => {
		const session = store<SessionState>(SIGNED_IN);
		const webSignIn = store<WebSignInState>({ kind: 'signingIn' });
		const ready = createReadyToPlay({ session, signIn: undefined, webSignIn });
		expect(ready.state).toBe(false);
		webSignIn.set({ kind: 'terms' });
		expect(ready.state).toBe(false);
		webSignIn.set({ kind: 'failed', text: 'signIn.expired' });
		expect(ready.state).toBe(true);
		webSignIn.set({ kind: 'idle' });
		expect(ready.state).toBe(true);
	});

	it('tells its subscribers now, and then each change once', () => {
		const session = store<SessionState>(null);
		const ready = createReadyToPlay({ session, signIn: undefined, webSignIn: undefined });
		const told: boolean[] = [];
		ready.subscribe((value) => told.push(value));
		session.set(SIGNED_IN);
		session.set({ ...SIGNED_IN, user: { ...SIGNED_IN.user, name: 'Sol' } });
		session.set(null);
		expect(told).toEqual([false, true, false]);
	});
});
