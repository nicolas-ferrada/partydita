// The player's own nickname, avatar and 3D character in the room they're in: once a profile change
// is saved, and the session it answers is kept, the room is told the new name, the new avatar's key
// and the new character's key, each only when it changed. A new character changes the avatar's key
// too while the portrait is the character, and then both go. A room that doesn't take one says so in
// the room's panel, with "Try again" where that can work, until the next change, or the next stay. A
// player the room put in its audience has no name in it to change.
import type { ActionOutcome, MessageKey, RoomConnection, Session } from '@partydita/core';
import {
	renameInRoom,
	setRoomAvatar,
	setRoomCharacter,
	type Action,
	type PublicUser,
} from '@partydita/protocol';
import { isMember } from './roomMembers';
import type { Rooms } from './rooms';

/** What the panel says when the room didn't take the player's change. */
export type ProfileNote =
	/** A nickname the room's stricter rules refuse, as while someone streams: trying again won't do. */
	| { readonly text: Extract<MessageKey, 'room.nameBlocked'> }
	/** Anything else: "Try again" tells the room once more. */
	| { readonly text: Extract<MessageKey, 'room.profileNotShown'>; readonly retry: () => void };

export interface RoomProfile {
	/** A store's subscribe: calls `run` with the note now, if any, and on every change. */
	subscribe(run: (note: ProfileNote | undefined) => void): () => void;
	readonly note: ProfileNote | undefined;
}

export interface RoomProfileOptions {
	/** The signed-in player, whose session a saved profile change replaces. */
	readonly session: Pick<Session, 'subscribe' | 'state'>;
	/** The stay the player is in, if any. */
	readonly rooms: Pick<Rooms, 'subscribe' | 'state'>;
}

/** A part of the profile that changed. */
type Part = 'name' | 'avatar' | 'character';

/** Tells the room one part, and settles with how it went, or null when there's no one to tell. */
type Telling = () => Promise<ActionOutcome | null>;

const BLOCKED = 'blocked_word';

/** The action that tells the room each part, as the player's session carries it. */
const ACTIONS: Readonly<Record<Part, (user: PublicUser) => Action<string>>> = {
	name: (user) => renameInRoom(user.name),
	avatar: (user) => setRoomAvatar(user.avatar),
	character: (user) => setRoomCharacter(user.character),
};

const tell = (connection: Pick<RoomConnection, 'act'>, user: PublicUser, part: Part) =>
	connection.act(ACTIONS[part](user));

/** For as long as the page lives. */
export function followProfile({ session, rooms }: RoomProfileOptions): RoomProfile {
	let note: ProfileNote | undefined;
	const runs = new Set<(note: ProfileNote | undefined) => void>();
	let last = session.state?.user;
	// Each change gets the next number, and so does each stay: what an older one settles with is
	// dropped.
	let generation = 0;

	const set = (next: ProfileNote | undefined): void => {
		if (next === note) return;
		note = next;
		for (const run of [...runs]) run(note);
	};

	const stay = (): RoomConnection | undefined =>
		rooms.state.kind === 'room' ? rooms.state.connection : undefined;

	/** The stay, unless the room put the player in its audience. */
	const asMember = (): RoomConnection | undefined => {
		const connection = stay();
		const now = connection?.state;
		return now !== undefined && 'room' in now && !isMember(now.room) ? undefined : connection;
	};

	/** Tells the room the part as the profile has it now, in the stay there is now. */
	const fresh =
		(part: Part): Telling =>
		async () => {
			const connection = asMember();
			const user = session.state?.user;
			return connection === undefined || user === undefined ? null : tell(connection, user, part);
		};

	/** Tells the room each part, and says so when it didn't take one. */
	const send = async (tellings: readonly (readonly [Part, Telling])[]): Promise<void> => {
		const mine = ++generation;
		set(undefined);
		const outcomes = await Promise.all(tellings.map(([, go]) => go()));
		if (mine !== generation) return;
		let blocked = false;
		// One that got no answer goes again with the same id, which the room never does twice, and one
		// it refused goes anew, with the profile as it is then.
		const again: (readonly [Part, Telling])[] = [];
		outcomes.forEach((outcome, index) => {
			const part = tellings[index]?.[0];
			if (outcome === null || outcome.ok || part === undefined) return;
			if (outcome.why !== 'refused') again.push([part, outcome.retry]);
			else if (outcome.code === BLOCKED) blocked = true;
			else again.push([part, fresh(part)]);
		});
		if (blocked) set({ text: 'room.nameBlocked' });
		else if (again.length > 0) set({ text: 'room.profileNotShown', retry: () => void send(again) });
	};

	session.subscribe((state) => {
		const user = state?.user;
		const before = last;
		last = user;
		// Another player, or none: a stay ends with the session that got the player in.
		if (user === undefined || before === undefined || user.id !== before.id) return;
		const connection = asMember();
		if (connection === undefined) return;
		const parts: Part[] = [];
		if (user.name !== before.name) parts.push('name');
		if (user.avatar !== before.avatar) parts.push('avatar');
		if (user.character !== before.character) parts.push('character');
		if (parts.length === 0) return;
		void send(parts.map((part) => [part, () => tell(connection, user, part)] as const));
	});

	// A new stay, or none, starts with nothing to say.
	let current = stay();
	rooms.subscribe(() => {
		const now = stay();
		if (now === current) return;
		current = now;
		generation += 1;
		set(undefined);
	});

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: ProfileNote | undefined): void => run(value);
			runs.add(entry);
			entry(note);
			return () => {
				runs.delete(entry);
			};
		},
		get note() {
			return note;
		},
	};
}
