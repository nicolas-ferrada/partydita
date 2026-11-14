// Play, the plaza's own action: it sits the player at the table from anywhere in the plaza, as a tap
// on the table does. Out of a room, it sits them at once and creates one meanwhile, which the player
// hosts, the table's panel saying the room is on its way until the room has them, at the game
// choice. A creation that fails, or a room that never lets them in, takes them back to the plaza,
// where Friends says why. Its button presses it, and so do Enter and a controller's A with nothing
// focused. Nothing happens at a table, nor while something covers the plaza, as when it opens a
// table.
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
	/** What the player looks at, which sits them at a table and takes them back from it. */
	readonly views: Pick<Views, 'state' | 'sit' | 'back'>;
	/** The table Play sits the player at. */
	readonly table: TableId;
	/** Whether something covers the plaza, the entry until the player has entered included. */
	readonly covered: () => boolean;
}

export function createPlay({ rooms, views, table, covered }: PlayOptions): Play {
	// Whether the room Play asked for is on its way.
	let creating = false;
	// Stops waiting for the player to be in the room Play created, while it does.
	let stopWaiting: (() => void) | undefined;

	/** Back to the plaza, where the player still sits at Play's table waiting for a room. */
	const leave = (): void => {
		const { view } = views.state;
		if (view.kind === 'table' && view.table === table) views.back();
	};

	/** Takes the player back to the plaza unless `connection`'s room lets them in. */
	const leaveUnlessIn = (connection: RoomConnection): void => {
		stopWaiting?.();
		let waiting = true;
		const stop = connection.subscribe((now) => {
			if (!waiting || now.phase === 'connecting' || now.phase === 'reconnecting') return;
			waiting = false;
			stopWaiting = undefined;
			// Later: a subscriber is told the state at once, before `stop` is there.
			queueMicrotask(() => stop());
			// At a door, the player says yes first, in Friends; and out, they never got in.
			if (now.phase !== 'in') leave();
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
			// In a room, or with Play's room on its way, as after the player went back meanwhile.
			if (state.kind === 'room' || (state.kind === 'finding' && creating)) {
				views.sit(table);
				return;
			}
			// Not while the player may not play yet, nor while another way in is on its way.
			if (state.kind !== 'none') return;
			// The table at once, rather than once the room has the player: the server's answer and the
			// room's socket take round trips a phone feels. The request goes out first.
			creating = true;
			const created = rooms.create();
			views.sit(table);
			void created.then(() => {
				creating = false;
				const now = rooms.state;
				if (now.kind === 'room' && now.way === 'create') leaveUnlessIn(now.connection);
				else leave();
			});
		},
	};
}
