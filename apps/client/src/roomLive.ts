// The room learns the player's streamer mode as it changes: every socket says it as it opens (the
// connection's `live`), and a switch while the player is in a room tells the room there
// (`room.live`), the latest choice each time, until the room takes one. In the room's audience the
// player has no mode to tell, and the room's next welcome as a member tells it.
import { reconnectDelay, type RoomConnection, type Timers } from '@partydita/core';
import { setLive } from '@partydita/protocol';
import { isMember } from './roomMembers';
import type { Rooms } from './rooms';
import type { StreamerMode } from './streamerMode';

/** The room's word for a switch that came too soon after the last. */
const TOO_SOON = 'rate_limited';

export interface RoomLiveOptions {
	/** The device's streamer mode, whose changes the room is told. */
	readonly mode: Pick<StreamerMode, 'subscribe' | 'on'>;
	/** The stay the player is in, if any. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	readonly timers: Timers;
	/** A random number in [0, 1), as `Math.random`. */
	readonly random: () => number;
}

/** For as long as the page lives. Returns the function that stops it. */
export function tellRoomLive({ mode, rooms, timers, random }: RoomLiveOptions): () => void {
	let connection: RoomConnection | undefined;
	let stopMessages: (() => void) | undefined;
	let last = mode.on;
	// The choice the room hasn't taken yet, if any.
	let untold: boolean | undefined;
	// An action is on its way, whose answer tells the next one.
	let sending = false;
	// The switches the room refused as too soon in a row, which make the next wait longer.
	let tooSoon = 0;
	let wait: number | undefined;
	// Each stay gets the next number: what an older one's action settles with is dropped.
	let generation = 0;

	const stopWaiting = (): void => {
		if (wait !== undefined) timers.clearTimeout(wait);
		wait = undefined;
	};

	/** Tells the room the latest choice, unless an action on its way or a wait will. */
	const tell = async (): Promise<void> => {
		if (sending || wait !== undefined || untold === undefined || connection === undefined) return;
		const now = connection.state;
		// Only in the room, as one of its members: otherwise the next welcome tells it.
		if (now.phase !== 'in' || !isMember(now.room)) return;
		const mine = generation;
		const on = untold;
		sending = true;
		const outcome = await connection.act(setLive(on));
		if (mine !== generation) return;
		sending = false;
		if (outcome.ok) {
			tooSoon = 0;
			if (untold === on) untold = undefined;
			return tell();
		}
		if (outcome.why === 'refused' && outcome.code === TOO_SOON) {
			// Again as the room answers, never on a copy of the room's own pace, which the contract
			// doesn't give: after the backoff it gives for coming back, longer with each refusal in a
			// row, so that the room isn't asked as fast as it answers.
			wait = timers.setTimeout(
				() => {
					wait = undefined;
					void tell();
				},
				reconnectDelay(tooSoon++, random),
			);
			return;
		}
		// With no answer in time, the socket is being checked: asking again goes on it if it still
		// works, and fails at once if it doesn't.
		if (outcome.why === 'timed_out') return tell();
		// Refused for good: the room won't take it, and the next socket says the mode anyway.
		if (outcome.why === 'refused') {
			untold = undefined;
			tooSoon = 0;
		}
		// Lost with the socket: the room's next welcome tells it.
	};

	const stopRooms = rooms.subscribe((state) => {
		const next = state.kind === 'room' ? state.connection : undefined;
		if (next === connection) return;
		stopMessages?.();
		generation += 1;
		stopWaiting();
		sending = false;
		tooSoon = 0;
		// A new stay's socket says the mode as it opens.
		untold = undefined;
		connection = next;
		stopMessages = next?.onMessage((message) => {
			if (message.t === 'welcome') void tell();
		});
	});

	const stopMode = mode.subscribe((on) => {
		if (on === last) return;
		last = on;
		// Out of a room, the next one's socket says it.
		if (connection === undefined) return;
		untold = on;
		void tell();
	});

	return () => {
		stopRooms();
		stopMode();
		stopMessages?.();
		stopWaiting();
		generation += 1;
		connection = undefined;
	};
}
