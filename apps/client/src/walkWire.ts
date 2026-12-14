// Walks between the plaza's own types and the room's: what the plaza tells of the player goes to
// the room, and what the room passes on of a member goes to the plaza. Both count headings, and the
// way one who stands faces, the same way, in degrees, 0 toward +x and 90 toward +z.
import type { Walk as PlazaWalk, TableId } from '@partydita/plaza';
import type { Walk as RoomWalk } from '@partydita/protocol';
import { TABLES } from './tables';

/**
 * The player's walk as the room takes it. A seat goes with where the player is as they head
 * there, not with the seat's place: the plaza plays a sit from where the member is, along its own
 * paths, and finds the seat's place itself, by the seat.
 */
export function toRoomWalk(walk: PlazaWalk): RoomWalk {
	const pos = [walk.at.x, walk.at.z] as const;
	switch (walk.kind) {
		case 'standing':
			return walk.facing === undefined ? { pos } : { pos, face: walk.facing };
		case 'walking':
			return { pos, to: [walk.to.x, walk.to.z] };
		case 'steered':
			return { pos, dir: walk.heading };
		case 'sitting':
			return { pos, sit: { table: walk.seat.table, seat: walk.seat.seat } };
	}
}

const isTable = (table: string): table is TableId => (TABLES as readonly string[]).includes(table);

/**
 * A member's walk as the plaza takes it. A seat at a table this app doesn't have, as a newer one's
 * may be, leaves them standing where they are, as a seat the plaza doesn't have would.
 */
export function fromRoomWalk(walk: RoomWalk): PlazaWalk {
	const at = { x: walk.pos[0], z: walk.pos[1] };
	if ('to' in walk) return { kind: 'walking', at, to: { x: walk.to[0], z: walk.to[1] } };
	if ('dir' in walk) return { kind: 'steered', at, heading: walk.dir };
	if ('sit' in walk && isTable(walk.sit.table)) {
		return { kind: 'sitting', at, seat: { table: walk.sit.table, seat: walk.sit.seat } };
	}
	if ('face' in walk && walk.face !== undefined) return { kind: 'standing', at, facing: walk.face };
	return { kind: 'standing', at };
}
