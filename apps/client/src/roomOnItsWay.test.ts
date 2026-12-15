import type { RoomConnection, RoomConnectionState, RoomSnapshot } from '@partydita/core';
import type { RoomRef } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { SignInState } from './activitySignIn';
import { roomOnItsWay } from './roomOnItsWay';
import type { RoomsState } from './rooms';
import type { WebSignInState } from './webSignIn';

const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };
const SNAPSHOT = {} as RoomSnapshot;

/** In the room, its connection where `state` has it. */
const inRoom = (state: RoomConnectionState): RoomsState => ({
	kind: 'room',
	room: ROOM,
	way: 'public',
	connection: { state } as unknown as RoomConnection,
});

const WAITING: RoomsState = { kind: 'waiting' };

describe('roomOnItsWay', () => {
	it('says a room is on its way as the player gets in by themselves, until its socket lets them in', () => {
		expect(roomOnItsWay({ rooms: WAITING, ready: true })).toBe(true);
		expect(roomOnItsWay({ rooms: { kind: 'finding', way: 'public' }, ready: true })).toBe(true);
		expect(roomOnItsWay({ rooms: inRoom({ phase: 'connecting' }), ready: true })).toBe(true);
		expect(roomOnItsWay({ rooms: inRoom({ phase: 'in', room: SNAPSHOT }), ready: true })).toBe(
			false,
		);
		const reconnecting = inRoom({ phase: 'reconnecting', room: SNAPSHOT });
		expect(roomOnItsWay({ rooms: reconnecting, ready: true })).toBe(false);
	});

	it('says one is on its way while a sign-in gets the player in by itself', () => {
		const signingIn: SignInState = { kind: 'signingIn' };
		const pickingUp: WebSignInState = { kind: 'signingIn' };
		expect(roomOnItsWay({ rooms: WAITING, ready: false, signIn: signingIn })).toBe(true);
		expect(roomOnItsWay({ rooms: WAITING, ready: false, webSignIn: pickingUp })).toBe(true);
	});

	it('says none is while the player has to do something first, or none could come', () => {
		expect(roomOnItsWay({ rooms: WAITING, ready: false })).toBe(false);
		for (const kind of ['terms', 'notNow', 'out', 'in'] as const)
			expect(roomOnItsWay({ rooms: WAITING, ready: false, signIn: { kind } })).toBe(false);
		for (const kind of ['idle', 'terms'] as const)
			expect(roomOnItsWay({ rooms: WAITING, ready: false, webSignIn: { kind } })).toBe(false);
		const door = inRoom({ phase: 'door', streamers: ['Ana'] });
		expect(roomOnItsWay({ rooms: door, ready: true })).toBe(false);
		const out = inRoom({ phase: 'out', exit: { why: 'left' } });
		expect(roomOnItsWay({ rooms: out, ready: true })).toBe(false);
		const failed: RoomsState = { kind: 'failed', failure: 'room.gone' };
		expect(roomOnItsWay({ rooms: failed, ready: true })).toBe(false);
	});
});
