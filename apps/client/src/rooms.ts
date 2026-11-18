// The player's way into a room, and their stay there. Once the player may play, the room the page
// was opened with is joined by itself, or else the room of the Activity the app runs in, once per
// page. Otherwise the player stands in their own plaza, where a press creates a room, joins one by
// its code, or goes to the Activity's room. A way in that fails says why, from the server's code,
// and nothing tries again without a press. The stay itself lives in the room's connection, until
// the player leaves, the session that got them in ends, or the room says they left it elsewhere,
// the host takes them out of the room, or the room is gone or full, which their own plaza then
// says. A stay that meets the server's maintenance shows its screen, whose "Try again" opens the
// room again, and any other end is the room's panel's to say.
import {
	ApiError,
	describeFailure,
	type ActivityRoom,
	type Capability,
	type MessageKey,
	type RoomConnection,
	type RoomExit,
	type Session,
} from '@partydita/core';
import {
	createRoom,
	findRoomByCode,
	getActivityRoom,
	isErrorCode,
	roomCode,
	type ActivityRoomErrorCode,
	type ApiRequest,
	type ContentLocale,
	type CreateRoomErrorCode,
	type RoomByCodeErrorCode,
	type RoomRef,
} from '@partydita/protocol';
import type { Step } from './maintenance';
import type { ReadyToPlay } from './readyToPlay';

/** How the player gets into a room: creating one, by its code, or the Activity's. */
export type Way = 'create' | 'code' | 'activity';

/** Why a way into a room failed, as the panel says it. */
export type RoomFailure = Extract<
	MessageKey,
	| 'room.badCode'
	| 'room.notFound'
	| 'room.tooManyAttempts'
	| 'room.tooManyRooms'
	| 'room.serversFull'
	| 'room.activityUnreachable'
	| 'room.activityTooOften'
	| 'failure.unexpected'
	| 'failure.offline'
	| 'failure.wait'
>;

/** Why the last stay ended, other than by leaving here, as the player's own plaza says it. */
export type StayEnd = Extract<
	MessageKey,
	'room.left' | 'room.removed' | 'room.blocked' | 'room.gone' | 'room.fullNow' | 'room.audienceFull'
>;

/** What the end of a stay comes to. */
export type StayOutcome =
	/** Back in the player's own plaza, which says why. */
	| { readonly kind: 'home'; readonly ended: StayEnd }
	/**
	 * The room's panel stays, saying why, with the press that opens the room again: "Play here",
	 * which takes the room back from the tab or device that took over, or "Try again".
	 */
	| {
			readonly kind: 'stopped';
			readonly text: Extract<
				MessageKey,
				| 'room.replaced'
				| 'room.noPlace'
				| 'room.serversFull'
				| 'room.lost'
				| 'door.timedOut'
				| 'failure.unexpected'
				| 'failure.offline'
				| 'failure.wait'
			>;
			readonly again: Extract<MessageKey, 'room.playHere' | 'failure.retry'>;
	  }
	/** The server's maintenance: its screen, whose "Try again" opens the room again. */
	| { readonly kind: 'maintenance' };

/**
 * What a close's reason, or the `err` before it, comes to. A reason not here can work again: "Try
 * again".
 */
const CLOSED = new Map<string, StayOutcome>([
	// The host removed the player, who may come back with the code.
	['removed', { kind: 'home', ended: 'room.removed' }],
	// The host blocked the player, also as they try to come back.
	['kicked', { kind: 'home', ended: 'room.blocked' }],
	// No place for the player in the room, or in its audience: trying again at once won't find one.
	['room_full', { kind: 'home', ended: 'room.fullNow' }],
	['audience_full', { kind: 'home', ended: 'room.audienceFull' }],
	['replaced', { kind: 'stopped', text: 'room.replaced', again: 'room.playHere' }],
	['too_many_connections', { kind: 'stopped', text: 'room.noPlace', again: 'failure.retry' }],
	// The servers had no place for a room nobody had entered yet: the room stays, and "Try again" may
	// get the player in once the servers have place.
	['servers_full', { kind: 'stopped', text: 'room.serversFull', again: 'failure.retry' }],
	// The player never answered the door of a room where someone streams: trying again meets it again.
	['live_timeout', { kind: 'stopped', text: 'door.timedOut', again: 'failure.retry' }],
]);

const LEFT: StayOutcome = { kind: 'home', ended: 'room.left' };
const GONE: StayOutcome = { kind: 'home', ended: 'room.gone' };
const MAINTENANCE_END: StayOutcome = { kind: 'maintenance' };

/**
 * What the end of a stay comes to, by why the room's connection says it's over: nothing of its own
 * when the player's session ended, which ends the stay itself. The player's own leave here ends it
 * too, before its connection says so, so a stay over as left is one the room closed normally
 * without this page asking, as when the player leaves from another tab or device.
 */
export function stayEnd(exit: RoomExit): StayOutcome | undefined {
	switch (exit.why) {
		case 'left':
			return LEFT;
		case 'signed_out':
			return undefined;
		case 'gone':
			return GONE;
		case 'failed': {
			const { failure } = exit;
			if (failure.kind === 'maintenance') return MAINTENANCE_END;
			const text = failure.kind === 'note' ? failure.text : 'failure.unexpected';
			return { kind: 'stopped', text, again: 'failure.retry' };
		}
		case 'closed':
			return (
				CLOSED.get(exit.reason) ?? { kind: 'stopped', text: 'room.lost', again: 'failure.retry' }
			);
	}
}

/** Where the player stands with rooms: a snapshot, replaced whole by the next one. */
export type RoomsState =
	/**
	 * The player may not get into a room yet: they aren't signed in, or the terms wait. The code of
	 * the room the page was opened with waits too, if any.
	 */
	| { readonly kind: 'waiting'; readonly code?: string }
	/**
	 * In no room, in their own plaza, with why the last way in failed, if it did, or why the last
	 * stay ended, if they left it elsewhere, the host took them out, or the room is gone or full.
	 */
	| { readonly kind: 'none'; readonly failure?: RoomFailure; readonly ended?: StayEnd }
	/** A way in on its way, with the code it looks for, if any. */
	| { readonly kind: 'finding'; readonly way: Way; readonly code?: string }
	/** In a room: the way in, and the connection the stay lives in, which says how it goes. */
	| {
			readonly kind: 'room';
			readonly room: RoomRef;
			readonly way: Way;
			readonly connection: RoomConnection;
	  };

export interface Rooms {
	/** A store's subscribe: calls `run` with the state now and whenever it changes. */
	subscribe(run: (state: RoomsState) => void): () => void;
	readonly state: RoomsState;
	/** Whether the app runs in an Activity, whose room the player can go to. */
	readonly activity: boolean;
	/** "Create a room", in no room: its content in the player's language. Never rejects. */
	create(): Promise<void>;
	/** "Join", in no room, with the code the player typed, in any case. Never rejects. */
	join(typed: string): Promise<void>;
	/** Goes to the Activity's room, in no room, where the app runs in one. Never rejects. */
	joinActivity(): Promise<void>;
	/** Leaves the room for good: the room is told, and the player is back in their own plaza. */
	leave(): void;
}

export interface RoomsOptions {
	/** Sends the ways in, and the stay ends once it's gone. */
	readonly session: Pick<Session, 'subscribe' | 'state' | 'send'>;
	/** Whether the player may get into a room now. */
	readonly ready: Pick<ReadyToPlay, 'subscribe' | 'state'>;
	/** The room of the Activity the app runs in, where it runs in one. */
	readonly activityRoom: Capability<ActivityRoom>;
	/** The language of a room's content, if it's created now: the player's own. */
	readonly locale: () => ContentLocale;
	/** The code of the room the page was opened with, if any. */
	readonly linked: string | undefined;
	/** Opens the stay in a room: its connection. */
	readonly connect: (room: RoomRef) => RoomConnection;
	/** A way in met the server's maintenance: its screen shows, and its "Try again" runs `step`. */
	readonly onMaintenance: (step: Step) => void;
}

/**
 * What each way's own codes say, the `too_many_*` among them, which any other call shows as a
 * plain wait. Each way has its own, since the same code can mean another thing on another way.
 */
type Refusals<Code extends string> = Readonly<Record<Code, RoomFailure>>;

const CREATE_REFUSALS: Refusals<CreateRoomErrorCode> = {
	too_many_rooms: 'room.tooManyRooms',
	servers_full: 'room.serversFull',
};

const CODE_REFUSALS: Refusals<RoomByCodeErrorCode> = {
	room_not_found: 'room.notFound',
	too_many_attempts: 'room.tooManyAttempts',
};

/**
 * The Activity's room failing says only that it couldn't be reached, which nothing but trying again
 * helps, unless the player asked for it too often lately, when they wait first.
 */
const ACTIVITY_REFUSALS: Refusals<ActivityRoomErrorCode> = {
	bad_instance: 'room.activityUnreachable',
	discord_login_required: 'room.activityUnreachable',
	not_in_instance: 'room.activityUnreachable',
	instance_check_failed: 'room.activityUnreachable',
	instance_check_unavailable: 'room.activityUnreachable',
	too_many_rooms: 'room.activityTooOften',
};

/** What a way in came to: the room, why it failed, or the server's maintenance. */
type Found =
	{ readonly room: RoomRef } | { readonly failure: RoomFailure } | { readonly maintenance: true };

const MAINTENANCE: Found = { maintenance: true };
const UNREACHABLE: Found = { failure: 'room.activityUnreachable' };

const NONE: RoomsState = { kind: 'none' };
const WAITING: RoomsState = { kind: 'waiting' };

/**
 * Follows the session and whether the player may play for as long as the page lives, and gets the
 * player into the room the page was opened with, or the Activity's, once they may.
 */
export function createRooms({
	session,
	ready,
	activityRoom,
	locale,
	linked,
	connect,
	onMaintenance,
}: RoomsOptions): Rooms {
	let state: RoomsState = linked === undefined ? WAITING : { kind: 'waiting', code: linked };
	// Each way in gets the next number, and so does each end of a stay: what an older one settles
	// with is dropped.
	let generation = 0;
	const runs = new Set<(state: RoomsState) => void>();

	const set = (next: RoomsState): void => {
		if (next === state) return;
		state = next;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(state);
	};

	/**
	 * In no room: the panel, with why a way in failed or the stay ended, or nothing until the player
	 * may play.
	 */
	const idle = (failure?: RoomFailure, ended?: StayEnd): RoomsState => {
		if (!ready.state) return WAITING;
		if (ended !== undefined) return { kind: 'none', ended };
		return failure === undefined ? NONE : { kind: 'none', failure };
	};

	// Stops following the stay's connection, while there's one.
	let unfollow: (() => void) | undefined;

	const stopFollowing = (): void => {
		unfollow?.();
		unfollow = undefined;
	};

	/**
	 * Opens the stay's room again, and settles once that try is over: in the room, at its door, or
	 * out of it again. The maintenance screen waits on it, so that it stays while the try runs rather
	 * than going and coming back, with the focus lost on the way.
	 */
	const reopen = (connection: RoomConnection): Promise<void> =>
		new Promise((resolve) => {
			connection.retry();
			let over = false;
			const stop = connection.subscribe((now) => {
				if (over || now.phase === 'connecting' || now.phase === 'reconnecting') return;
				over = true;
				resolve();
				// Later: a subscriber is told the state at once, before `stop` is there.
				queueMicrotask(() => stop());
			});
		});

	/** Whether `connection` is the stay's, which hasn't ended. */
	const staying = (connection: RoomConnection): boolean =>
		state.kind === 'room' && state.connection === connection;

	/**
	 * Follows the stay, which ends here once its connection says the player left it elsewhere, the
	 * host took them out, or the room is gone or full. One that meets the server's maintenance shows
	 * its screen.
	 */
	const follow = (connection: RoomConnection): void => {
		let following = true;
		const stop = connection.subscribe((now) => {
			if (!following || now.phase !== 'out' || !staying(connection)) return;
			const outcome = stayEnd(now.exit);
			if (outcome?.kind === 'maintenance') {
				// A stay that ended meanwhile, as with the session, stays over: nothing would follow it.
				onMaintenance(() => (staying(connection) ? reopen(connection) : undefined));
			} else if (outcome?.kind === 'home') {
				stopFollowing();
				generation += 1;
				set(idle(undefined, outcome.ended));
			}
		});
		unfollow = () => {
			following = false;
			stop();
		};
	};

	/** Sends a way in, and tells what it came to, its own codes as `refusals` say them. */
	const send = async <Code extends string>(
		request: ApiRequest<RoomRef, Code>,
		refusals: Refusals<Code>,
	): Promise<Found> => {
		try {
			return { room: await session.send(request) };
		} catch (error) {
			if (error instanceof ApiError && isErrorCode(request.errors, error.code)) {
				return { failure: refusals[error.code] };
			}
			const failure = describeFailure(error);
			if (failure.kind === 'maintenance') return MAINTENANCE;
			return { failure: failure.kind === 'note' ? failure.text : 'failure.unexpected' };
		}
	};

	/**
	 * Runs a way in, and gets the player into the room it finds. Its failure says why, and the
	 * maintenance screen's "Try again" runs `again`.
	 */
	const attempt = async (
		way: Way,
		find: () => Promise<Found>,
		again: Step,
		code?: string,
	): Promise<void> => {
		const mine = ++generation;
		set({ kind: 'finding', way, ...(code === undefined ? {} : { code }) });
		const found = await find();
		if (mine !== generation) return;
		if ('room' in found) {
			const connection = connect(found.room);
			set({ kind: 'room', room: found.room, way, connection });
			follow(connection);
		} else if ('failure' in found) {
			set(idle(found.failure));
		} else {
			set(idle());
			onMaintenance(again);
		}
	};

	const createOne = (): Promise<void> =>
		attempt(
			'create',
			() => send(createRoom(locale()), CREATE_REFUSALS),
			() => rooms.create(),
		);

	const findByCode = (code: string): Promise<void> =>
		attempt(
			'code',
			() => send(findRoomByCode(code), CODE_REFUSALS),
			() => rooms.join(code),
			code,
		);

	const findActivity = (): Promise<void> =>
		attempt(
			'activity',
			async () => {
				if (!activityRoom.available) return UNREACHABLE;
				let instanceId: string;
				try {
					instanceId = await activityRoom.instanceId();
				} catch {
					// The platform never got ready to say which Activity this is.
					return UNREACHABLE;
				}
				return send(getActivityRoom({ instanceId, locale: locale() }), ACTIVITY_REFUSALS);
			},
			() => rooms.joinActivity(),
		);

	/** Ends the stay, or drops the way in on its way, if any. */
	const end = (): void => {
		stopFollowing();
		if (state.kind === 'room') state.connection.leave();
		if (state.kind === 'room' || state.kind === 'finding') {
			generation += 1;
			set(idle());
		}
	};

	// Once the player may play, what the page was opened for: the room it names, else the
	// Activity's. Once only: after that, the player picks.
	let plan: (() => Promise<void>) | undefined =
		linked !== undefined
			? () => findByCode(linked)
			: activityRoom.available
				? findActivity
				: undefined;

	const rooms: Rooms = {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: RoomsState): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		activity: activityRoom.available,
		async create() {
			if (state.kind === 'none') await createOne();
		},
		async join(typed) {
			if (state.kind !== 'none') return;
			const code = roomCode(typed);
			// Not a code at all: it would only spend one of the player's tries.
			if (code === undefined) set({ kind: 'none', failure: 'room.badCode' });
			else await findByCode(code);
		},
		async joinActivity() {
			if (state.kind === 'none' && activityRoom.available) await findActivity();
		},
		leave() {
			if (state.kind === 'room') end();
		},
	};

	// The stay, or the way in on its way, belongs to the player who signed in: it ends with their
	// session.
	session.subscribe((player) => {
		if (player === null) end();
	});

	ready.subscribe((now) => {
		if (!now) {
			if (state.kind === 'none') set(WAITING);
			return;
		}
		if (state.kind !== 'waiting') return;
		const next = plan;
		plan = undefined;
		if (next) void next();
		else set(NONE);
	});

	return rooms;
}

/**
 * The code of the room the page's address carries: the one the player is in, or is getting into,
 * or waits to, by its code. None in no room.
 */
export function addressedRoom(state: RoomsState): string | undefined {
	switch (state.kind) {
		case 'room':
			return state.room.code;
		case 'finding':
		case 'waiting':
			return state.code;
		case 'none':
			return undefined;
	}
}
