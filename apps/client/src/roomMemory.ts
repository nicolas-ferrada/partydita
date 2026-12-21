// The room the player is in, by its id and its code, and who they are, kept in this tab and on the
// device, so that a page opened with another room's link leaves the one the player was last in
// (rooms.ts) rather than keep them away there. The tab's comes first: a reload, whose link is that
// room, leaves nothing, and neither does another tab's room once this tab has one of its own. A new
// tab, as one a link opens from another app, has none, and the device's is the room the player
// was last in. Forgotten in no room, and once a stay ends with the session, which left it already.
import type { Platform, Session } from '@partydita/core';
import type { KeptRoom, Rooms } from './rooms';

// Under each storage. Nothing but the room's id and code, and the player's id, goes there.
const KEY = 'room';

export interface RoomMemory {
	/** The room the player was last in, in this tab, or else on this device. */
	last(): KeptRoom | undefined;
	/**
	 * Keeps the room the player is in from now on, as `rooms` say, with the player `session` has:
	 * none in no room, or once a stay ends with the session. Returns the function that stops it.
	 */
	follow(rooms: Pick<Rooms, 'subscribe'>, session: Pick<Session, 'state'>): () => void;
}

/** What a storage keeps, read whole, or undefined for anything else. */
function readKept(text: string | undefined): KeptRoom | undefined {
	if (text === undefined || text === '') return undefined;
	try {
		const kept: unknown = JSON.parse(text);
		if (typeof kept !== 'object' || kept === null) return undefined;
		const { roomId, code, player } = kept as Record<string, unknown>;
		if (typeof roomId !== 'string' || typeof code !== 'string' || typeof player !== 'string') {
			return undefined;
		}
		return { room: { roomId, code }, player };
	} catch {
		return undefined;
	}
}

/** Where a storage can't keep it, that one keeps nothing. */
export function roomMemory(device: Platform['storage'], tab: Platform['storage']): RoomMemory {
	const stores = [tab, device];
	const read = (storage: Platform['storage']): KeptRoom | undefined =>
		storage.available ? readKept(storage.get(KEY)) : undefined;
	// Empty forgets it, since a storage has nothing to remove a key with. Written only when it
	// changes.
	const keep = (text: string): void => {
		for (const storage of stores) {
			if (storage.available && (storage.get(KEY) ?? '') !== text) storage.set(KEY, text);
		}
	};
	return {
		last: () => read(tab) ?? read(device),
		follow(rooms, session) {
			// A stay was followed, which a session that ends ends too. Before the first, the page may
			// still be on its way to sign the player in.
			let stayed = false;
			return rooms.subscribe((state) => {
				const player = session.state?.user.id;
				if (state.kind === 'room' && player !== undefined) {
					stayed = true;
					const { roomId, code } = state.room;
					keep(JSON.stringify({ roomId, code, player }));
				} else if (
					state.kind === 'failed' ||
					state.kind === 'suspended' ||
					(state.kind === 'waiting' && stayed)
				) {
					keep('');
				}
			});
		},
	};
}
