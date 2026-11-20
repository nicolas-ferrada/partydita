// The room whose audience the player is in, kept on the device by its id alone, so that a reload
// goes back to the audience as a reconnection does, rather than take a free place by surprise. It's
// kept for as long as the stay could resume: a `welcome` that seats the player forgets it, and so do
// the stay's end and a page that finds no room to go back to.
import type { Platform } from '@partydita/core';
import { followStay } from './followStay';
import type { Rooms } from './rooms';

// Under the platform's storage. Nothing but the room's id goes there.
const KEY = 'audienceRoom';

export interface AudienceMemory {
	/** Whether the player was in the audience of the room with this id as the page last had it. */
	wasIn(roomId: string): boolean;
	/**
	 * Keeps the room as the player's stays say from now on: its id once a `welcome` puts the player
	 * in its audience, and none once one seats them, once the stay is over, or in no room. Returns
	 * the function that stops it.
	 */
	follow(rooms: Pick<Rooms, 'subscribe'>): () => void;
}

/** Where the device can't keep it, nothing is kept, and a reload comes in as anyone new does. */
export function audienceMemory(storage: Platform['storage']): AudienceMemory {
	const kept = (): string => (storage.available ? (storage.get(KEY) ?? '') : '');
	// Empty forgets it, since the storage has nothing to remove a key with. Written only when it
	// changes: a `welcome` comes with every reconnection.
	const keep = (roomId: string): void => {
		if (storage.available && kept() !== roomId) storage.set(KEY, roomId);
	};
	return {
		wasIn: (roomId) => roomId !== '' && kept() === roomId,
		follow(rooms) {
			// A stay was followed, whose end forgets the room. Before the first, the page may be on its
			// way back into it.
			let staying = false;
			const stopRooms = rooms.subscribe((state) => {
				if (state.kind === 'room') {
					staying = true;
				} else if (staying || state.kind === 'failed') {
					staying = false;
					keep('');
				}
			});
			const stopStay = followStay(rooms, (state) => {
				if (state?.phase !== 'in') return;
				keep(state.room.audience === undefined ? '' : state.room.view.id);
			});
			return () => {
				stopRooms();
				stopStay();
			};
		},
	};
}
