// The notice that the room's stream ended and brings its audience in, for a few seconds, as the
// host's notice: to each one the room seats as it ends, that they're in the room now, as its
// `audience_seated` says with `live_ended`; and to its audience while a game runs, as the room stops
// being live and its door goes off, that they'll join the players as the game ends. Who comes in,
// and who fits, are the room's: the notice says only what its messages tell. Never to one in the
// audience with their own streamer mode on, whom the stream's end doesn't bring in. It follows one
// stay at a time.
import type { RoomConnection, RoomSnapshot, Timers } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { readRoomEvent, type RoomEvent, type ServerMessage } from '@partydita/protocol';
import { createStore } from './gameHost/store';
import { isLive } from './liveRoom';
import type { Rooms } from './rooms';
import type { StreamerMode } from './streamerMode';

/** How long the notice stays: long enough to read its line once. */
export const LIVE_END_NOTE_MS = 6_000;

/** What the notice says: the room seated the player, or will as the game running ends. */
export type LiveEnd = 'seated' | 'later';

/** Whether a room's event says it seated `you` from its audience as its stream ended. */
function seatsAsStreamEnds(event: RoomEvent, you: string): boolean {
	try {
		const read = readRoomEvent(event);
		return (
			read?.type === 'audience_seated' && read.data.id === you && read.data.reason === 'live_ended'
		);
	} catch {
		// Off the API's shape: the view still holds, and the notice goes without it.
		return false;
	}
}

/**
 * What a room's message tells the player of its stream's end, from the room before it and after
 * it: that it seated them, or, in its audience while a game runs, that the stream ended and its door
 * went off, which brings them in as the game ends; or nothing. `streaming`: the player's own streamer
 * mode is on, which keeps them in the audience.
 */
export function liveEndIn(
	message: ServerMessage,
	before: RoomSnapshot | undefined,
	after: RoomSnapshot | undefined,
	streaming: boolean,
): LiveEnd | undefined {
	if (message.t !== 'state' && message.t !== 'fx') return undefined;
	const you = after?.you ?? before?.you;
	if (you !== undefined && message.events.some((event) => seatsAsStreamEnds(event, you))) {
		return 'seated';
	}
	if (before === undefined || after === undefined || streaming) return undefined;
	// A door the host turned on stays on as the stream ends, and brings nobody in.
	const ended = isLive(before) && !isLive(after) && !after.view.audience.first;
	return ended && after.audience !== undefined && after.view.game !== null ? 'later' : undefined;
}

export interface LiveEndOptions {
	/** The stay the player is in, if any. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	/** The device's streamer mode. */
	readonly mode: Pick<StreamerMode, 'on'>;
	readonly timers: Timers;
}

/** The notice while it shows, or null. For as long as the page lives. */
export function followLiveEnd({ rooms, mode, timers }: LiveEndOptions): Readable<LiveEnd | null> {
	const note = createStore<LiveEnd | null>(null);
	let clock: number | undefined;
	let connection: RoomConnection | undefined;
	let stopMessages: (() => void) | undefined;
	// The room as it was before the message that comes, while the player is in it.
	let before: RoomSnapshot | undefined;

	const close = (): void => {
		if (clock !== undefined) timers.clearTimeout(clock);
		clock = undefined;
		note.set(null);
	};

	const show = (next: LiveEnd): void => {
		if (clock !== undefined) timers.clearTimeout(clock);
		note.set(next);
		clock = timers.setTimeout(close, LIVE_END_NOTE_MS);
	};

	const roomOf = (stay: RoomConnection): RoomSnapshot | undefined =>
		stay.state.phase === 'in' ? stay.state.room : undefined;

	rooms.subscribe((state) => {
		const next = state.kind === 'room' ? state.connection : undefined;
		if (next === connection) return;
		stopMessages?.();
		close();
		connection = next;
		before = next && roomOf(next);
		// Heard once the room took the message in, so that the room now is the one after it.
		stopMessages = next?.onMessage((message) => {
			const after = roomOf(next);
			const heard = liveEndIn(message, before, after, mode.on);
			before = after;
			if (heard !== undefined) show(heard);
		});
	});

	return {
		subscribe: (run) => note.subscribe(run),
		get state() {
			return note.state;
		},
	};
}
