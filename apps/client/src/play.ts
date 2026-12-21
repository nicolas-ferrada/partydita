// Play, the plaza's own action, and the one way to a table from the plaza, which a tap on the table
// and the 2D plaza's button take too: it sits the player at their room's table from anywhere in the
// plaza. While the room is still on its way, as their own as the page opens, it sits them at once,
// the table's panel saying the room is on its way until the room has them; and where home couldn't
// come, it goes home again meanwhile. A room that doesn't come, or never lets them in, takes them
// back to the plaza, where Friends says why. Its button presses it, and so do Enter and a
// controller's A with nothing focused, and the entry's "Play", which says Play already, as the start
// it gets the player in by looks for a public room: the room's countdown then runs with no other
// press. Nothing happens at a table, nor while something covers the plaza, as when it opens a
// table, nor before the player may play.
import type { RoomConnection } from '@partydita/core';
import type { TableId } from '@partydita/plaza';
import type { Rooms, RoomsState } from './rooms';
import type { Views } from './views';

export interface Play {
	/** Presses Play: sits the player at Play's table. */
	press(): void;
	/**
	 * The entry's "Play", as it sends its request: presses Play as the start it gets the player in by
	 * looks for a public room, which is then on its way. A start that goes anywhere else, as to their
	 * own room or a link's, leaves them in the plaza, as before; so does a press that got nobody in
	 * before the entry's next one.
	 */
	pressFromEntry(): void;
	/** Sits the player at `table`, as Play does at its own: a tap on it, or the 2D plaza's button. */
	sit(table: TableId): void;
	/** Play's own table. */
	readonly table: TableId;
}

export interface PlayOptions {
	/** The player's way into a room, and their stay there. */
	readonly rooms: Pick<Rooms, 'subscribe' | 'state' | 'retry'>;
	/** What the player looks at, which sits them at a table and takes them back from it. */
	readonly views: Pick<Views, 'state' | 'sit' | 'back'>;
	/** The table Play sits the player at. */
	readonly table: TableId;
	/** Whether something covers the plaza, the entry until the player has entered included. */
	readonly covered: () => boolean;
}

export function createPlay({ rooms, views, table, covered }: PlayOptions): Play {
	// The table the player last sat at while their room was on its way.
	let waitingAt = table;
	// Stops waiting for the room on its way to have the player, while it does.
	let stopWaiting: (() => void) | undefined;

	/** Back to the plaza, where the player still sits at the table they wait for a room at. */
	const leave = (): void => {
		const { view } = views.state;
		if (view.kind === 'table' && view.table === waitingAt) views.back();
	};

	/**
	 * Takes the player back to the plaza unless the room on its way comes and lets them in: once it
	 * has them, at its door, where they say yes first in Friends, or once no room came.
	 */
	const waitForRoom = (): void => {
		stopWaiting?.();
		let waiting = true;
		let stay: RoomConnection | undefined;
		let stopStay: (() => void) | undefined;
		const stop = (): void => {
			waiting = false;
			if (stopWaiting === stop) stopWaiting = undefined;
			stopRooms();
			stopStay?.();
		};
		const over = (inRoom: boolean): void => {
			if (!waiting) return;
			waiting = false;
			// Later: a subscriber is told the state at once, before its stop is there.
			queueMicrotask(stop);
			if (!inRoom) leave();
		};
		const follow = (state: RoomsState): void => {
			if (!waiting || state.kind === 'finding') return;
			if (state.kind !== 'room') return over(false);
			if (state.connection === stay) return;
			stay = state.connection;
			stopStay?.();
			stopStay = state.connection.subscribe((now) => {
				if (now.phase === 'connecting' || now.phase === 'reconnecting') return;
				// Out, they never got in; at a door, they say yes in Friends.
				over(now.phase === 'in');
			});
		};
		const stopRooms = rooms.subscribe(follow);
		if (waiting) stopWaiting = stop;
	};

	const sit = (at: TableId): void => {
		if (views.state.view.kind !== 'plaza' || covered()) return;
		const state = rooms.state;
		if (state.kind === 'waiting') return;
		waitingAt = at;
		if (state.kind === 'room') {
			stopWaiting?.();
			views.sit(at);
			return;
		}
		// The table at once, rather than once the room has the player: the server's answer and the
		// room's socket take round trips a phone feels. Where home couldn't come, the request goes out
		// first, so that the table never opens with nothing on its way.
		if (state.kind === 'failed') void rooms.retry();
		views.sit(at);
		waitForRoom();
	};

	// Stops the entry's press from waiting for the start it gets the player in by, while it does.
	let stopEntering: (() => void) | undefined;

	const pressFromEntry = (): void => {
		stopEntering?.();
		let waiting = true;
		const stop = (): void => {
			waiting = false;
			if (stopEntering === stop) stopEntering = undefined;
			stopRooms();
		};
		const stopRooms = rooms.subscribe((state) => {
			if (!waiting || state.kind === 'waiting') return;
			waiting = false;
			// Later: a subscriber is told the state at once, before its stop is there.
			queueMicrotask(stop);
			if (state.kind === 'finding' && state.way === 'public') sit(table);
		});
		if (waiting) stopEntering = stop;
	};

	return {
		press: () => sit(table),
		pressFromEntry,
		sit,
		table,
	};
}
