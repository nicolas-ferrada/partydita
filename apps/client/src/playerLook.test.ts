import type { SessionState } from '@partydita/core';
import type { PlazaPlayer } from '@partydita/plaza';
import type { PublicUser } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { dressPlayer } from './playerLook';

const LUNA: PublicUser = {
	id: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
	name: 'Luna',
	kind: 'guest',
	avatar: null,
	character: null,
	level: 1,
};

/** The session as a store the test sets, and what the plaza was told each time. */
function setup(first: PublicUser | null) {
	const signedIn = (user: PublicUser | null): SessionState =>
		user && {
			user,
			claims: { aud: 'session', sub: user.id, name: user.name, kind: user.kind, exp: 1 },
			consent: true,
		};
	let state = signedIn(first);
	const runs = new Set<(state: SessionState) => void>();
	const told: (PlazaPlayer | null)[] = [];
	const stop = dressPlayer(
		{
			subscribe(run) {
				runs.add(run);
				run(state);
				return () => void runs.delete(run);
			},
		},
		{ setPlayer: (player) => void told.push(player) },
	);
	const set = (user: PublicUser | null): void => {
		state = signedIn(user);
		for (const run of [...runs]) run(state);
	};
	return { told, set, stop };
}

describe('dressPlayer', () => {
	it('draws the player by their id until they choose a character, and then in it', () => {
		const { told, set } = setup(LUNA);
		set({ ...LUNA, character: 'lilac.glasses.yellow', avatar: 'c:lilac.glasses.yellow' });
		expect(told).toEqual([
			{ id: LUNA.id, character: null },
			{ id: LUNA.id, character: { body: 'lilac', accessory: 'glasses', accent: 'yellow' } },
		]);
	});

	it('draws a key it can’t read by the id, and no one signed in in the default look', () => {
		const { told, set } = setup(null);
		set({ ...LUNA, character: 'lilac.jetpack.yellow' });
		set(null);
		expect(told).toEqual([null, { id: LUNA.id, character: null }, null]);
	});

	it('stops following the session once stopped', () => {
		const { told, set, stop } = setup(LUNA);
		stop();
		set({ ...LUNA, character: 'lime.crown.dark' });
		expect(told).toHaveLength(1);
	});
});
