// The pause over the whole screen where the stay in a room stopped and won't open the room again by
// itself, as when the player opened it on another device: why, the press that opens it again, and
// "Leave" where it goes anywhere but back into this room. The room stays behind it as the stay last
// had it, and the pause stays while its press opens the room again, until the stay is in again,
// stops again or is over. Nothing opens the room again without that press, and "Leave" never tells
// the room: the player may still play there elsewhere.
import type { RoomConnection, RoomConnectionState, RoomSnapshot } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { followStay } from './followStay';
import { createStore } from './gameHost/store';
import type { LastRoom } from './lastRoom';
import { leaveGoesSomewhere, stayEnd, type Rooms, type StayOutcome } from './rooms';

/** Why a stay stopped, as the pause says it, and the press that opens the room again. */
export type Stop = Extract<StayOutcome, { readonly kind: 'stopped' }>;

/**
 * Where "Leave" goes from the pause: home, which is another room; the app closed; or, with neither,
 * there's no "Leave".
 */
export type PauseExit = 'home' | 'close' | undefined;

/** The pause, while it shows. */
export interface Paused {
	readonly stop: Stop;
	/** Whether its press is opening the room again, which another press then waits for. */
	readonly trying: boolean;
	/** The room as the stay last had it, which stays behind the pause: none where it never had one. */
	readonly room: RoomSnapshot | undefined;
	readonly exit: PauseExit;
}

/** The pause while it shows, else null, now and on every change. */
export interface RoomPause extends Readable<Paused | null> {
	/** "Play here" or "Try again": opens the room again, but while it's already trying. */
	again(): void;
	/** "Leave": where the pause's `exit` says, without telling the room. */
	leave(): void;
}

/** Why the stay stopped, where it's over and won't open the room again by itself. */
export function stopOf(state: RoomConnectionState): Stop | undefined {
	if (state.phase !== 'out') return undefined;
	const outcome = stayEnd(state.exit);
	return outcome?.kind === 'stopped' ? outcome : undefined;
}

/**
 * Whether the stay keeps its room as it last had it, with no room of its own to say: stopped, or
 * opening it again from there, since a stay that had a room opens again with none only from the
 * pause's press. One opening for the first time has nothing to keep.
 */
export function holdsRoom(state: RoomConnectionState): boolean {
	return state.phase === 'connecting' || stopOf(state) !== undefined;
}

/**
 * Where "Leave" goes from the room `stay` is in, as `room` last had it: home, where leaving goes
 * anywhere new (`leaveGoesSomewhere`), never into this room, which the player would only take back
 * from where they play it; else the app closed, where the platform can (`closes`).
 */
export function pauseExit(
	stay: Parameters<typeof leaveGoesSomewhere>[0],
	room: RoomSnapshot | undefined,
	closes: boolean,
): PauseExit {
	if (leaveGoesSomewhere(stay, room)) return 'home';
	return closes ? 'close' : undefined;
}

export interface RoomPauseOptions {
	/** The stay followed, and where "Leave" takes the player home. */
	readonly rooms: Pick<Rooms, 'subscribe' | 'state' | 'leave'>;
	readonly lastRoom: LastRoom;
	/** Closes the app, where the platform can. */
	readonly close?: (() => void) | undefined;
}

/** For as long as the page lives. */
export function followRoomPause({ rooms, lastRoom, close }: RoomPauseOptions): RoomPause {
	const pause = createStore<Paused | null>(null);
	// The stay that stopped, and why, while it's stopped or opening its room again from there.
	let held: { readonly connection: RoomConnection; readonly stop: Stop } | undefined;
	followStay(rooms, (state, connection) => {
		const stop = state && stopOf(state);
		if (state === undefined || connection === undefined) held = undefined;
		else if (stop) held = { connection, stop };
		else if (state.phase !== 'connecting' || held?.connection !== connection) held = undefined;
		if (held === undefined) {
			pause.set(null);
			return;
		}
		const stay = rooms.state;
		const room = lastRoom.of(held.connection);
		pause.set({
			stop: held.stop,
			trying: stop === undefined,
			room,
			exit: stay.kind === 'room' ? pauseExit(stay, room, close !== undefined) : undefined,
		});
	});
	return {
		subscribe: pause.subscribe,
		get state() {
			return pause.state;
		},
		again() {
			if (held !== undefined && pause.state?.trying === false) held.connection.retry();
		},
		// Home ends a stay that's over already, so nothing goes to the room, and never goes back into
		// it. While the press opens the room again, it stops that first, still telling the room nothing.
		leave() {
			const exit = pause.state?.exit;
			if (exit === 'home') rooms.leave();
			else if (exit === 'close') close?.();
		},
	};
}
