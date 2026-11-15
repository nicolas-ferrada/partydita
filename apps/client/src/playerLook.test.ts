import type { SessionState } from '@partydita/core';
import type { PlazaPlayer } from '@partydita/plaza';
import type { Character, PublicUser } from '@partydita/protocol';
import { writable } from 'svelte/store';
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

const PICKED: Character = { body: 'mint', accessory: 'crown', accent: 'dark' };

/**
 * The session as a store the test sets, and what "Your character" shows as one it sets too, and what
 * the plaza was told each time.
 */
function setup(first: PublicUser | null, trying: Character | null = null) {
	const signedIn = (user: PublicUser | null): SessionState =>
		user && {
			user,
			claims: { aud: 'session', sub: user.id, name: user.name, kind: user.kind, exp: 1 },
			consent: true,
		};
	let state = signedIn(first);
	const runs = new Set<(state: SessionState) => void>();
	const tried = writable(trying);
	const told: (PlazaPlayer | null)[] = [];
	const stop = dressPlayer(
		{
			subscribe(run) {
				runs.add(run);
				run(state);
				return () => void runs.delete(run);
			},
		},
		tried,
		{ setPlayer: (player) => void told.push(player) },
	);
	const set = (user: PublicUser | null): void => {
		state = signedIn(user);
		for (const run of [...runs]) run(state);
	};
	return { told, set, tryOn: tried.set, stop };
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

	it('draws what the player picks as they pick it, and as saved once that goes', () => {
		const { told, tryOn } = setup({ ...LUNA, character: 'lilac.glasses.yellow' });
		tryOn(PICKED);
		tryOn({ ...PICKED, accessory: 'none' });
		tryOn(null);
		expect(told).toEqual([
			{ id: LUNA.id, character: { body: 'lilac', accessory: 'glasses', accent: 'yellow' } },
			{ id: LUNA.id, character: PICKED },
			{ id: LUNA.id, character: { ...PICKED, accessory: 'none' } },
			{ id: LUNA.id, character: { body: 'lilac', accessory: 'glasses', accent: 'yellow' } },
		]);
	});

	it('keeps drawing what the player picks as the session changes, and tells the plaza once to start', () => {
		const { told, set, tryOn } = setup(LUNA, PICKED);
		set({ ...LUNA, character: 'lime.crown.dark' });
		tryOn(null);
		expect(told).toEqual([
			{ id: LUNA.id, character: PICKED },
			{ id: LUNA.id, character: PICKED },
			{ id: LUNA.id, character: { body: 'lime', accessory: 'crown', accent: 'dark' } },
		]);
	});

	it('draws nobody in a pick once no one is signed in', () => {
		const { told, set } = setup(LUNA, PICKED);
		set(null);
		expect(told).toEqual([{ id: LUNA.id, character: PICKED }, null]);
	});

	it('stops following the session and the picks once stopped', () => {
		const { told, set, tryOn, stop } = setup(LUNA);
		stop();
		set({ ...LUNA, character: 'lime.crown.dark' });
		tryOn(PICKED);
		expect(told).toHaveLength(1);
	});
});
