import type { Locale, RoomConnection, RoomConnectionState, RoomSnapshot } from '@partydita/core';
import type { ContentLocale, GameState, RoomRef, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { Step } from './maintenance';
import {
	createPublicWays,
	panelWays,
	settingsWay,
	type Destination,
	type Look,
	type WaysState,
} from './publicWays';
import type { Asking } from './roomMove';
import type { Found, Home, Rooms, RoomsState } from './rooms';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-9d2a7e41';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };
const SPANISH: RoomRef = { roomId: 'd9e8'.repeat(16), code: 'ESPA' };
const MINE: RoomRef = { roomId: 'b7c1'.repeat(16), code: 'HOME' };
const GAME: GameState = { id: 'quiz', phase: 'question', deadline: null, view: {} };
const OFFERED: readonly ContentLocale[] = ['es', 'en', 'pt'];

/**
 * Luna's room, public and in English unless said otherwise, in its lobby unless a game runs, with
 * Sol in it here now where `withSol`, and `watching` in its audience.
 */
function room({
	isPublic = true,
	locale = 'en',
	game = null,
	withSol = false,
	watching = 0,
}: {
	isPublic?: boolean;
	locale?: ContentLocale;
	game?: GameState | null;
	withSol?: boolean;
	watching?: number;
} = {}): RoomSnapshot {
	const person = (id: string, name: string) =>
		({
			id,
			name,
			role: 'player',
			platform: 'web',
			avatar: null,
			character: null,
			level: 1,
		}) as const;
	const view: RoomView = {
		id: ROOM.roomId,
		code: ROOM.code,
		seq: 1,
		step: 0,
		hostId: isPublic ? null : LUNA,
		players: withSol ? [person(LUNA, 'Luna'), person(SOL, 'Sol')] : [person(LUNA, 'Luna')],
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
			count: watching,
			hands: [],
			seats: 0,
			hostPicks: false,
		},
	};
	return { you: LUNA, seq: 1, view, private: null, online: withSol ? [LUNA, SOL] : [LUNA] };
}

const IN_ENGLISH: WaysState = { room: 'en', streaming: false };
const IN_PRIVATE: WaysState = { privateRoom: true, streaming: false };

/** A stay whose connection tells what the test sets, as a real one does on every change. */
function fakeStay(state: RoomConnectionState = { phase: 'in', room: room() }) {
	let now = state;
	const runs = new Set<(state: RoomConnectionState) => void>();
	const connection = {
		subscribe(run: (state: RoomConnectionState) => void) {
			runs.add(run);
			run(now);
			return () => runs.delete(run);
		},
		get state() {
			return now;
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
	mine = (): Promise<Found> => Promise.resolve({ room: MINE }),
	home = 'mine',
	streaming = false,
}: {
	found?: () => Promise<Found>;
	mine?: () => Promise<Found>;
	home?: Home;
	streaming?: boolean;
} = {}) {
	let roomsState: RoomsState = { kind: 'finding', way: 'public' };
	const roomsRuns = new Set<(state: RoomsState) => void>();
	const looks: (ContentLocale | 'mine' | undefined)[] = [];
	const order: string[] = [];
	const moves: [RoomRef, string | undefined][] = [];
	const tell = (next: RoomsState) => {
		roomsState = next;
		for (const run of [...roomsRuns]) run(roomsState);
	};
	const rooms: Pick<Rooms, 'subscribe' | 'home' | 'findPublic' | 'findMine' | 'move'> = {
		subscribe(run) {
			roomsRuns.add(run);
			run(roomsState);
			return () => roomsRuns.delete(run);
		},
		home,
		findPublic: (locale) => {
			looks.push(locale);
			return found();
		},
		findMine: () => {
			looks.push('mine');
			return mine();
		},
		// As the real one, the stay in the room moved to opens at once.
		move: (to, way) => {
			order.push('move');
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
	// Each question asked, by what its "Go" runs, and what each says.
	const asked: (() => void)[] = [];
	const said: Asking[] = [];
	const ways = createPublicWays({
		rooms,
		views: { back: () => void order.push('back') },
		streamer,
		setLocale: (locale) => void picked.push(locale),
		onMove: () => void order.push('closed'),
		onMaintenance: (step) => void steps.push(step),
		ask: (then, asking) => {
			asked.push(then);
			said.push(asking);
		},
	});
	const seen: WaysState[] = [];
	ways.subscribe((now) => seen.push(now));
	const stay = fakeStay();
	const enter = (connection: RoomConnection = stay.connection) =>
		tell({ kind: 'room', room: ROOM, way: 'public', connection });
	enter();
	return {
		ways,
		stay,
		enter,
		looks,
		order,
		moves,
		picked,
		steps,
		asked,
		said,
		seen,
		stream(now: boolean) {
			on = now;
			for (const run of [...streamerRuns]) run(on);
		},
	};
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('settingsWay', () => {
	it('offers a room in the language picked, in a public room in another, naming the room’s', () => {
		expect(settingsWay(IN_ENGLISH, 'es')).toEqual({ room: 'en', to: 'es', finding: false });
	});

	it('offers none in the room’s language, out of a public room, or in streamer mode', () => {
		expect(settingsWay(IN_ENGLISH, 'en')).toBeUndefined();
		expect(settingsWay({ streaming: false }, 'es')).toBeUndefined();
		expect(settingsWay({ ...IN_ENGLISH, streaming: true }, 'es')).toBeUndefined();
	});

	it('is busy while its own look is on its way, and says why none came, only there', () => {
		const look = (place: Look['place'], to: Destination, failure?: 'failure.wait'): WaysState => ({
			...IN_ENGLISH,
			look: { place, to, finding: failure === undefined, ...(failure ? { failure } : {}) },
		});
		expect(settingsWay(look('settings', 'es'), 'es')).toMatchObject({ finding: true });
		expect(settingsWay(look('settings', 'es', 'failure.wait'), 'es')).toEqual({
			room: 'en',
			to: 'es',
			finding: false,
			failure: 'failure.wait',
		});
		// Pressed elsewhere, or for another language: not this way's.
		expect(settingsWay(look('panel', 'es', 'failure.wait'), 'es')).toEqual({
			room: 'en',
			to: 'es',
			finding: false,
		});
		expect(settingsWay(look('settings', 'pt', 'failure.wait'), 'es')).not.toHaveProperty('failure');
	});
});

describe('panelWays', () => {
	it('offers a room in each other language the build offers, and the own room where home is it', () => {
		expect(panelWays(IN_ENGLISH, OFFERED, 'mine')).toEqual({
			languages: [
				{ to: 'es', finding: false },
				{ to: 'pt', finding: false },
			],
			mine: { to: 'mine', finding: false },
		});
		expect(panelWays(IN_ENGLISH, ['es', 'en'], 'mine')?.languages).toEqual([
			{ to: 'es', finding: false },
		]);
	});

	it('offers no own room inside an Activity, and no language in streamer mode', () => {
		expect(panelWays(IN_ENGLISH, OFFERED, 'activity')).not.toHaveProperty('mine');
		expect(panelWays({ ...IN_ENGLISH, streaming: true }, OFFERED, 'mine')).toEqual({
			languages: [],
			mine: { to: 'mine', finding: false },
		});
	});

	it('offers nothing out of a public room', () => {
		expect(panelWays({ streaming: false }, OFFERED, 'mine')).toBeUndefined();
	});

	it('says how many play in each, nobody included, and leaves out a language the server doesn’t offer', () => {
		expect(panelWays(IN_ENGLISH, OFFERED, 'mine', { es: 12, en: 4 })?.languages).toEqual([
			{ to: 'es', finding: false, people: 12 },
		]);
		expect(panelWays(IN_ENGLISH, OFFERED, 'mine', { es: 0, en: 4, pt: 3 })?.languages).toEqual([
			{ to: 'es', finding: false, people: 0 },
			{ to: 'pt', finding: false, people: 3 },
		]);
		// One the build doesn't offer stays out, whatever the server counts in it.
		expect(panelWays(IN_ENGLISH, ['es', 'en'], 'mine', { es: 1, en: 4, pt: 3 })?.languages).toEqual(
			[{ to: 'es', finding: false, people: 1 }],
		);
	});

	it('from a private room, offers a public room in each language, the one on screen first, and no own room', () => {
		expect(panelWays(IN_PRIVATE, OFFERED, 'mine', undefined, 'pt')).toEqual({
			languages: [
				{ to: 'pt', finding: false },
				{ to: 'es', finding: false },
				{ to: 'en', finding: false },
			],
		});
		// The counts as in a public room: a language they leave out has no way.
		expect(panelWays(IN_PRIVATE, OFFERED, 'mine', { es: 12, en: 0 }, 'en')?.languages).toEqual([
			{ to: 'en', finding: false, people: 0 },
			{ to: 'es', finding: false, people: 12 },
		]);
	});

	it('offers the same from a private room inside an Activity, as on the web', () => {
		expect(panelWays(IN_PRIVATE, OFFERED, 'activity', { es: 12, en: 0 }, 'en')).toEqual(
			panelWays(IN_PRIVATE, OFFERED, 'mine', { es: 12, en: 0 }, 'en'),
		);
	});

	it('offers no language from a private room in streamer mode, and nothing out of a room', () => {
		expect(panelWays({ ...IN_PRIVATE, streaming: true }, OFFERED, 'mine', undefined, 'en')).toEqual(
			{ languages: [] },
		);
		expect(
			panelWays({ ...IN_PRIVATE, streaming: true }, OFFERED, 'activity', undefined, 'en'),
		).toEqual({ languages: [] });
		expect(panelWays({ streaming: false }, OFFERED, 'activity', undefined, 'en')).toBeUndefined();
	});

	it('keeps a public room’s ways in the build’s order, whatever the language on screen', () => {
		const shown = panelWays(IN_ENGLISH, OFFERED, 'mine', undefined, 'pt');
		expect(shown?.languages.map(({ to }) => to)).toEqual(['es', 'pt']);
	});

	it('says why the way pressed went nowhere, under that one alone', () => {
		const state: WaysState = {
			...IN_ENGLISH,
			look: { place: 'panel', to: 'mine', finding: false, failure: 'room.tooManyRooms' },
		};
		const shown = panelWays(state, OFFERED, 'mine');
		expect(shown?.mine).toEqual({ to: 'mine', finding: false, failure: 'room.tooManyRooms' });
		expect(shown?.languages.every((way) => way.failure === undefined)).toBe(true);
	});
});

describe('createPublicWays', () => {
	it('follows the public room’s language and streamer mode, telling only what changes', () => {
		const { ways, stay, seen, stream } = setUp();
		expect(ways.state).toEqual(IN_ENGLISH);
		const told = seen.length;
		// A change of the room's view that changes nothing here tells nothing.
		stay.set({ phase: 'in', room: room({ game: GAME }) });
		expect(seen).toHaveLength(told);
		stream(true);
		expect(ways.state).toEqual({ ...IN_ENGLISH, streaming: true });
		stay.set({ phase: 'in', room: room({ isPublic: false }) });
		expect(ways.state).not.toHaveProperty('room');
	});

	it('from the settings, looks while the player stays, then stands them up and moves them, mid-game too', async () => {
		const { ways, stay, looks, order, moves, picked } = setUp();
		stay.set({ phase: 'in', room: room({ game: GAME }) });
		await expect(ways.go('settings', 'es')).resolves.toBeUndefined();
		expect(looks).toEqual(['es']);
		expect(picked).toEqual(['es']);
		expect(order).toEqual(['closed', 'back', 'move']);
		expect(moves).toEqual([[SPANISH, 'public']]);
	});

	it('from the panel, to the own room, stands the player up and moves them home, the language left', async () => {
		const { ways, looks, order, moves, picked } = setUp();
		await ways.go('panel', 'mine');
		expect(looks).toEqual(['mine']);
		expect(picked).toEqual([]);
		expect(order).toEqual(['closed', 'back', 'move']);
		expect(moves).toEqual([[MINE, 'mine']]);
	});

	it('is busy while it looks, takes one look at a time, and says why none came, where it was pressed', async () => {
		const look = later();
		const { ways, looks, moves } = setUp({ found: () => look.promise });
		const going = ways.go('panel', 'es');
		expect(ways.state.look).toEqual({ place: 'panel', to: 'es', finding: true });
		await expect(ways.go('settings', 'pt')).resolves.toBeUndefined();
		expect(looks).toEqual(['es']);
		look.settle({ failure: 'room.serversFull' });
		await expect(going).resolves.toBe('room.serversFull');
		expect(ways.state.look).toEqual({
			place: 'panel',
			to: 'es',
			finding: false,
			failure: 'room.serversFull',
		});
		expect(moves).toEqual([]);
		// Its way goes again.
		void ways.go('panel', 'es');
		expect(looks).toEqual(['es', 'es']);
	});

	it('shows the maintenance screen, whose "Try again" looks again while the player stays', async () => {
		let answer: Found = { maintenance: true };
		const { ways, steps, looks, moves } = setUp({ found: () => Promise.resolve(answer) });
		await expect(ways.go('settings', 'es')).resolves.toBeUndefined();
		expect(steps).toHaveLength(1);
		expect(ways.state).not.toHaveProperty('look');
		answer = { room: SPANISH };
		await steps[0]?.();
		expect(looks).toEqual(['es', 'es']);
		expect(moves).toEqual([[SPANISH, 'public']]);
	});

	it('drops a look as the stay changes, and a maintenance screen’s try from the old one', async () => {
		const look = later();
		let first = true;
		const { ways, enter, steps, moves, looks } = setUp({
			found: () => {
				if (!first) return Promise.resolve<Found>({ room: SPANISH });
				first = false;
				return look.promise;
			},
		});
		const going = ways.go('settings', 'es');
		enter(fakeStay().connection);
		expect(ways.state).not.toHaveProperty('look');
		look.settle({ maintenance: true });
		await going;
		expect(steps).toEqual([]);
		expect(moves).toEqual([]);
		await settled();
		expect(looks).toEqual(['es']);
	});

	it('keeps a streamer where they are, even where streamer mode went on while it looked', async () => {
		const look = later();
		const { ways, looks, moves, stream } = setUp({ found: () => look.promise });
		const going = ways.go('panel', 'es');
		stream(true);
		look.settle({ room: SPANISH });
		await going;
		expect(moves).toEqual([]);
		expect(ways.state).not.toHaveProperty('look');
		await ways.go('settings', 'es');
		expect(looks).toEqual(['es']);
		// The own room isn't kept from them.
		await ways.go('panel', 'mine');
		expect(moves).toEqual([[MINE, 'mine']]);
	});

	it('does nothing for the room’s own language, or for an own room that isn’t home', async () => {
		const { ways, looks, asked } = setUp({ home: 'activity' });
		await ways.go('panel', 'en');
		await ways.go('panel', 'mine');
		expect(looks).toEqual([]);
		expect(asked).toEqual([]);
	});

	it('follows a private room, inside an Activity too', () => {
		for (const home of ['mine', 'activity'] as const) {
			const { ways, stay } = setUp({ home });
			stay.set({ phase: 'in', room: room({ isPublic: false }) });
			expect(ways.state).toEqual(IN_PRIVATE);
		}
	});

	it('from a private room, alone, goes to a public room at once, the language switched', async () => {
		const { ways, stay, looks, order, moves, picked, asked } = setUp();
		stay.set({ phase: 'in', room: room({ isPublic: false }) });
		await ways.go('panel', 'es');
		expect(asked).toEqual([]);
		expect(looks).toEqual(['es']);
		expect(picked).toEqual(['es']);
		expect(order).toEqual(['closed', 'back', 'move']);
		expect(moves).toEqual([[SPANISH, 'public']]);
	});

	it('from a private room someone else is in, here or in its audience, asks first, and its "Go" goes', async () => {
		for (const others of [{ withSol: true }, { watching: 1 }]) {
			const { ways, stay, looks, order, moves, picked, asked, said } = setUp();
			stay.set({ phase: 'in', room: room({ isPublic: false, ...others }) });
			await expect(ways.go('panel', 'es')).resolves.toBeUndefined();
			// Nothing switched, looked for or left until the player says to go: "Stay" never does.
			expect(said).toEqual([{ leaving: true, named: false }]);
			expect(looks).toEqual([]);
			expect(picked).toEqual([]);
			expect(ways.state).not.toHaveProperty('look');
			asked[0]?.();
			expect(ways.state.look).toEqual({ place: 'panel', to: 'es', finding: true });
			await settled();
			expect(looks).toEqual(['es']);
			expect(picked).toEqual(['es']);
			expect(order).toEqual(['closed', 'back', 'move']);
			expect(moves).toEqual([[SPANISH, 'public']]);
		}
	});

	it('from a private room, says why none came under the way, which goes again, and the maintenance screen’s try asks nothing again', async () => {
		let answer: Found = { failure: 'room.serversFull' };
		const { ways, stay, looks, steps, asked, moves } = setUp({
			found: () => Promise.resolve(answer),
		});
		stay.set({ phase: 'in', room: room({ isPublic: false, withSol: true }) });
		void ways.go('panel', 'es');
		asked[0]?.();
		await settled();
		expect(ways.state.look).toEqual({
			place: 'panel',
			to: 'es',
			finding: false,
			failure: 'room.serversFull',
		});
		answer = { maintenance: true };
		void ways.go('panel', 'es');
		asked[1]?.();
		await settled();
		expect(steps).toHaveLength(1);
		answer = { room: SPANISH };
		await steps[0]?.();
		expect(asked).toHaveLength(2);
		expect(looks).toEqual(['es', 'es', 'es']);
		expect(moves).toEqual([[SPANISH, 'public']]);
	});

	it('from a private room, goes nowhere in streamer mode, to the own room, or but from the panel, inside an Activity too', async () => {
		for (const home of ['mine', 'activity'] as const) {
			const { ways, stay, looks, asked, stream } = setUp({ home });
			stay.set({ phase: 'in', room: room({ isPublic: false, withSol: true }) });
			await ways.go('settings', 'es');
			await ways.go('panel', 'mine');
			stream(true);
			await ways.go('panel', 'es');
			expect(looks).toEqual([]);
			expect(asked).toEqual([]);
		}
	});

	it('inside an Activity, from a private room, alone too, asks first, naming the nickname, in one question, and its "Go" goes', async () => {
		const cases = [
			[{}, false],
			[{ withSol: true }, true],
			[{ watching: 1 }, true],
		] as const;
		for (const [others, leaving] of cases) {
			const { ways, stay, looks, order, moves, picked, asked, said } = setUp({ home: 'activity' });
			stay.set({ phase: 'in', room: room({ isPublic: false, ...others }) });
			await expect(ways.go('panel', 'es')).resolves.toBeUndefined();
			// Leaving those here and the name are one question, and nothing goes until "Go".
			expect(said).toEqual([{ leaving, named: true }]);
			expect(looks).toEqual([]);
			expect(picked).toEqual([]);
			expect(ways.state).not.toHaveProperty('look');
			asked[0]?.();
			expect(ways.state.look).toEqual({ place: 'panel', to: 'es', finding: true });
			await settled();
			expect(looks).toEqual(['es']);
			expect(picked).toEqual(['es']);
			expect(order).toEqual(['closed', 'back', 'move']);
			expect(moves).toEqual([[SPANISH, 'public']]);
		}
	});

	it('inside an Activity, from a public room, goes to one in another language at once, as it did', async () => {
		const { ways, looks, moves, asked } = setUp({ home: 'activity' });
		await ways.go('panel', 'es');
		expect(asked).toEqual([]);
		expect(looks).toEqual(['es']);
		expect(moves).toEqual([[SPANISH, 'public']]);
	});
});
