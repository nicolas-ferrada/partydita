import {
	createApiClient,
	createSession,
	type ActionOutcome,
	type Fetch,
	type RoomConnection,
	type Session,
} from '@partydita/core';
import { CONSENT_VERSION, type Action, type PublicUser, type RoomRef } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { saveProfile } from './account';
import { followProfile } from './roomProfile';
import type { RoomsState } from './rooms';

const NOW = Date.UTC(2026, 10, 8, 12);
const LUNA = 'p-5b0f3c2e';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };
const PROFILE = '/api/account/profile';

function base64url(text: string): string {
	const binary = String.fromCharCode(...new TextEncoder().encode(text));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

let issued = 0;

/** A new session token for the player, unlike any other. */
function sessionToken(user: PublicUser): string {
	issued += 1;
	const claims = {
		aud: 'session',
		sub: user.id,
		name: user.name,
		kind: user.kind,
		...(user.avatar === null ? {} : { av: user.avatar }),
		...(user.character === null ? {} : { ch: user.character }),
		consent: CONSENT_VERSION,
		exp: NOW / 1000 + 24 * 60 * 60,
	};
	return `${base64url('{"alg":"HS256"}')}.${base64url(JSON.stringify(claims))}.c2ln${issued}`;
}

const LUNA_USER: PublicUser = {
	id: LUNA,
	name: 'Luna',
	kind: 'guest',
	avatar: null,
	character: null,
	level: 1,
};

/**
 * A server that saves each profile change, and answers the session it makes, which carries a
 * preset picked by its key, and the character, also as the portrait once it's picked as one.
 */
function profileServer(): Fetch {
	let user = LUNA_USER;
	return async (path, request) => {
		if (path !== PROFILE) return { status: 404, text: async () => '{"error":"not_found"}' };
		const change = JSON.parse(request.body ?? '{}') as {
			nickname?: string;
			avatar?: string;
			character?: string | null;
		};
		const character = change.character === undefined ? user.character : change.character;
		const portrait =
			change.avatar === 'character' ||
			(change.avatar === undefined && user.avatar?.startsWith('c:'));
		user = {
			...user,
			...(change.nickname === undefined ? {} : { name: change.nickname }),
			...(change.avatar === undefined ? {} : { avatar: `p:${change.avatar}` }),
			character,
			...(portrait && character !== null ? { avatar: `c:${character}` } : {}),
		};
		return { status: 200, text: async () => JSON.stringify({ session: sessionToken(user), user }) };
	};
}

const DONE: ActionOutcome = { ok: true, answer: { t: 'ack', cid: 'cid-1' } };

/** A stay's connection that records each action, and answers it as the test queued, or done. */
function fakeConnection() {
	const sent: { readonly type: string; readonly payload: unknown }[] = [];
	const answers: ActionOutcome[] = [];
	const connection: RoomConnection = {
		subscribe: (run) => {
			run(connection.state);
			return () => {};
		},
		state: { phase: 'connecting' },
		walks: new Map(),
		onMessage: () => () => {},
		send: () => false,
		act: async (action: Action<string>) => {
			sent.push({ type: action.type, payload: action.payload });
			return answers.shift() ?? DONE;
		},
		clock: { now: () => null },
		walk: () => false,
		moment: () => false,
		toys: null,
		checkNow: () => {},
		join: () => {},
		retry: () => {},
		leave: () => {},
	};
	return { connection, sent, answers };
}

/** The rooms as a store the test moves the player in and out of. */
function roomsStore(initial: RoomsState) {
	let state = initial;
	const runs = new Set<(state: RoomsState) => void>();
	return {
		subscribe(run: (state: RoomsState) => void) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
		get state() {
			return state;
		},
		set(next: RoomsState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

const inRoom = (connection: RoomConnection): RoomsState => ({
	kind: 'room',
	room: ROOM,
	way: 'code',
	connection,
});

/** Lets the actions on their way settle. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Luna, signed in, in a room or not, with the room's panel following her profile. */
function setUp(rooms = roomsStore({ kind: 'finding', way: 'mine' })) {
	let kept: string | undefined = sessionToken(LUNA_USER);
	const session: Session = createSession({
		api: createApiClient(profileServer()),
		identity: {
			available: true,
			savedSession: () => kept,
			saveSession: (token) => {
				kept = token;
				return true;
			},
			forgetSession: () => {
				kept = undefined;
			},
		},
		now: () => NOW,
	});
	const profile = followProfile({ session, rooms });
	return { session, rooms, profile };
}

describe('the player’s own profile, saved in a room', () => {
	it('tells the room a new nickname, once the profile is saved', async () => {
		const { connection, sent } = fakeConnection();
		const { session } = setUp(roomsStore(inRoom(connection)));
		expect(await saveProfile(session, { nickname: 'Lunita' })).toMatchObject({ kind: 'saved' });
		expect(sent).toEqual([{ type: 'room.rename', payload: { name: 'Lunita' } }]);
	});

	it('tells the room a new avatar, with the key its new session carries', async () => {
		const { connection, sent } = fakeConnection();
		const { session } = setUp(roomsStore(inRoom(connection)));
		await saveProfile(session, { avatar: 'rocket' });
		expect(sent).toEqual([{ type: 'room.set_avatar', payload: { avatar: 'p:rocket' } }]);
	});

	it('tells the room a new character, with the key its new session carries', async () => {
		const { connection, sent } = fakeConnection();
		const { session } = setUp(roomsStore(inRoom(connection)));
		await saveProfile(session, { character: 'teal.none.dark' });
		expect(sent).toEqual([
			{ type: 'room.set_character', payload: { character: 'teal.none.dark' } },
		]);
		await saveProfile(session, { character: null });
		expect(sent.at(-1)).toEqual({ type: 'room.set_character', payload: { character: null } });
	});

	it('tells the room the avatar too while the portrait is the character', async () => {
		const { connection, sent } = fakeConnection();
		const { session } = setUp(roomsStore(inRoom(connection)));
		await saveProfile(session, { character: 'mint.cap.dark', avatar: 'character' });
		await saveProfile(session, { character: 'lime.crown.white' });
		expect(sent).toEqual([
			{ type: 'room.set_avatar', payload: { avatar: 'c:mint.cap.dark' } },
			{ type: 'room.set_character', payload: { character: 'mint.cap.dark' } },
			{ type: 'room.set_avatar', payload: { avatar: 'c:lime.crown.white' } },
			{ type: 'room.set_character', payload: { character: 'lime.crown.white' } },
		]);
	});

	it('tells the room nothing that didn’t change', async () => {
		const { connection, sent } = fakeConnection();
		const { session } = setUp(roomsStore(inRoom(connection)));
		await saveProfile(session, { nickname: 'Luna' });
		expect(sent).toEqual([]);
	});

	it('tells no room outside one', async () => {
		const { connection, sent } = fakeConnection();
		const rooms = roomsStore({ kind: 'finding', way: 'mine' });
		const { session } = setUp(rooms);
		await saveProfile(session, { nickname: 'Lunita' });
		rooms.set(inRoom(connection));
		expect(sent).toEqual([]);
	});

	it('tells no room that put the player in its audience: they have no name in it', async () => {
		const { connection, sent } = fakeConnection();
		const room = {
			you: LUNA,
			seq: 1,
			view: {
				id: 'room-1',
				code: ROOM.code,
				seq: 1,
				step: 0,
				hostId: 'p-c71d2a90',
				players: [],
				contentLocale: 'en' as const,
				selectedGame: null,
				game: null,
				lastResult: null,
				session: { played: 0, since: null, awardsFrom: 5 },
				audience: {
					top: [],
					last: null,
					invite: null,
					first: false,
					count: 1,
					hands: [],
					seats: 0,
					hostPicks: false,
				},
			},
			private: null,
			online: [],
			audience: { points: 0 },
		};
		const { session, profile } = setUp(
			roomsStore(inRoom({ ...connection, state: { phase: 'in', room } })),
		);
		await saveProfile(session, { nickname: 'Lunita', avatar: 'bee' });
		await settle();
		expect(sent).toEqual([]);
		expect(profile.note).toBeUndefined();
	});

	it('says so when the room doesn’t take it, and "Try again" tells it once more', async () => {
		const { connection, sent, answers } = fakeConnection();
		const { session, profile } = setUp(roomsStore(inRoom(connection)));
		answers.push({ ok: false, why: 'refused', code: 'rate_limited' });
		await saveProfile(session, { nickname: 'Lunita' });
		await settle();
		const note = profile.note;
		expect(note?.text).toBe('room.profileNotShown');

		if (note === undefined || !('retry' in note)) throw new Error('No "Try again"');
		note.retry();
		await settle();
		expect(sent).toEqual([
			{ type: 'room.rename', payload: { name: 'Lunita' } },
			{ type: 'room.rename', payload: { name: 'Lunita' } },
		]);
		expect(profile.note).toBeUndefined();
	});

	it('sends one with no answer again with the same id', async () => {
		const { connection, answers } = fakeConnection();
		const { session, profile } = setUp(roomsStore(inRoom(connection)));
		let retries = 0;
		answers.push({
			ok: false,
			why: 'timed_out',
			retry: () => {
				retries += 1;
				return Promise.resolve(DONE);
			},
		});
		await saveProfile(session, { avatar: 'bee' });
		await settle();
		const note = profile.note;
		if (note === undefined || !('retry' in note)) throw new Error('No "Try again"');
		note.retry();
		await settle();
		expect(retries).toBe(1);
		expect(profile.note).toBeUndefined();
	});

	it('says the room can’t show a nickname its stricter rules refuse, with no "Try again"', async () => {
		const { connection, answers } = fakeConnection();
		const { session, profile } = setUp(roomsStore(inRoom(connection)));
		answers.push({ ok: false, why: 'refused', code: 'blocked_word' });
		await saveProfile(session, { nickname: 'Lunita' });
		await settle();
		expect(profile.note).toEqual({ text: 'room.nameBlocked' });
	});

	it('says nothing more once the player is out of the room', async () => {
		const { connection, answers } = fakeConnection();
		const rooms = roomsStore(inRoom(connection));
		const { session, profile } = setUp(rooms);
		answers.push({ ok: false, why: 'refused', code: 'rate_limited' });
		await saveProfile(session, { nickname: 'Lunita' });
		await settle();
		expect(profile.note).toBeDefined();
		rooms.set({ kind: 'finding', way: 'mine' });
		expect(profile.note).toBeUndefined();
	});
});
