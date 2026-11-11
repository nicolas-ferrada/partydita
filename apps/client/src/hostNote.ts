// The notice that the room has a new host, to everyone in it, its audience too, for a few seconds
// as the room's view hands the role on: to the new host that they host it now, and to everyone
// else who does, by the name the room gives them. Never as the player comes into a room, the first
// time or again after a stay that ended: the host the room shows then is no news. A reconnection
// keeps the host it knew, so that a change meanwhile is told as the room comes back. It follows
// one stay at a time.
import type { RoomConnectionState, Timers } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { followStay } from './followStay';
import { createStore } from './gameHost/store';
import type { Rooms } from './rooms';

/** How long the notice stays: as long as the production client's. */
export const HOST_NOTE_MS = 4_000;

/** Who hosts the room now, while the notice shows. */
export type NewHost = { readonly you: true } | { readonly you: false; readonly name: string };

export interface HostNoteOptions {
	/** The stay the player is in, if any. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	readonly timers: Timers;
}

/** The new host while the notice shows, or null. For as long as the page lives. */
export function followHostChanges({ rooms, timers }: HostNoteOptions): Readable<NewHost | null> {
	const note = createStore<NewHost | null>(null);
	let clock: number | undefined;
	// The host the stay's room last showed: undefined until it shows one, and null in an empty room.
	let host: string | null | undefined;
	let stay: unknown;

	const close = (): void => {
		if (clock !== undefined) timers.clearTimeout(clock);
		clock = undefined;
		note.set(null);
	};

	const show = (next: NewHost): void => {
		if (clock !== undefined) timers.clearTimeout(clock);
		note.set(next);
		clock = timers.setTimeout(close, HOST_NOTE_MS);
	};

	const see = (state: RoomConnectionState | undefined): void => {
		// Opening the room, at its door, or out of it: whoever hosts it next is no news.
		if (state === undefined || !('room' in state)) {
			host = undefined;
			if (state === undefined || state.phase === 'out') close();
			return;
		}
		const { room } = state;
		const before = host;
		host = room.view.hostId;
		if (before === undefined || before === null || host === null || host === before) return;
		if (host === room.you) {
			show({ you: true });
			return;
		}
		const name = room.view.players.find((player) => player.id === host)?.name;
		if (name !== undefined) show({ you: false, name });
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
