// The players' levels every avatar on the page wears its rank's ring by: the room's, as its view says
// them, and as the stay last had it once it's over, as the room's panel shows it, and the player's
// own from their session where the room doesn't say it, as out of a room. A level that changes in
// the room's view changes them at once.
import type { RoomConnection, Session } from '@partydita/core';
import { hasCard, type PublicUser, type RoomView } from '@partydita/protocol';
import type { Levels } from '@partydita/ui';
import { followStay } from './followStay';
import { createStore } from './gameHost/store';
import type { Rooms } from './rooms';

/**
 * The levels the room's view and the player say, by id: never a bot's or the audience's seat's,
 * which have no profile, nor one the room doesn't know. The room's own wins over the session's,
 * which may be older than a game the player just finished there.
 */
export function levelsOf(
	view: RoomView | undefined,
	player: PublicUser | undefined,
): ReadonlyMap<string, number> {
	const levels = new Map<string, number>();
	for (const { id, level } of view?.players ?? []) {
		if (level !== null && hasCard(id)) levels.set(id, level);
	}
	if (player && !levels.has(player.id)) levels.set(player.id, player.level);
	return levels;
}

export interface LevelsOptions {
	/** The signed-in player, whose own level counts out of a room. */
	readonly session: Pick<Session, 'subscribe' | 'state'>;
	/** The stay the player is in, if any. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
}

/** For as long as the page lives. */
export function followLevels({ session, rooms }: LevelsOptions): Levels {
	const levels = createStore<ReadonlyMap<string, number>>(new Map(), same);
	let stay: RoomConnection | undefined;
	let view: RoomView | undefined;
	const update = (): void => levels.set(levelsOf(view, session.state?.user));
	followStay(rooms, (state, connection) => {
		// A new stay, or none, starts with no room.
		if (connection !== stay) view = undefined;
		stay = connection;
		if (state !== undefined && 'room' in state) view = state.room.view;
		update();
	});
	session.subscribe(update);
	return { subscribe: (run) => levels.subscribe(run) };
}

function same(a: ReadonlyMap<string, number>, b: ReadonlyMap<string, number>): boolean {
	if (a.size !== b.size) return false;
	for (const [id, level] of a) if (b.get(id) !== level) return false;
	return true;
}
