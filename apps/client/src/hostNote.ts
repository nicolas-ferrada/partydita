// The notice of who hosts the room, for a few seconds, in one place for both its news: as the
// player comes into a room with someone else in it, who hosts it, but never in a public room, which
// will have no host; and to everyone in it, its audience too, as the room's view hands the role on:
// to the new host that they host it now, and to everyone else who does, by the name the room gives
// them. A change while the first shows takes its place. The host the room shows as the player comes
// in is never told as a change, the first time or again after a stay that ended. A reconnection
// keeps the host it knew, so that a change meanwhile is told as the room comes back. It follows one
// stay at a time.
import type { RoomConnectionState, RoomSnapshot, Timers } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { followStay } from './followStay';
import { createStore } from './gameHost/store';
import { othersHere, type Rooms } from './rooms';

/** How long the notice stays: as long as the production client's. */
export const HOST_NOTE_MS = 4_000;

/** Who hosts the room: the player, or someone else, by the name the room gives them. */
export type Host = { readonly you: true } | { readonly you: false; readonly name: string };

/**
 * Who hosts the room, while the notice shows, and whether it's because the role changed hands, or
 * because the player came in.
 */
export type HostNote = Host & { readonly changed: boolean };

export interface HostNoteOptions {
	/** The stay the player is in, if any. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	readonly timers: Timers;
}

/** Who hosts `room`, or undefined where nobody does or the room doesn't name them. */
export function hostOf(room: RoomSnapshot): Host | undefined {
	const id = room.view.hostId;
	if (id === null) return undefined;
	if (id === room.you) return { you: true };
	const name = room.view.players.find((player) => player.id === id)?.name;
	return name === undefined ? undefined : { you: false, name };
}

/**
 * Who the player is told hosts `room` as they come into it, or undefined where they're told nothing:
 * in a public room, and where nobody else is in it (`othersHere`), bots and those away aside, as in
 * their own room as the app opens.
 */
export function hostOnArrival(room: RoomSnapshot): Host | undefined {
	if (room.view.public === true || !othersHere(room)) return undefined;
	return hostOf(room);
}

/** Who hosts the room while the notice shows, or null. For as long as the page lives. */
export function followHost({ rooms, timers }: HostNoteOptions): Readable<HostNote | null> {
	const note = createStore<HostNote | null>(null);
	let clock: number | undefined;
	// The host the stay's room last showed: undefined until it shows one, and null in an empty room.
	let host: string | null | undefined;
	let stay: unknown;

	const close = (): void => {
		if (clock !== undefined) timers.clearTimeout(clock);
		clock = undefined;
		note.set(null);
	};

	const show = (who: Host | undefined, changed: boolean): void => {
		if (who === undefined) return;
		if (clock !== undefined) timers.clearTimeout(clock);
		note.set({ ...who, changed });
		clock = timers.setTimeout(close, HOST_NOTE_MS);
	};

	const see = (state: RoomConnectionState | undefined): void => {
		// Opening the room, at its door, or out of it: whoever hosts it next is no change.
		if (state === undefined || !('room' in state)) {
			host = undefined;
			if (state === undefined || state.phase === 'out') close();
			return;
		}
		const { room } = state;
		const before = host;
		host = room.view.hostId;
		if (before === undefined) show(hostOnArrival(room), false);
		else if (before !== null && host !== null && host !== before) show(hostOf(room), true);
	};

	followStay(rooms, (state, connection) => {
		if (connection !== stay) {
			stay = connection;
			host = undefined;
			close();
		}
		see(state);
	});

	return {
		subscribe: (run) => note.subscribe(run),
		get state() {
			return note.state;
		},
	};
}
