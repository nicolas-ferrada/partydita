// Taking the player from the room they're in to one a press found for them, while they stayed, as
// the family card and a public room's ways do: they stand up from the table into the plaza first, as
// Leave finds them there, and the room they leave is told before they get into the other, as Leave
// tells it, so that it drops them at once.
import type { RoomRef } from '@partydita/protocol';
import type { Rooms, Way } from './rooms';
import type { Views } from './views';

/** Stands the player up from the table, and moves them from the room they're in to `room`. */
export function moveAway(
	rooms: Pick<Rooms, 'move'>,
	views: Pick<Views, 'back'>,
	room: RoomRef,
	way: Extract<Way, 'public' | 'mine'>,
): void {
	views.back();
	rooms.move(room, way);
}
