// Play, the plaza's own action: it sits the player at the table from anywhere in the plaza, as a tap
// on the table does. Out of a room, it first creates one, which the player hosts, and sits them at
// its table once they're in, where the host picks the game. Its button presses it, and so do Enter
// and a controller's A with nothing focused. Nothing happens at a table, nor while something covers
// the plaza, as when it opens a table.
import type { RoomConnection } from '@partydita/core';
import type { TableId } from '@partydita/plaza';
import type { Rooms } from './rooms';
import type { Views } from './views';

export interface Play {
	/** Presses Play. */
	press(): void;
}

export interface PlayOptions {
	/** The player's way into a room, and their stay there. */
	readonly rooms: Pick<Rooms, 'state' | 'create'>;
	/** What the player looks at, which sits them at a table. */
	readonly views: Pick<Views, 'state' | 'sit'>;
	/** The table Play sits the player at. */
	readonly table: TableId;
	/** Whether something covers the plaza, the entry until the player has entered included. */
	readonly covered: () => boolean;
}

export function createPlay({ rooms, views, table, covered }: PlayOptions): Play {
	// Stops waiting for the player to be in the room Play created, while it does.
	let stopWaiting: (() => void) | undefined;

	/** Sits the player at the table once they're in `connection`'s room, unless it never lets them. */
	const sitOnceIn = (connection: RoomConnection): void => {
		stopWaiting?.();
		let waiting = true;
		const stop = connection.subscribe((now) => {
			if (!waiting || now.phase === 'connecting' || now.phase === 'reconnecting') return;
			waiting = false;
			stopWaiting = undefined;
			// Later: a subscriber is told the state at once, before `stop` is there.
			queueMicrotask(() => stop());
			// At a door, the player says yes first; and out, they never got in.
			if (now.phase === 'in') views.sit(table);
		});
		if (waiting) {
			stopWaiting = () => {
				waiting = false;
				stop();
			};
		}
	};

	return {
		press() {
			if (views.state.view.kind !== 'plaza' || covered()) return;
			const state = rooms.state;
			if (state.kind === 'room') {
				views.sit(table);
				return;
			}
			// Not while the player may not play yet, nor while a way in is on its way.
			if (state.kind !== 'none') return;
			void rooms.create().then(() => {
				const now = rooms.state;
				if (now.kind === 'room' && now.way === 'create') sitOnceIn(now.connection);
			});
		},
	};
}
