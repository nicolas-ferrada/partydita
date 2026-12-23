// A player's stay in a room: its socket opened with a ticket, the room kept as its messages say, and
// the socket kept checked and opened again whenever it drops, until the stay is over. The player's
// walks and moments in the plaza go out through it too.
import {
	ACTION_TIMEOUT_MS,
	advanceRoom,
	buildMoment,
	buildWalk,
	leaveRoom,
	NORMAL_CLOSE,
	OPENING_STEP_MS,
	readServerMessage,
	roomSocketPath,
	writeClientMessage,
	type Action,
	type ClientMessage,
	type Moment,
	type RoomPlatform,
	type RoomRef,
	type ServerMessage,
	type TimedWalk,
	type Toys,
	type Walk,
	type Welcome,
} from '@partydita/protocol';
import type { Timers } from '../timers';
import { createActions, type ActionOutcome, type ActOptions } from './actions';
import { reconnectDelay } from './backoff';
import { cidMaker } from './cid';
import { createServerClock, type ServerClock } from './clock';
import { exitAfter, type SocketClose } from './exit';
import { createHeartbeat } from './heartbeat';
import { createOverdueNudge } from './nudge';
import { askTicket, roomGone, type RoomSession } from './opening';
import { applyMessage, snapshotOf, type RoomSnapshot } from './snapshot';
import type { OpenSocket, RoomSocket } from './socket';
import type { RoomConnectionState, RoomExit } from './state';
import { toysAfter } from './toys';

/**
 * After this many tries in a row that failed, each next try first asks whether the room's code
 * still finds it, since a room that's gone fails the same way a dropped network does.
 */
export const RESOLVE_AFTER_FAILURES = 3;

export interface RoomConnectionOptions {
	/** The room, as the way into it answered. */
	readonly room: RoomRef;
	/**
	 * A ticket for the room's socket that the way into it brought, which the first try opens it with
	 * rather than ask for one. Every try after asks for its own, as a ticket opens one socket.
	 */
	readonly ticket?: string | undefined;
	/** The player's session, which asks for each ticket. */
	readonly session: RoomSession;
	/** Where the player plays, as the room shows it to the others. */
	readonly platform: RoomPlatform;
	/**
	 * The source of the link that brought the player (`Platform.linkSource`), which every try's
	 * socket says (`from=`). None where it's missing.
	 */
	readonly from?: string | undefined;
	readonly openSocket: OpenSocket;
	readonly timers: Timers;
	/** A clock in milliseconds that never goes back, such as `performance.now()`. */
	readonly now: () => number;
	/** A random number in [0, 1), as `Math.random`. */
	readonly random: () => number;
	/**
	 * The player was in this room's audience as the page last had it, before a reload: the first try
	 * already goes back to it, as a reconnection would, until a `welcome` says where they are.
	 */
	readonly audience?: boolean;
	/**
	 * Whether the player's streamer mode is on, as the device has it as each try opens its socket,
	 * which then says so (`live=1`). Off where it's missing.
	 */
	readonly live?: () => boolean;
}

export interface RoomConnection {
	/**
	 * A store's subscribe: calls `run` with where the connection stands now and whenever that
	 * changes, the room included. The walks aren't part of it: they come too often for screens.
	 */
	subscribe(run: (state: RoomConnectionState) => void): () => void;
	readonly state: RoomConnectionState;
	/**
	 * Where each other member here is in the plaza, by id: from the `welcome`, with when the room
	 * got each, then each `walk` as it comes. A member who hasn't walked since connecting isn't in
	 * it, and one who goes is dropped. It changes in place, and empties once the stay is over.
	 */
	readonly walks: ReadonlyMap<string, Walk | TimedWalk>;
	/**
	 * Calls `listener` with every message the room sends, in order, once the connection took it in:
	 * the walks and the events to animate, for the plaza and the games. A `welcome` means the room
	 * starts over from it. Returns the function that stops it.
	 */
	onMessage(listener: (message: ServerMessage) => void): () => void;
	/** Sends a message on the socket, in the room or at its door, and says whether it could. */
	send(message: ClientMessage): boolean;
	/**
	 * Sends an action in the room, with a random id and the view's `step` when `atStep` gives it, and
	 * settles with how it went: the first answer with its id, or a failure, never a rejection. One
	 * with no answer in `ACTION_TIMEOUT_MS` fails, and the socket is checked with a heartbeat whose
	 * own answer it waits for. One still waiting when the socket drops fails at once.
	 */
	act(action: Action<string>, options?: ActOptions): Promise<ActionOutcome>;
	/**
	 * The server's clock, which every countdown runs on: estimated again after each `welcome`, and
	 * kept while the room opens again.
	 */
	readonly clock: ServerClock;
	/**
	 * Tells the room where the player is in the plaza, in the shape it takes (`buildWalk`), and says
	 * whether it could: not when it isn't a walk, or the player isn't in the room. How often is the
	 * caller's (`WALK_INTERVAL_MS`). The room has no walk of the player after a `welcome` until the
	 * next one.
	 */
	walk(walk: Walk): boolean;
	/**
	 * Sends a moment in the plaza, a gesture, a phrase, a kick or a hit, in the shape the room takes
	 * (`buildMoment`), with an id of its own, and says whether it went out: not when it isn't one,
	 * or the player isn't one of the room's members, as from its audience. One per press or swing,
	 * never on a timer. The room answers none that went out: one it refuses calls `refused` with its
	 * code (`MOMENT_ERROR_CODES`), when that comes within `ACTION_TIMEOUT_MS` on the same socket.
	 */
	moment(moment: Moment, refused?: (code: string) => void): boolean;
	/**
	 * The plaza's toys as the room has them, for a plaza drawn at any time: the piñata and the
	 * ball's last kick, from a member's `welcome`, then as each kick, hit and break comes, a kick
	 * with when it came on the server's clock (`toysAfter`). Null until a `welcome` brings them,
	 * in the room's audience, and once the stay is over.
	 */
	readonly toys: Toys | null;
	/**
	 * For the app coming back to the foreground: checks the socket with a heartbeat whose own answer
	 * it waits for, and asks for a fresh `welcome`, since the page may have slept through the room.
	 * No answer in time means the socket is dead, and the room opens again. While it waits to try
	 * opening again, it tries now.
	 */
	checkNow(): void;
	/**
	 * "Join", at the door of a room where someone streams: says yes, and the room lets the player in
	 * with a `welcome`, meanwhile opening as before the door. The yes holds for the rest of the stay:
	 * the door that comes again on a reconnection is gone through by itself, with nothing shown.
	 * Anywhere but at the door, it does nothing.
	 */
	join(): void;
	/** Opens the room again once the stay is over, as "Play here" or "Try again" do. */
	retry(): void;
	/** Leaves the room for good, giving up the seat: tells the room, and closes the socket normally. */
	leave(): void;
}

/** The socket of the try under way. */
interface Current {
	readonly socket: RoomSocket;
	open: boolean;
	/** Its first message came: a `welcome`, or the door's. */
	answered: boolean;
	welcomed: boolean;
	/** The code of an `err` without a `cid`, which says why the server is about to close it. */
	said?: string;
}

/**
 * Starts opening the room at once, and stays there until the player leaves, or the server or a
 * failure says the stay is over: a socket that drops, or doesn't answer the heartbeat, opens again
 * with a new ticket after the contract's backoff.
 */
export function createRoomConnection({
	room,
	ticket: given,
	session,
	platform,
	from,
	openSocket,
	timers,
	now,
	random,
	audience = false,
	live = () => false,
}: RoomConnectionOptions): RoomConnection {
	let state: RoomConnectionState = { phase: 'connecting' };
	const runs = new Set<(state: RoomConnectionState) => void>();
	const listeners = new Set<(message: ServerMessage) => void>();
	const walks = new Map<string, Walk | TimedWalk>();
	let toys: Toys | null = null;
	// The moments that went out with somewhere to say they were refused, by their id, each until its
	// wait is over or its socket goes.
	const refusals = new Map<
		string,
		{ readonly refused: (code: string) => void; readonly timer: number }
	>();
	// The room as it last was, kept while the socket opens again.
	let snapshot: RoomSnapshot | undefined;
	// Each try gets the next number, and so does dropping its socket: anything an older one settles
	// or says afterwards is ignored.
	let generation = 0;
	// The tries in a row that never got a `welcome`.
	let failures = 0;
	let current: Current | undefined;
	let stepTimer: number | undefined;
	let retryTimer: number | undefined;
	// A `hello` went out, and its `welcome` hasn't come yet.
	let helloAsked = false;
	// The last `welcome` put the player in the audience, or the page had them in it before a reload:
	// every try goes back to it, so that a free place is never taken by surprise. Kept through the
	// end of a stay, for "Play here".
	let inAudience = audience;
	// The player said yes at this room's door in this stay, as the contract asks to remember.
	let saidYes = false;

	const set = (next: RoomConnectionState): void => {
		state = next;
		// Before the subscribers, who may move the state on again: the nudge follows the last one.
		nudge.follow(state.phase === 'in' ? state.room.view : undefined);
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(state);
	};

	// Read after `set`, whose subscribers may have moved it on: a plain read would keep the narrowed
	// type from before.
	const phase = (): RoomConnectionState['phase'] => state.phase;

	const transmit = (message: ClientMessage): boolean => {
		if (!current?.open) return false;
		current.socket.send(writeClientMessage(message));
		return true;
	};

	const heartbeat = createHeartbeat({
		timers,
		now,
		beat: () => transmit({ t: 'hb' }),
		dead: () => lost(),
	});

	const newCid = cidMaker(random);

	const actions = createActions({
		timers,
		newCid,
		send: (message) => state.phase === 'in' && transmit(message),
		// Others' news can keep coming while this socket's uploads are stuck: only the heartbeat's own
		// answer says it still works.
		timedOut: () => {
			if (current?.answered) heartbeat.check(true);
		},
	});

	const clock = createServerClock({
		now,
		newCid,
		ping: (cid) => transmit({ t: 'ping', cid }),
		// A phase that starts with a `welcome` is timed on the welcome's time, which the pings correct.
		changed: () => nudge.clockChanged(),
	});

	const nudge = createOverdueNudge({
		timers,
		random,
		serverNow: () => clock.now(),
		// Its outcome changes nothing: the next `state` closes the phase, or the nudge goes again.
		advance: () => void actions.act(advanceRoom()),
	});

	const clearStep = (): void => {
		if (stepTimer !== undefined) timers.clearTimeout(stepTimer);
		stepTimer = undefined;
	};

	const clearRetry = (): void => {
		if (retryTimer !== undefined) timers.clearTimeout(retryTimer);
		retryTimer = undefined;
	};

	/** Gives a step of opening the socket its wait, past which the try failed. */
	const startStep = (mine: number): void => {
		clearStep();
		stepTimer = timers.setTimeout(() => {
			stepTimer = undefined;
			if (mine === generation) lost();
		}, OPENING_STEP_MS);
	};

	/** Lets go of the socket under way, if any, and ignores whatever it says from now on. */
	const drop = (code?: number): void => {
		generation += 1;
		heartbeat.stop();
		clearStep();
		current?.socket.close(code);
		current = undefined;
		actions.drop();
		for (const { timer } of refusals.values()) timers.clearTimeout(timer);
		refusals.clear();
	};

	const end = (exit: RoomExit): void => {
		drop();
		clearRetry();
		snapshot = undefined;
		walks.clear();
		toys = null;
		failures = 0;
		helloAsked = false;
		// The yes was this stay's, which ends here, even if a `retry` opened the room again, and so was
		// the audience the player left, here or, as the room's normal close says, elsewhere.
		if (exit.why === 'left') {
			saidYes = false;
			inAudience = false;
		}
		set({ phase: 'out', exit });
	};

	/** Tries again once the backoff has passed, saying the room is opening meanwhile. */
	const later = (): void => {
		if (snapshot === undefined) {
			if (state.phase !== 'connecting') set({ phase: 'connecting' });
		} else if (state.phase !== 'reconnecting') {
			set({ phase: 'reconnecting', room: snapshot });
		}
		// A subscriber may have ended the stay as it heard, as the player leaving does.
		if (phase() === 'out') return;
		retryTimer = timers.setTimeout(
			() => {
				retryTimer = undefined;
				void attempt();
			},
			reconnectDelay(failures, random),
		);
	};

	const failed = (): void => {
		failures += 1;
		later();
	};

	/** The socket closed, went dead or took too long: the stay ends, or the room opens again. */
	function lost(close?: SocketClose): void {
		const was = current;
		drop();
		const exit = exitAfter(close, was?.said);
		if (exit !== undefined) end(exit);
		else if (was?.welcomed) later();
		else failed();
	}

	const askHello = (): void => {
		if (!helloAsked) helloAsked = transmit({ t: 'hello' });
	};

	/** Goes through the door: the room's `welcome` is the opening's next step. */
	const knock = (): void => {
		transmit({ t: 'join' });
		startStep(generation);
	};

	/** The socket's first message, a `welcome` or the door's: opening is over. */
	const answered = (socket: Current): void => {
		clearStep();
		if (socket.answered) return;
		socket.answered = true;
		heartbeat.start();
	};

	const welcome = (socket: Current, message: Welcome): void => {
		answered(socket);
		socket.welcomed = true;
		failures = 0;
		helloAsked = false;
		inAudience = message.audience !== undefined;
		snapshot = snapshotOf(message);
		walks.clear();
		for (const [id, walk] of Object.entries(message.walks ?? {})) walks.set(id, walk);
		toys = toysAfter(toys, message, null);
		// Before the room is told, so that whatever counts down in it starts from the new estimate.
		clock.welcomed(message.serverTime);
		set({ phase: 'in', room: snapshot });
	};

	/** Tells the moment `cid`'s sender that the room refused it, if it waits to know. */
	const refuse = (cid: string, code: string): void => {
		const waiting = refusals.get(cid);
		if (waiting === undefined) return;
		refusals.delete(cid);
		timers.clearTimeout(waiting.timer);
		waiting.refused(code);
	};

	/** Takes a message in: the room, the walks, and what the server says before it closes. */
	const take = (socket: Current, message: ServerMessage): void => {
		switch (message.t) {
			case 'welcome':
				return welcome(socket, message);
			case 'live':
				answered(socket);
				if (saidYes) return knock();
				return set({ phase: 'door', streamers: message.streamers });
			case 'err':
				if (message.cid === undefined) socket.said = message.code;
				else refuse(message.cid, message.code);
				return;
			case 'moved':
				// The server closes the socket right after: the stay is over here at once, rather than
				// once the close comes, which it may not on a socket that's going dead.
				return end({ why: 'moved', room: message.room });
			case 'walk':
				if (state.phase === 'in') walks.set(message.id, message);
				return;
			case 'plaza':
				if (state.phase === 'in') toys = toysAfter(toys, message, clock.now());
				return;
			case 'pong':
				return clock.heard(message);
		}
		if (state.phase !== 'in' || snapshot === undefined) return;
		if (message.t === 'presence') {
			for (const id of walks.keys()) if (!message.online.includes(id)) walks.delete(id);
		}
		const applied = applyMessage(snapshot, message);
		if (applied.gap) askHello();
		if (applied.room === snapshot) return;
		snapshot = applied.room;
		set({ phase: 'in', room: snapshot });
	};

	const received = (socket: Current, text: string): void => {
		let message: ServerMessage | null;
		try {
			message = readServerMessage(text);
		} catch {
			// Off the API's shape, and so maybe a change missed: a fresh `welcome` puts it right.
			heartbeat.heard(false);
			if (state.phase === 'in') askHello();
			return;
		}
		heartbeat.heard(message?.t === 'hb_ack');
		// A type this app doesn't know is ignored.
		if (message === null) return;
		// Before the room takes it in, since a subscriber that hears it may leave, which fails every
		// action still waiting. Their outcomes still come after the room has it, as promises settle.
		actions.heard(message);
		take(socket, message);
		for (const listener of [...listeners]) listener(message);
	};

	const open = (mine: number, ticket: string): void => {
		const path = roomSocketPath(room.roomId, ticket, platform, {
			from,
			live: live(),
			audience: inAudience,
		});
		let socket: Current;
		try {
			socket = {
				socket: openSocket(path, {
					open: () => {
						if (mine !== generation) return;
						socket.open = true;
						startStep(mine);
					},
					message: (text) => {
						if (mine === generation) received(socket, text);
					},
					close: (code, reason) => {
						if (mine === generation) lost({ code, reason });
					},
				}),
				open: false,
				answered: false,
				welcomed: false,
			};
		} catch {
			// What a refused socket throws can hold its address, and so the ticket: it goes no further.
			failed();
			return;
		}
		current = socket;
		startStep(mine);
	};

	/** One try at opening the room's socket. */
	const attempt = async (): Promise<void> => {
		clearRetry();
		const mine = ++generation;
		if (failures > 0 && failures % RESOLVE_AFTER_FAILURES === 0) {
			const gone = await roomGone(session, room, timers);
			if (mine !== generation) return;
			if (gone) return end({ why: 'gone' });
		}
		// The way in's ticket, spent by this first try, which has had nothing to wait for.
		const ticket = given;
		given = undefined;
		if (ticket !== undefined) return open(mine, ticket);
		const outcome = await askTicket(session, room.roomId, timers);
		if (mine !== generation) return;
		if ('exit' in outcome) end(outcome.exit);
		else if ('retry' in outcome) failed();
		else open(mine, outcome.ticket);
	};

	void attempt();

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: RoomConnectionState): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		walks,
		onMessage(listener) {
			const entry = (message: ServerMessage): void => listener(message);
			listeners.add(entry);
			return () => {
				listeners.delete(entry);
			};
		},
		send(message) {
			return (state.phase === 'in' || state.phase === 'door') && transmit(message);
		},
		act(action, options) {
			return actions.act(action, options);
		},
		clock: { now: () => clock.now() },
		walk(walk) {
			const built = buildWalk(walk);
			return built !== null && state.phase === 'in' && transmit({ t: 'walk', ...built });
		},
		moment(moment, refused) {
			const built = buildMoment(moment);
			if (built === null || state.phase !== 'in' || state.room.audience !== undefined) return false;
			const cid = newCid();
			if (!transmit({ t: 'plaza', cid, ...built })) return false;
			if (refused) {
				const timer = timers.setTimeout(() => refusals.delete(cid), ACTION_TIMEOUT_MS);
				refusals.set(cid, { refused, timer });
			}
			return true;
		},
		get toys() {
			return toys;
		},
		checkNow() {
			if (current?.answered) {
				// Others' news can keep coming on a socket whose uploads are stuck, as one the page
				// slept with may be: only the heartbeat's own answer says it still works.
				heartbeat.check(true);
				if (state.phase === 'in') askHello();
			} else if (retryTimer !== undefined) {
				void attempt();
			}
		},
		join() {
			if (state.phase !== 'door') return;
			saidYes = true;
			knock();
			set(
				snapshot === undefined
					? { phase: 'connecting' }
					: { phase: 'reconnecting', room: snapshot },
			);
		},
		retry() {
			if (state.phase !== 'out') return;
			set({ phase: 'connecting' });
			// A subscriber may have ended the stay again as it heard.
			if (phase() === 'connecting') void attempt();
		},
		leave() {
			if (state.phase === 'out') return;
			// Without a cid: nothing waits for its answer, since the socket closes right behind it.
			if (state.phase === 'in') transmit({ t: 'act', type: leaveRoom().type });
			drop(NORMAL_CLOSE);
			end({ why: 'left' });
		},
	};
}
