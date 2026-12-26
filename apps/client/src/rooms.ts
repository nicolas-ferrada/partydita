// The player's way into a room, and their stay there: once they may play, they're always in one.
// The room the page was opened with is joined by itself, once per page, or else the player starts
// where they arrive alone: a public room, which the server picks in their language, where the page
// starts one, or else home: the room of the Activity the app runs in, or else their own room, which
// the server gives back while it's still theirs, on a reload or in another tab too. A public room
// the server doesn't give takes them home, saying nothing: they never asked for it. Where the
// sign-in that lets them play brought the public room in its own answer, with its socket's ticket,
// the start takes that one rather than ask for it. A page whose
// link finds another room than the one the player was last in leaves that one as it joins the
// link's. Leaving a room takes them home, and so do a link whose room isn't found and a stay that
// ends without them leaving here, as when the host takes them out, or the room is gone or full,
// which home then says.
// A code typed in a room is looked for while the player stays, and so are a public room they ask
// for and their own room, and moving to the room found leaves this one first. A public room the server moves to a fuller one takes the player there at once, with no
// screen between, and one that can't be opened then finds them another public room. Where home can't
// come, the player is told why, from the server's code, with "Try again" and the field for a room's
// code, and nothing tries again without a press; so are they where home is the room they just left,
// as the Activity's: going back in would only meet what they left again, as its live door. The stay
// itself lives in the room's
// connection, until the player leaves, the session that got them in ends, or it ends as above. A
// stay that meets the server's maintenance shows its screen, whose "Try again" opens the room
// again, and any other end that doesn't take the player home pauses the room under a layer that
// says why (roomPause.ts). Wherever a way in, or a stay's ticket, meets the player's suspension, the
// stay, or the way in, ends, and the suspended screen shows instead of the room until the session
// ends: nothing asks for a room again meanwhile.
import {
	ApiError,
	describeFailure,
	suspensionOf,
	type ActivityRoom,
	type Capability,
	type MessageKey,
	type RoomConnection,
	type RoomExit,
	type RoomSnapshot,
	type Session,
} from '@partydita/core';
import {
	findRoomByCode,
	getActivityRoom,
	BANNED,
	isErrorCode,
	myRoom,
	publicRoom,
	roomCode,
	type ActivityRoomErrorCode,
	type ApiRequest,
	type Ban,
	type ContentLocale,
	type CreateRoomErrorCode,
	type GivenRoom,
	type PublicRoomErrorCode,
	type RoomByCodeErrorCode,
	type RoomRef,
} from '@partydita/protocol';
import type { Step } from './maintenance';
import type { ReadyToPlay } from './readyToPlay';
import { membersOf } from './roomMembers';

/** How the player gets into a room: their own, a public one, by its code, or the Activity's. */
export type Way = 'mine' | 'public' | 'code' | 'activity';

/** The way home: the Activity's room where the app runs in one, else the player's own. */
export type Home = Extract<Way, 'mine' | 'activity'>;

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

/** Why the last stay ended, other than by leaving here, as home says it. */
export type StayEnd = Extract<
	MessageKey,
	'room.left' | 'room.removed' | 'room.blocked' | 'room.gone' | 'room.fullNow' | 'room.audienceFull'
>;

/**
 * What the player is told as they're taken home, or where home couldn't come: why a way in failed,
 * or why the last stay ended.
 */
export type RoomNote = RoomFailure | StayEnd;

/** Why the player was taken home, where they didn't choose to go: never a code they typed. */
export type Back = Exclude<RoomNote, 'room.badCode'>;

/** What the end of a stay comes to. */
export type StayOutcome =
	/** Home, which says why. */
	| { readonly kind: 'home'; readonly ended: StayEnd }
	/**
	 * The room pauses under a layer that says why, under a title where another tab or device took
	 * the room over, with the press that opens the room again: "Play here", which takes it back from
	 * there, or "Try again".
	 */
	| {
			readonly kind: 'stopped';
			readonly title?: Extract<MessageKey, 'room.replaced'>;
			readonly text: Extract<
				MessageKey,
				| 'room.pausedHere'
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
	| { readonly kind: 'maintenance' }
	/** The player's suspension: the suspended screen, instead of the room. */
	| { readonly kind: 'suspended'; readonly ban: Ban }
	/** A public room moved the player to a fuller one, `room`: the stay goes on there. */
	| { readonly kind: 'moved'; readonly room: RoomRef };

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
	[
		'replaced',
		{ kind: 'stopped', title: 'room.replaced', text: 'room.pausedHere', again: 'room.playHere' },
	],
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
		case 'moved':
			return { kind: 'moved', room: exit.room };
		case 'banned':
			return { kind: 'suspended', ban: exit.ban };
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
	 * A way in on its way, or waiting on the maintenance screen's "Try again", with the code it looks
	 * for, if any, and why the player goes home, where they didn't choose to.
	 */
	| {
			readonly kind: 'finding';
			readonly way: Way;
			readonly code?: string;
			readonly back?: Back;
	  }
	/**
	 * In no room: home couldn't come, or a stay in the Activity's room ended without the player
	 * leaving, or a code they typed here found no room. Says why, for "Try again", which goes home.
	 */
	| { readonly kind: 'failed'; readonly failure: RoomNote }
	/**
	 * In no room: the player's account is suspended, as a way in or a stay's ticket said. The
	 * suspended screen shows instead of the room, with nothing that asks for one again.
	 */
	| { readonly kind: 'suspended'; readonly ban: Ban }
	/**
	 * In a room: the way in, the connection the stay lives in, which says how it goes, and why the
	 * player was taken home, where this is home and they didn't choose to come.
	 */
	| {
			readonly kind: 'room';
			readonly room: RoomRef;
			readonly way: Way;
			readonly connection: RoomConnection;
			readonly back?: Back;
			/**
			 * Home is another room, which this page found: the Activity's, where the player came here
			 * from it. Leaving goes back there, whoever is in this one.
			 */
			readonly homeElsewhere?: true;
	  };

export interface Rooms {
	/** A store's subscribe: calls `run` with the state now and whenever it changes. */
	subscribe(run: (state: RoomsState) => void): () => void;
	readonly state: RoomsState;
	/** Where the player goes home. */
	readonly home: Home;
	/** "Try again", where home couldn't come: goes home again. Never rejects. */
	retry(): Promise<void>;
	/** "Join", where home couldn't come, with the code the player typed, in any case. Never rejects. */
	join(typed: string): Promise<void>;
	/**
	 * Looks for the room with `code`, a code's letters, in a room, leaving the player where they
	 * are: the room it finds, why it found none, or the server's maintenance. Never rejects.
	 */
	find(code: string): Promise<Found>;
	/**
	 * Looks for a public room in the player's language, or in `locale` where it's given, as the way to
	 * a room in another language asks before that language's texts have come, leaving the player
	 * where they are: the room it finds, why it found none, or the server's maintenance. Never
	 * rejects. The player's suspension, as any of these three meets it, takes them out of the room to
	 * the suspended screen.
	 */
	findPublic(locale?: ContentLocale): Promise<Found>;
	/**
	 * Looks for the player's own room, leaving the player where they are: the one going home would
	 * take them to on the web, which the server gives back while it's still theirs, why it found
	 * none, or the server's maintenance. Never rejects.
	 */
	findMine(): Promise<Found>;
	/**
	 * Moves the player from the room they're in to `room`, which a code found, or `findPublic` or
	 * `findMine` where `way` says so: the room they leave is told first, as Leave tells it, so that
	 * it drops them at once and passes on the host, and then they get into `room`. Out of a room, it
	 * does nothing.
	 */
	move(room: RoomRef, way?: Extract<Way, 'code' | 'public' | 'mine'>): void;
	/**
	 * Leaves the room for good: the room is told, and the player goes home, unless home is that room,
	 * as the Activity's, as when they decline its live door: then they're in no room, with "Try
	 * again".
	 */
	leave(): void;
	/**
	 * Before the player is let in, the code of a friend's room, typed: the start then goes to it, as
	 * a link's does, or home where there's none, saying so. Whether it's a code at all, and there's
	 * still a start to change.
	 */
	invite(typed: string): boolean;
	/**
	 * The language of the public room the start would look for, were the player let in now: none
	 * where it would take them anywhere else, as home or to the page's link, or where they're already
	 * on their way.
	 */
	publicStart(): ContentLocale | undefined;
	/**
	 * Hands the start the public room that the sign-in on its way brings in its own answer, with its
	 * socket's ticket: the next start that looks for a public room takes it rather than ask for one,
	 * and asks only where none came. Any other start drops it.
	 */
	startIn(room: Promise<GivenRoom | undefined>): void;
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
	/**
	 * Whether the player, with no room to go to, starts in a public room rather than at home, asked
	 * as the start runs, which spends what it goes by (`spend`), and before it, as the entry's press
	 * asks, which spends nothing. Never where home is the Activity's room, which keeps its call's
	 * room.
	 */
	readonly startPublic: (spend: boolean) => boolean;
	/** The room the player was last in, in this tab or else on this device, as the page started. */
	readonly last?: KeptRoom | undefined;
	/**
	 * Leaves a room the page isn't in, where it was the player's last and the page's link found
	 * another: the room is told, as soon as its socket lets the player in. Returns the function that
	 * calls it off while it's on its way, with nothing told.
	 */
	readonly leaveBehind?: (room: RoomRef) => () => void;
	/**
	 * Opens the stay in a room: its connection, whose first socket `ticket` opens, where the way in
	 * brought one.
	 */
	readonly connect: (room: RoomRef, ticket?: string) => RoomConnection;
	/** A way in met the server's maintenance: its screen shows, and its "Try again" runs `step`. */
	readonly onMaintenance: (step: Step) => void;
}

/**
 * What each way's own codes say, the `too_many_*` among them, which any other call shows as a
 * plain wait. Each way has its own, since the same code can mean another thing on another way. A
 * suspension says no words where the way was: the suspended screen shows instead.
 */
type Refusals<Code extends string> = Readonly<Record<Exclude<Code, typeof BANNED>, RoomFailure>>;

const MINE_REFUSALS: Refusals<CreateRoomErrorCode> = {
	too_many_rooms: 'room.tooManyRooms',
	servers_full: 'room.serversFull',
};

const CODE_REFUSALS: Refusals<RoomByCodeErrorCode> = {
	room_not_found: 'room.notFound',
	too_many_attempts: 'room.tooManyAttempts',
};

/**
 * A public room the player asked for by name, with no room to skip: asked too often lately, they
 * wait; and the servers may have no place for a new one.
 */
const PUBLIC_REFUSALS: Refusals<PublicRoomErrorCode> = {
	bad_room: 'failure.unexpected',
	too_many_rooms: 'failure.wait',
	servers_full: 'room.serversFull',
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

/**
 * What a way in came to: the room, why it failed, the server's maintenance, or the player's
 * suspension, which the suspended screen shows in place of anything else.
 */
export type Found =
	| { readonly room: RoomRef; readonly ticket?: string }
	| { readonly failure: RoomFailure }
	| { readonly maintenance: true }
	| { readonly suspended: Ban };

/** A room the player was in, and who they were. */
export interface KeptRoom {
	readonly room: RoomRef;
	/** The player's id: another player signed in on the device never leaves it. */
	readonly player: string;
}

const MAINTENANCE: Found = { maintenance: true };
const UNREACHABLE: Found = { failure: 'room.activityUnreachable' };

const WAITING: RoomsState = { kind: 'waiting' };

/**
 * What a link that found no room says at home: that its room is gone, rather than to check a code
 * the player never typed.
 */
const linkBack = (failure: RoomFailure): Back =>
	failure === 'room.notFound' || failure === 'room.badCode' ? 'room.gone' : failure;

/** What a code typed before the player was let in says at home, where it found no room: to check it. */
const typedBack = (failure: RoomFailure): Back =>
	failure === 'room.badCode' ? 'room.notFound' : failure;

/**
 * Follows the session and whether the player may play for as long as the page lives, and gets the
 * player into the room the page was opened with, or home, once they may.
 */
export function createRooms({
	session,
	ready,
	activityRoom,
	locale,
	linked,
	startPublic,
	last,
	leaveBehind,
	connect,
	onMaintenance,
}: RoomsOptions): Rooms {
	const home: Home = activityRoom.available ? 'activity' : 'mine';
	// The Activity's room, once this page found it as home.
	let activityRoomId: string | undefined;
	// The room the player was last in, being left behind, while that may still be on its way.
	let leaving: { readonly roomId: string; readonly callOff: () => void } | undefined;
	let state: RoomsState = linked === undefined ? WAITING : { kind: 'waiting', code: linked };
	// Each way in gets the next number, and so does each end of a stay: what an older one settles
	// with is dropped.
	let generation = 0;
	// The public room the sign-in on its way brings, until the next start takes it or drops it.
	let handed: Promise<GivenRoom | undefined> | undefined;
	const runs = new Set<(state: RoomsState) => void>();

	const set = (next: RoomsState): void => {
		if (next === state) return;
		state = next;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(state);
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

	/** Where a way in that the player didn't choose failed: no room, saying why. */
	const fail = (failure: RoomNote): void => set({ kind: 'failed', failure });

	/**
	 * Follows the stay in the room `roomId`, which ends here once its connection says the player left
	 * it elsewhere, the host took them out, or the room is gone or full, taking the player home, never
	 * back into that room. One that meets the server's maintenance shows its screen. A public room
	 * that moved the player takes them on to the fuller one. Where they were moved into this one and
	 * it sends them home before they ever got in, as gone, it finds them another public room instead.
	 * One whose ticket met the player's suspension shows the suspended screen.
	 */
	const follow = (connection: RoomConnection, roomId: string, movedIn = false): void => {
		let following = true;
		let gotIn = false;
		const stop = connection.subscribe((now) => {
			if (now.phase === 'in') gotIn = true;
			if (!following || now.phase !== 'out' || !staying(connection)) return;
			const outcome = stayEnd(now.exit);
			if (outcome?.kind === 'maintenance') {
				// A stay that ended meanwhile, as with the session, stays over: nothing would follow it.
				onMaintenance(() => (staying(connection) ? reopen(connection) : undefined));
			} else if (outcome?.kind === 'suspended') {
				suspend(outcome.ban);
			} else if (outcome?.kind === 'moved') {
				stopFollowing();
				enter(outcome.room, 'public', undefined, true);
			} else if (outcome?.kind === 'home' && movedIn && !gotIn) {
				stopFollowing();
				void findPublic(roomId);
			} else if (outcome?.kind === 'home') {
				stopFollowing();
				void goHome(outcome.ended, roomId);
			}
		});
		unfollow = () => {
			following = false;
			stop();
		};
	};

	/**
	 * Sends a way in, and tells what it came to, its own codes as `refusals` say them, where it has
	 * words for them.
	 */
	const send = async <Code extends string>(
		request: ApiRequest<RoomRef, Code>,
		refusals?: Refusals<Code>,
	): Promise<Found> => {
		try {
			return { room: await session.send(request) };
		} catch (error) {
			const ban = suspensionOf(error);
			if (ban) return { suspended: ban };
			if (
				refusals !== undefined &&
				error instanceof ApiError &&
				isErrorCode(request.errors, error.code)
			) {
				// The suspension went above, as no words where the way was.
				return { failure: refusals[error.code as Exclude<Code, typeof BANNED>] };
			}
			const failure = describeFailure(error);
			if (failure.kind === 'maintenance') return MAINTENANCE;
			return { failure: failure.kind === 'note' ? failure.text : 'failure.unexpected' };
		}
	};

	interface Attempt {
		readonly way: Way;
		readonly find: () => Promise<Found>;
		/** Runs the same way in again, from the maintenance screen's "Try again". */
		readonly again: () => Promise<void>;
		/** What its failure comes to. */
		readonly failed: (failure: RoomFailure) => void;
		/** The code it looks for, if any. */
		readonly code?: string | undefined;
		/** Why the player goes home, where they didn't choose to. */
		readonly back?: Back | undefined;
		/**
		 * The room the player was just in, which this way doesn't take them back into: where it finds
		 * that room, they're told why they're out of it, with "Try again".
		 */
		readonly from?: string | undefined;
		/** Called with the room it finds as the player goes in, before they do. */
		readonly entering?: ((room: RoomRef) => void) | undefined;
	}

	/**
	 * Gets the player into `room`, the way they came, saying why where they didn't choose to come:
	 * the stay opens, its first socket with `ticket` where the way in brought one, and is followed
	 * until it ends. `movedIn`: a public room's move took them there.
	 */
	const enter = (room: RoomRef, way: Way, back?: Back, movedIn = false, ticket?: string): void => {
		// A room left behind that the player comes back into is no longer left: its socket and this
		// stay's would take the player's place in it from each other.
		if (leaving?.roomId === room.roomId) {
			leaving.callOff();
			leaving = undefined;
		}
		if (way === 'activity') activityRoomId = room.roomId;
		const elsewhere =
			way !== 'activity' && activityRoomId !== undefined && activityRoomId !== room.roomId;
		const connection = connect(room, ticket);
		set({
			kind: 'room',
			room,
			way,
			connection,
			...(back === undefined ? {} : { back }),
			...(elsewhere ? { homeElsewhere: true } : {}),
		});
		follow(connection, room.roomId, movedIn);
	};

	/**
	 * Runs a way in, and gets the player into the room it finds. Its failure goes as it says. Where it
	 * meets the server's maintenance, it's still on its way under its screen, whose "Try again" runs
	 * it again, unless the player went another way meanwhile, as when their session ended.
	 */
	const attempt = async ({
		way,
		find,
		again,
		failed,
		code,
		back,
		from,
		entering,
	}: Attempt): Promise<void> => {
		const mine = ++generation;
		set({
			kind: 'finding',
			way,
			...(code === undefined ? {} : { code }),
			...(back === undefined ? {} : { back }),
		});
		const found = await find();
		if (mine !== generation) return;
		if ('room' in found && found.room.roomId === from) {
			// Home is the room the player just left, as the Activity's: back in, they'd meet what they
			// left again, as its live door or the host's block, over and over.
			fail(back ?? 'room.left');
		} else if ('room' in found) {
			entering?.(found.room);
			enter(found.room, way, back, false, found.ticket);
		} else if ('failure' in found) {
			failed(found.failure);
		} else if ('suspended' in found) {
			suspend(found.suspended);
		} else {
			onMaintenance(() => (mine === generation ? again() : undefined));
		}
	};

	const findMine = (back?: Back, from?: string): Promise<void> =>
		attempt({
			way: 'mine',
			find: () => send(myRoom(locale()), MINE_REFUSALS),
			again: () => findMine(back, from),
			failed: fail,
			back,
			from,
		});

	/**
	 * A public room, in the player's language, never `skip`, the one a move couldn't take them into:
	 * the one `given` brings, with its socket's ticket, where it brings one, or else the one the
	 * server gives now. Whatever keeps it from coming, but the server's maintenance, takes the player
	 * to their own room without a word: they never asked for a public room by name, and their own is
	 * where they'd play alone anyway.
	 */
	const findPublic = (skip?: string, given?: Promise<GivenRoom | undefined>): Promise<void> =>
		attempt({
			way: 'public',
			find: async () => {
				const room = await given;
				if (room === undefined) return send(publicRoom(locale(), skip));
				return { room: { roomId: room.roomId, code: room.code }, ticket: room.ticket };
			},
			again: () => findPublic(skip),
			failed: () => void findMine(),
		});

	const findActivity = (back?: Back, from?: string): Promise<void> =>
		attempt({
			way: 'activity',
			find: async () => {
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
			again: () => findActivity(back, from),
			failed: fail,
			back,
			from,
		});

	/**
	 * Home, saying why where the player didn't choose to go, and never back into `from`, the room they
	 * just left.
	 */
	const goHome = (back?: Back, from?: string): Promise<void> =>
		home === 'activity' ? findActivity(back, from) : findMine(back, from);

	/**
	 * Whether the player, with no room to go to, starts in a public room rather than at home: as the
	 * start runs, spending what it goes by, or before it, as the entry's press asks, spending nothing.
	 */
	const startsPublic = (spend: boolean): boolean => home === 'mine' && startPublic(spend);

	/**
	 * Where the player starts with no room to go to: a public room where the page starts one, the one
	 * handed to it where it was, else home.
	 */
	const start = (): Promise<void> => {
		const given = handed;
		handed = undefined;
		return startsPublic(true) ? findPublic(undefined, given) : goHome();
	};

	/**
	 * The room with `code`: a link's, whose failure takes the player home, saying why, or one they
	 * typed where home couldn't come, whose failure says so there. `entering` hears the room found.
	 */
	const findByCode = (
		code: string,
		failed: (failure: RoomFailure) => void,
		entering?: (room: RoomRef) => void,
	): Promise<void> =>
		attempt({
			way: 'code',
			find: () => send(findRoomByCode(code), CODE_REFUSALS),
			again: () => findByCode(code, failed, entering),
			failed,
			code,
			entering,
		});

	/** Ends the stay, telling the room, and drops the way in on its way, if any. */
	const drop = (): void => {
		stopFollowing();
		if (state.kind === 'room') state.connection.leave();
		generation += 1;
	};

	/**
	 * Where a way in, or the stay's ticket, met the player's suspension: the stay ends, telling the
	 * room, as does any way in on its way, and the suspended screen shows instead. Not once the
	 * session that asked has ended, as for an answer that comes after.
	 */
	const suspend = (ban: Ban): void => {
		if (state.kind === 'waiting') return;
		drop();
		set({ kind: 'suspended', ban });
	};

	/**
	 * A way in the player asks for in a room, whose suspension, if it meets one, shows instead: only
	 * while the player who asked is still the one signed in, never on the screen of whoever signed in
	 * after them.
	 */
	const lookFrom = async <Code extends string>(
		request: ApiRequest<RoomRef, Code>,
		refusals: Refusals<Code>,
	): Promise<Found> => {
		const asker = session.state?.user.id;
		const found = await send(request, refusals);
		if ('suspended' in found && asker !== undefined && asker === session.state?.user.id) {
			suspend(found.suspended);
		}
		return found;
	};

	/**
	 * Leaves the room the player was last in, as a link takes them into `to`, where that's another
	 * room and the player is the one who was there: rather than keep them away there, with nothing
	 * said. The room left is told once its socket lets the player in, which `to` doesn't wait for.
	 */
	const leaveLast = (to: RoomRef): void => {
		if (last === undefined || leaveBehind === undefined) return;
		if (last.room.roomId === to.roomId || last.player !== session.state?.user.id) return;
		leaving = { roomId: last.room.roomId, callOff: leaveBehind(last.room) };
	};

	// Once the player may play, what the page was opened for, the room it names, else the start. Once
	// only: after that, as after a sign-out and a sign-in on the same page, the start. A link leaves
	// the room the player was last in only once its own room is found: one that finds none takes them
	// home, which may be that very room, and a reload, whose link is the room it was in, leaves
	// nothing.
	const toCode = (code: string, back: (failure: RoomFailure) => Back) => (): Promise<void> =>
		findByCode(code, (failure) => void goHome(back(failure)), leaveLast);
	let plan = linked === undefined ? undefined : toCode(linked, linkBack);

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
		home,
		async retry() {
			if (state.kind === 'failed') await goHome();
		},
		async join(typed) {
			if (state.kind !== 'failed') return;
			const code = roomCode(typed);
			// Not a code at all: it would only spend one of the player's tries.
			if (code === undefined) fail('room.badCode');
			else await findByCode(code, fail);
		},
		find: (code) => lookFrom(findRoomByCode(code), CODE_REFUSALS),
		findPublic: (wanted = locale()) => lookFrom(publicRoom(wanted), PUBLIC_REFUSALS),
		findMine: () => lookFrom(myRoom(locale()), MINE_REFUSALS),
		move(room, way = 'code') {
			if (state.kind !== 'room') return;
			drop();
			enter(room, way);
		},
		leave() {
			if (state.kind !== 'room') return;
			const { roomId } = state.room;
			drop();
			void goHome(undefined, roomId);
		},
		invite(typed) {
			const code = roomCode(typed);
			if (code === undefined || state.kind !== 'waiting') return false;
			plan = toCode(code, typedBack);
			set({ kind: 'waiting', code });
			return true;
		},
		publicStart: () =>
			state.kind === 'waiting' && plan === undefined && startsPublic(false) ? locale() : undefined,
		startIn(room) {
			handed = room;
		},
	};

	// The stay, or the way in on its way, belongs to the player who signed in: it ends with their
	// session.
	session.subscribe((player) => {
		if (player !== null) return;
		// A room handed for a sign-in that left no session is no one's.
		handed = undefined;
		if (state.kind === 'waiting') return;
		drop();
		set(WAITING);
	});

	ready.subscribe((now) => {
		if (!now) {
			if (state.kind === 'failed' || state.kind === 'suspended') set(WAITING);
			return;
		}
		if (state.kind !== 'waiting') return;
		const next = plan ?? start;
		plan = undefined;
		void next();
	});

	return rooms;
}

/**
 * The code of the room the page's address carries: the one the player is in, or is getting into,
 * or waits to, by its code. None where home couldn't come, or while it's on its way.
 */
export function addressedRoom(state: RoomsState): string | undefined {
	switch (state.kind) {
		case 'room':
			return state.room.code;
		case 'finding':
		case 'waiting':
			return state.code;
		case 'failed':
		case 'suspended':
			return undefined;
	}
}

/**
 * Whether someone besides the player is in the room, as `room` has it: a person here now, or anyone
 * in its audience, as the server counts who's in the player's own room for giving it back, bots and
 * those away aside.
 */
export function othersHere(room: RoomSnapshot): boolean {
	const watching = room.view.audience.count - (room.audience === undefined ? 0 : 1);
	if (watching > 0) return true;
	return membersOf(room).some((member) => !member.you && !member.bot && !member.away);
}

/**
 * Whether Leave takes the player anywhere new from the room `stay` is in, as `room` has it, once
 * the room has said: where home is another room this page found, as the Activity's the player came
 * from; in a public room, which is never the player's own, so that Leave is how they go private;
 * and otherwise only where someone else is in it (`othersHere`). Alone in a room of their own, home
 * is the room the player is in, or one as empty; and the Activity's room is the one home finds
 * again. It reads the room, not the way in, so that it holds after a reload, which comes back by
 * the room's code.
 */
export function leaveGoesSomewhere(
	stay: { readonly way: Way; readonly homeElsewhere?: true },
	room: RoomSnapshot | undefined,
): boolean {
	if (stay.way === 'activity' || room === undefined) return false;
	return stay.homeElsewhere === true || room.view.public === true || othersHere(room);
}
