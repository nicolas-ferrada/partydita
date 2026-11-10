// A stream screen's stay: it asks where its owner plays, watches that room as a member's stay keeps
// it, and tells the room whether OBS is on air, until its link stops working.
import type { ServerMessage } from '@partydita/protocol';
import {
	getObsTicket,
	OBS_ASK_SHOWING_MS,
	OBS_ASK_WAITING_MS,
	type ObsTicket,
} from '@partydita/protocol/obsTicket';
import type { ApiClient } from '../api/client';
import { ApiError } from '../api/errors';
import type { Timers } from '../timers';
import { reconnectDelay } from './backoff';
import type { ServerClock } from './clock';
import { createWatchConnection, type WatchConnection } from './connection';
import { TIMED_OUT, withinStep } from './opening';
import type { RoomSnapshot } from './snapshot';
import type { OpenSocket } from './socket';
import type { RoomExit } from './state';

export interface StreamStayOptions {
	/** The key of the stream screen's link (`readObsLink`). */
	readonly key: string;
	/** Sends the stream screen's asks, which take no session. */
	readonly api: ApiClient;
	readonly openSocket: OpenSocket;
	readonly timers: Timers;
	/** A clock in milliseconds that never goes back, such as `performance.now()`. */
	readonly now: () => number;
	/** A random number in [0, 1), as `Math.random`. */
	readonly random: () => number;
}

/** Where a stream screen stands, as its page reads it: replaced whole by the next one. */
export type StreamStayState =
	/** Its owner is in no room, or it doesn't know where yet: there's nothing to show. */
	| { readonly phase: 'waiting' }
	/**
	 * In the room its owner is in, as it is now, or as it last was while its socket opens again. The
	 * room is the owner's (`you`), watched, with no private view.
	 */
	| { readonly phase: 'in'; readonly room: RoomSnapshot }
	/** The link no longer works, as when its owner made a new one: nothing asks again. */
	| { readonly phase: 'bad_link' };

export interface StreamStay {
	/** A store's subscribe: calls `run` with where the stay stands now and whenever that changes. */
	subscribe(run: (state: StreamStayState) => void): () => void;
	readonly state: StreamStayState;
	/**
	 * Calls `listener` with every message the room it watches sends, in order, once the stay took it
	 * in: the events to animate. Returns the function that stops it.
	 */
	onMessage(listener: (message: ServerMessage) => void): () => void;
	/** The server's clock, as the room shown estimates it, or null while none shows. */
	readonly clock: ServerClock;
	/**
	 * Tells the room whether OBS streams or records: at once where it's in the room, and again after
	 * each `welcome`, since the room forgets it with the socket. Until told, it says nothing, and the
	 * same twice in a row goes once.
	 */
	onAir(on: boolean): void;
	/**
	 * For the page showing again, which may have slept through the room: checks the room's socket
	 * as a member's stay does in the foreground, and asks for a fresh `welcome`. A socket that
	 * doesn't answer in time is lost, and the stay asks where to go. With no socket, it does nothing.
	 */
	checkNow(): void;
	/** Stops for good: lets go of the room's socket, and asks nothing again. */
	stop(): void;
}

/** The socket in the room it shows, or goes to. */
interface Watching {
	readonly roomId: string;
	readonly connection: WatchConnection;
	/** Stops hearing the connection. */
	readonly unhear: (() => void)[];
}

/**
 * Starts asking where to go at once. While its owner is in no room, it waits, and asks again after
 * `OBS_ASK_WAITING_MS`. In a room, it asks after `OBS_ASK_SHOWING_MS` whether to stay. An answer
 * with a watch ticket opens that room's socket, which only watches. Once that socket is lost, as a
 * close or a heartbeat with no answer, it asks where to go again after the room's backoff
 * (`RECONNECT_BACKOFF`), or after `OBS_ASK_SHOWING_MS` where another screen of its owner took its
 * place (`replaced`), showing the room as it last was meanwhile. A failed ask changes nothing it
 * shows, and the next one waits as long as the last answer said. Only `bad_link` ends it.
 */
export function createStreamStay({
	key,
	api,
	openSocket,
	timers,
	now,
	random,
}: StreamStayOptions): StreamStay {
	let state: StreamStayState = { phase: 'waiting' };
	const runs = new Set<(state: StreamStayState) => void>();
	const listeners = new Set<(message: ServerMessage) => void>();
	let watching: Watching | undefined;
	// The connection whose room shows, and whose clock counts: the last one welcomed.
	let shown: WatchConnection | undefined;
	// How long it waits to ask again, as the last answer said: with no room, or with one.
	let pace = OBS_ASK_WAITING_MS;
	// The sockets in a row lost before their `welcome`, which the backoff waits longer after.
	let losses = 0;
	// Whether OBS is on air, as last told, or undefined before it's told.
	let onAir: boolean | undefined;
	let askTimer: number | undefined;
	// Each ask gets the next number, and so does a socket lost meanwhile: an older answer is ignored.
	let asks = 0;
	let over = false;

	const set = (next: StreamStayState): void => {
		state = next;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(state);
	};

	const show = (next: StreamStayState): void => {
		if (next.phase !== 'in') shown = undefined;
		if (next.phase !== state.phase || next.phase === 'in') set(next);
	};

	const clearAsk = (): void => {
		if (askTimer !== undefined) timers.clearTimeout(askTimer);
		askTimer = undefined;
	};

	const askAfter = (ms: number): void => {
		clearAsk();
		if (over) return;
		askTimer = timers.setTimeout(() => {
			askTimer = undefined;
			void ask();
		}, ms);
	};

	/** Lets go of the room's socket, if any, closing it normally. */
	const letGo = (): void => {
		const was = watching;
		watching = undefined;
		if (was === undefined) return;
		for (const unhear of was.unhear) unhear();
		was.connection.close();
	};

	const tellOnAir = (connection: WatchConnection): void => {
		if (onAir !== undefined && connection.state.phase === 'in') {
			connection.send({ t: 'on_air', on: onAir });
		}
	};

	/**
	 * The room's socket is gone: it asks where to go once the backoff has passed, or, where another
	 * screen of its owner took its place, after the showing pace, so that two screens past the
	 * room's limit don't push each other out as fast as they can ask.
	 */
	const lost = (welcomed: boolean, exit: RoomExit): void => {
		letGo();
		if (!welcomed) losses += 1;
		// An answer on its way was asked for the socket that's gone.
		asks += 1;
		const replaced = exit.why === 'closed' && exit.reason === 'replaced';
		askAfter(replaced ? OBS_ASK_SHOWING_MS : reconnectDelay(losses, random));
	};

	/** Opens the room's socket with the ticket, and keeps its room while it lasts. */
	const watch = (roomId: string, ticket: string): void => {
		const connection = createWatchConnection({ roomId, ticket, openSocket, timers, now, random });
		const mine: Watching = { roomId, connection, unhear: [] };
		watching = mine;
		let welcomed = false;
		mine.unhear.push(
			connection.onMessage((message) => {
				if (message.t === 'welcome') {
					welcomed = true;
					losses = 0;
					tellOnAir(connection);
				}
				for (const listener of [...listeners]) listener(message);
			}),
		);
		// Last, since the socket may be lost already, as one the page refused to open.
		mine.unhear.push(
			connection.subscribe((connectionState) => {
				if (watching !== mine) return;
				if (connectionState.phase === 'in') {
					shown = connection;
					show({ phase: 'in', room: connectionState.room });
				} else if (connectionState.phase === 'out') {
					lost(welcomed, connectionState.exit);
				}
			}),
		);
	};

	const go = (roomId: string, ticket: string): void => {
		letGo();
		// Nothing of another room shows while this one opens.
		if (state.phase === 'in' && state.room.view.id !== roomId) show({ phase: 'waiting' });
		watch(roomId, ticket);
	};

	const badLink = (): void => {
		over = true;
		clearAsk();
		letGo();
		show({ phase: 'bad_link' });
	};

	const take = (answer: ObsTicket): void => {
		pace = answer.room === null ? OBS_ASK_WAITING_MS : OBS_ASK_SHOWING_MS;
		// First, so that a socket lost as it opens asks again after the backoff instead.
		askAfter(pace);
		if (answer.room === null) {
			letGo();
			show({ phase: 'waiting' });
		} else if (answer.ticket !== undefined) {
			go(answer.room, answer.ticket);
		}
	};

	/** Asks where to go, naming the room whose socket it has, for the server to say whether to stay. */
	async function ask(): Promise<void> {
		clearAsk();
		const mine = ++asks;
		let answer: ObsTicket | typeof TIMED_OUT;
		try {
			answer = await withinStep(timers, () => api.send(getObsTicket(key, watching?.roomId)));
		} catch (error) {
			if (mine !== asks) return;
			if (error instanceof ApiError && error.code === 'bad_link') return badLink();
			// No connection, maintenance, too many asks, or anything unexpected: what shows stays.
			return askAfter(pace);
		}
		if (mine !== asks) return;
		if (answer === TIMED_OUT) askAfter(pace);
		else take(answer);
	}

	void ask();

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: StreamStayState): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		onMessage(listener) {
			const entry = (message: ServerMessage): void => listener(message);
			listeners.add(entry);
			return () => {
				listeners.delete(entry);
			};
		},
		clock: { now: () => shown?.clock.now() ?? null },
		onAir(on) {
			if (on === onAir) return;
			onAir = on;
			if (watching !== undefined) tellOnAir(watching.connection);
		},
		checkNow() {
			watching?.connection.checkNow();
		},
		stop() {
			over = true;
			asks += 1;
			clearAsk();
			letGo();
		},
	};
}
