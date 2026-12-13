import type { Locale, RoomConnection, RoomConnectionState, RoomSnapshot } from '@partydita/core';
import type { ContentLocale, GameState, RoomRef, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { Step } from './maintenance';
import {
	createPublicLanguage,
	inPublicLobby,
	languageCard,
	wishFor,
	type LanguageState,
	type Wish,
} from './publicLanguage';
import type { Found, Rooms, RoomsState } from './rooms';

const LUNA = 'p-5b0f3c2e';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };
const SPANISH: RoomRef = { roomId: 'd9e8'.repeat(16), code: 'ESPA' };
const GAME: GameState = { id: 'quiz', phase: 'question', deadline: null, view: {} };

/** Luna's room, public and in English unless said otherwise, in its lobby unless a game runs. */
function room({
	isPublic = true,
	locale = 'en',
	game = null,
}: { isPublic?: boolean; locale?: ContentLocale; game?: GameState | null } = {}): RoomSnapshot {
	const view: RoomView = {
		id: ROOM.roomId,
		code: ROOM.code,
		seq: 1,
		step: 0,
		hostId: isPublic ? null : LUNA,
		players: [
			{
				id: LUNA,
				name: 'Luna',
				role: 'player',
				platform: 'web',
				avatar: null,
				character: null,
				level: 1,
			},
		],
		contentLocale: locale,
		...(isPublic ? { public: true } : {}),
		selectedGame: null,
		game,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: {
			top: [],
			last: null,
			invite: null,
			first: false,
			count: 0,
			hands: [],
			seats: 0,
			hostPicks: false,
		},
	};
	return { you: LUNA, seq: 1, view, private: null, online: [LUNA] };
}

const LOBBY: RoomConnectionState = { phase: 'in', room: room() };
const PLAYING: RoomConnectionState = { phase: 'in', room: room({ game: GAME }) };
const ASKS: Wish = { locale: 'es', finding: false, quiet: false };

/** A stay whose connection tells what the test sets, as a real one does on every change. */
function fakeStay(state: RoomConnectionState = LOBBY) {
	let now = state;
	const runs = new Set<(state: RoomConnectionState) => void>();
	const connection = {
		subscribe(run: (state: RoomConnectionState) => void) {
			runs.add(run);
			run(now);
			return () => runs.delete(run);
		},
	} as unknown as RoomConnection;
	return {
		connection,
		set(next: RoomConnectionState) {
			now = next;
			for (const run of [...runs]) run(now);
		},
	};
}

/** Answers a look when the test says so. */
function later() {
	let settle: (found: Found) => void = () => {};
	const promise = new Promise<Found>((resolve) => (settle = resolve));
	return { promise, settle };
}

function setUp({
	found = (): Promise<Found> => Promise.resolve({ room: SPANISH }),
	streaming = false,
}: { found?: () => Promise<Found>; streaming?: boolean } = {}) {
	let roomsState: RoomsState = { kind: 'finding', way: 'mine' };
	const roomsRuns = new Set<(state: RoomsState) => void>();
	const looks: (ContentLocale | undefined)[] = [];
	const moves: [RoomRef, string | undefined][] = [];
	const tell = (next: RoomsState) => {
		roomsState = next;
		for (const run of [...roomsRuns]) run(roomsState);
	};
	const rooms: Pick<Rooms, 'subscribe' | 'findPublic' | 'move'> = {
		subscribe(run) {
			roomsRuns.add(run);
			run(roomsState);
			return () => roomsRuns.delete(run);
		},
		findPublic: (locale) => {
			looks.push(locale);
			return found();
		},
		// As the real one, the stay in the room moved to opens at once.
		move: (to, way) => {
			moves.push([to, way]);
			const { connection } = fakeStay({ phase: 'connecting' });
			tell({ kind: 'room', room: to, way: way ?? 'code', connection });
		},
	};
	let on = streaming;
	const streamerRuns = new Set<(on: boolean) => void>();
	const streamer = {
		subscribe(run: (on: boolean) => void) {
			streamerRuns.add(run);
			run(on);
			return () => void streamerRuns.delete(run);
		},
		get on() {
			return on;
		},
	};
	const picked: Locale[] = [];
	const steps: Step[] = [];
	const language = createPublicLanguage({
		rooms,
		streamer,
		setLocale: (locale) => void picked.push(locale),
		onMaintenance: (step) => void steps.push(step),
	});
	const seen: LanguageState[] = [];
	language.subscribe((now) => seen.push(now));
	const stay = fakeStay();
	const enter = (connection: RoomConnection = stay.connection) =>
		tell({ kind: 'room', room: ROOM, way: 'public', connection });
	language.shown('en');
	enter();
	return {
		language,
		stay,
		enter,
		looks,
		moves,
		picked,
		steps,
		seen,
		stream(now: boolean) {
			on = now;
			for (const run of [...streamerRuns]) run(on);
		},
	};
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('languageCard', () => {
	it('asks in a public room’s lobby in another language, once the language on screen is it', () => {
		expect(languageCard(ASKS, room(), 'es', false)).toEqual({ kind: 'asking', locale: 'es' });
		// Its texts on their way: it waits for them, so that it names the language on screen.
		expect(languageCard(ASKS, room(), 'en', false)).toEqual({ kind: 'hidden' });
	});

	it('shows nothing mid-game, in streamer mode, in a room in that language, or out of a public room', () => {
		for (const [where, streaming] of [
			[room({ game: GAME }), false],
			[room(), true],
			[room({ locale: 'es' }), false],
			[room({ isPublic: false }), false],
			[undefined, false],
		] as const) {
			expect(languageCard(ASKS, where, 'es', streaming)).toEqual({ kind: 'hidden' });
		}
		expect(languageCard(undefined, room(), 'es', false)).toEqual({ kind: 'hidden' });
	});

	it('is busy while a look is on its way, says why none came, and shows nothing of a quiet look', () => {
		const finding = { ...ASKS, finding: true };
		expect(languageCard(finding, room(), 'es', false)).toEqual({ kind: 'finding', locale: 'es' });
		expect(languageCard({ ...finding, quiet: true }, room(), 'es', false)).toEqual({
			kind: 'hidden',
		});
		const failed = { ...ASKS, failure: 'failure.wait' } as const;
		expect(languageCard(failed, room(), 'es', false)).toEqual({
			kind: 'failed',
			locale: 'es',
			failure: 'failure.wait',
		});
	});
});

describe('wishFor', () => {
	it('wishes for a room in the language on screen only from a public room in another', () => {
		expect(wishFor(room(), 'es')).toEqual(ASKS);
		expect(wishFor(room({ game: GAME }), 'es')).toEqual(ASKS);
		expect(wishFor(room(), 'en')).toBeUndefined();
		expect(wishFor(room({ isPublic: false }), 'es')).toBeUndefined();
		expect(wishFor(undefined, 'es')).toBeUndefined();
	});
});

describe('inPublicLobby', () => {
	it('is a public room with no game running', () => {
		expect(inPublicLobby(room())).toBe(true);
		expect(inPublicLobby(room({ game: GAME }))).toBe(false);
		expect(inPublicLobby(room({ isPublic: false }))).toBe(false);
		expect(inPublicLobby(undefined)).toBe(false);
	});
});

describe('a change of the language on screen in a public room', () => {
	it('asks once the room is in its lobby, never mid-game', () => {
		const { language, stay } = setUp();
		stay.set(PLAYING);
		language.shown('es');
		expect(language.state).toEqual({ kind: 'hidden' });
		stay.set(LOBBY);
		expect(language.state).toEqual({ kind: 'asking', locale: 'es' });
	});

	it('goes on "Go": a room in that language, looked for while the player stays', async () => {
		const { language, looks, moves, picked } = setUp();
		language.shown('es');
		await language.go();
		expect(looks).toEqual(['es']);
		expect(moves).toEqual([[SPANISH, 'public']]);
		// The language on screen is already the one asked for.
		expect(picked).toEqual([]);
		expect(language.state).toEqual({ kind: 'hidden' });
	});

	it('is busy while it looks, and moves nobody where a game started meanwhile, asking again after it', async () => {
		const look = later();
		const { language, stay, moves } = setUp({ found: () => look.promise });
		language.shown('es');
		const going = language.go();
		expect(language.state).toEqual({ kind: 'finding', locale: 'es' });
		stay.set(PLAYING);
		look.settle({ room: SPANISH });
		await going;
		expect(moves).toEqual([]);
		expect(language.state).toEqual({ kind: 'hidden' });
		stay.set(LOBBY);
		expect(language.state).toEqual({ kind: 'asking', locale: 'es' });
	});

	it('says why no room came, and "Go" tries again', async () => {
		let answer: Found = { failure: 'room.serversFull' };
		const { language, looks, moves } = setUp({ found: () => Promise.resolve(answer) });
		language.shown('es');
		await language.go();
		expect(language.state).toEqual({ kind: 'failed', locale: 'es', failure: 'room.serversFull' });
		expect(moves).toEqual([]);
		answer = { room: SPANISH };
		await language.go();
		expect(looks).toEqual(['es', 'es']);
		expect(moves).toEqual([[SPANISH, 'public']]);
	});

	it('meets the server’s maintenance with its screen, whose "Try again" looks again', async () => {
		let answer: Found = { maintenance: true };
		const { language, steps, moves } = setUp({ found: () => Promise.resolve(answer) });
		language.shown('es');
		await language.go();
		expect(steps).toHaveLength(1);
		expect(language.state).toEqual({ kind: 'asking', locale: 'es' });
		answer = { room: SPANISH };
		await steps[0]?.();
		expect(moves).toEqual([[SPANISH, 'public']]);
	});

	it('goes on "Stay", which drops a look on its way, and on a change back to the room’s language', async () => {
		const look = later();
		const { language, moves } = setUp({ found: () => look.promise });
		language.shown('es');
		const going = language.go();
		language.stay();
		look.settle({ room: SPANISH });
		await going;
		expect(moves).toEqual([]);
		expect(language.state).toEqual({ kind: 'hidden' });
		language.shown('pt');
		expect(language.state).toEqual({ kind: 'asking', locale: 'pt' });
		language.shown('en');
		expect(language.state).toEqual({ kind: 'hidden' });
	});

	it('goes with the stay, and asks nothing of a change made out of a public room', () => {
		const { language, enter } = setUp();
		language.shown('es');
		const own = fakeStay({ phase: 'in', room: room({ isPublic: false }) });
		enter(own.connection);
		expect(language.state).toEqual({ kind: 'hidden' });
		language.shown('pt');
		own.set({ phase: 'in', room: room() });
		expect(language.state).toEqual({ kind: 'hidden' });
	});

	it('shows nothing in streamer mode, and nothing moves the player then', async () => {
		const look = later();
		const { language, stream, moves } = setUp({ found: () => look.promise });
		language.shown('es');
		const going = language.go();
		stream(true);
		look.settle({ room: SPANISH });
		await going;
		expect(moves).toEqual([]);
		expect(language.state).toEqual({ kind: 'hidden' });
		stream(false);
		expect(language.state).toEqual({ kind: 'asking', locale: 'es' });
	});

	it('asks nothing of the language the page started in', () => {
		const { language, seen } = setUp();
		language.shown('en');
		expect(seen.every((each) => each.kind === 'hidden')).toBe(true);
	});
});

describe('the lobby chip’s press on a language', () => {
	it('switches the app’s language and goes to a room in it, asked for in it before its texts come', async () => {
		const { language, looks, moves, picked, seen } = setUp();
		language.goTo('es');
		expect(picked).toEqual(['es']);
		await settled();
		expect(looks).toEqual(['es']);
		expect(moves).toEqual([[SPANISH, 'public']]);
		// Quietly: no card while it looks.
		language.shown('es');
		expect(seen.every((each) => each.kind === 'hidden')).toBe(true);
	});

	it('says why no room came on the card, once the language on screen is the one asked for', async () => {
		const { language, moves } = setUp({
			found: () => Promise.resolve({ failure: 'failure.wait' }),
		});
		language.goTo('es');
		await settled();
		expect(moves).toEqual([]);
		expect(language.state).toEqual({ kind: 'hidden' });
		// Its texts came after the look ended: the card says why, rather than ask afresh.
		language.shown('es');
		expect(language.state).toEqual({ kind: 'failed', locale: 'es', failure: 'failure.wait' });
	});

	it('does nothing in streamer mode, mid-game, out of a public room, or while a look is on its way', async () => {
		const look = later();
		const { language, stream, stay, looks, picked } = setUp({ found: () => look.promise });
		stream(true);
		language.goTo('es');
		stream(false);
		stay.set(PLAYING);
		language.goTo('es');
		stay.set({ phase: 'in', room: room({ isPublic: false }) });
		language.goTo('es');
		stay.set(LOBBY);
		language.goTo('es');
		language.goTo('pt');
		expect(picked).toEqual(['es']);
		expect(looks).toEqual(['es']);
		look.settle({ room: SPANISH });
		await settled();
	});

	it('is offered while streamer mode is off', () => {
		const { language, stream } = setUp();
		const offered: boolean[] = [];
		language.offered.subscribe((now) => offered.push(now));
		stream(true);
		stream(false);
		expect(offered).toEqual([true, false, true]);
	});
});
