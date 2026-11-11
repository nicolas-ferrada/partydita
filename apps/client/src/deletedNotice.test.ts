import type { SessionState } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { createDeletedNotice } from './deletedNotice';

const PLAYER: SessionState = {
	user: { id: 'id', name: 'Luna', kind: 'guest', avatar: null, character: null, level: 1 },
	claims: { aud: 'session', sub: 'id', name: 'Luna', kind: 'guest', exp: 1_784_000_000 },
	consent: true,
};

/** The notice over a session the test sets, recording what it says. */
function setup(first: SessionState = null) {
	let state = first;
	const runs = new Set<(state: SessionState) => void>();
	const session = {
		subscribe(run: (state: SessionState) => void) {
			runs.add(run);
			run(state);
			return () => void runs.delete(run);
		},
	};
	const notice = createDeletedNotice(session);
	const shown: boolean[] = [];
	notice.subscribe((now) => shown.push(now));
	return {
		notice,
		shown,
		setSession(next: SessionState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

describe('createDeletedNotice', () => {
	it('shows nothing until an account is deleted', () => {
		const { notice, shown } = setup(PLAYER);
		expect(notice.shown).toBe(false);
		expect(shown).toEqual([false]);
	});

	it('shows once the account is deleted, until a player is in again', () => {
		const { notice, shown, setSession } = setup(PLAYER);
		setSession(null);
		notice.deleted();
		expect(notice.shown).toBe(true);
		setSession(PLAYER);
		expect(notice.shown).toBe(false);
		expect(shown).toEqual([false, true, false]);
	});

	it('doesn’t come back when the session is forgotten again for another reason', () => {
		const { notice, setSession } = setup(PLAYER);
		setSession(null);
		notice.deleted();
		setSession(PLAYER);
		setSession(null);
		expect(notice.shown).toBe(false);
	});
});
