// The player sat at a public room's table as their screen shows them, through a fake stay whose
// actions the test answers: Play sits them, the plaza stands them up, each choice is told once on
// a socket, a socket opened again tells it again, and nothing is told in a private room or from the
// room's audience. The entry's Play sits them as soon as the room has them.
import type {
	ActionOutcome,
	RoomConnection,
	RoomConnectionState,
	RoomSnapshot,
} from '@partydita/core';
import type { Action, RoomPlayer, RoomRef } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { atTable, sitAsShown } from './publicTable';
import type { RoomsState } from './rooms';
import type { View, ViewState } from './views';

const ROOM: RoomRef = { roomId: 'd7'.repeat(32), code: 'KMRT' };
const ACK: ActionOutcome = { ok: true, answer: { t: 'ack', cid: 'c'.repeat(8) } };

const member = (id: string, seated = false): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
	...(seated ? { atTable: true } : {}),
});

interface RoomOptions {
	/** Whether the room has Beto, the player, at its table. */
	readonly seated?: boolean;
	readonly public?: boolean;
	readonly audience?: true;
}

/** Ana at the table and Beto, the player, in a public room's lobby. */
function roomWith({
	seated = false,
	public: open = true,
	audience,
}: RoomOptions = {}): RoomSnapshot {
	const players = [member('ana', open), member('beto', open && seated)];
	return {
		you: 'beto',
		seq: 1,
		view: {
			id: 'room-1',
			code: ROOM.code,
			seq: 1,
			step: 1,
			hostId: open ? null : 'ana',
			contentLocale: 'en',
			...(open ? { public: true } : {}),
			players,
			selectedGame: null,
			game: null,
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
		},
		private: null,
		online: players.map(({ id }) => id),
		...(audience ? { audience: { points: 0 } } : {}),
	};
}

function setUp() {
	let roomsState: RoomsState = { kind: 'finding', way: 'mine' };
	const roomRuns = new Set<(state: RoomsState) => void>();
	const rooms = {
		subscribe(run: (state: RoomsState) => void) {
			roomRuns.add(run);
			run(roomsState);
			return () => void roomRuns.delete(run);
		},
	};
	let viewState: ViewState = { view: { kind: 'plaza' } };
	const viewRuns = new Set<(state: ViewState) => void>();
	const views = {
		subscribe(run: (state: ViewState) => void) {
			viewRuns.add(run);
			run(viewState);
			return () => void viewRuns.delete(run);
		},
		get state() {
			return viewState;
		},
	};
	const show = (view: View): void => {
		viewState = { view };
		for (const run of [...viewRuns]) run(viewState);
	};
	// Whether the entry's Play is on its way to the table.
	let enteringNow = false;
	const enteringRuns = new Set<(value: boolean) => void>();
	const entering = {
		subscribe(run: (value: boolean) => void) {
			enteringRuns.add(run);
			run(enteringNow);
			return () => void enteringRuns.delete(run);
		},
		get state() {
			return enteringNow;
		},
	};
	const setEntering = (value: boolean): void => {
		enteringNow = value;
		for (const run of [...enteringRuns]) run(value);
	};
	// Every `room.sit` sent, by what it asked, and the answers still to come.
	const asked: boolean[] = [];
	const answers: (() => void)[] = [];
	sitAsShown(rooms, views, entering);

	/** The player gets into the room: a stay the test moves from one state to the next. */
	const enter = () => {
		let state: RoomConnectionState = { phase: 'connecting' };
		const runs = new Set<(state: RoomConnectionState) => void>();
		const connection = {
			subscribe(run: (state: RoomConnectionState) => void) {
				runs.add(run);
				run(state);
				return () => void runs.delete(run);
			},
			get state() {
				return state;
			},
			act(action: Action<string>) {
				expect(action.type).toBe('room.sit');
				asked.push((action.payload as { on: boolean }).on);
				return new Promise<ActionOutcome>((resolve) => answers.push(() => resolve(ACK)));
			},
		} as unknown as RoomConnection;
		roomsState = { kind: 'room', room: ROOM, way: 'public', connection };
		for (const run of [...roomRuns]) run(roomsState);
		const set = (next: RoomConnectionState): void => {
			state = next;
			for (const run of [...runs]) run(state);
		};
		return {
			in: (room: RoomSnapshot) => set({ phase: 'in', room }),
			reconnecting: (room: RoomSnapshot) => set({ phase: 'reconnecting', room }),
		};
	};
	/** The room answers the oldest ask still waiting. */
	const answer = async (): Promise<void> => {
		answers.shift()?.();
		await Promise.resolve();
		await Promise.resolve();
	};
	return {
		asked,
		enter,
		answer,
		/** Play, or anything else that sits the player at the table. */
		sit: () => show({ kind: 'table', table: 'games', plazaHidden: false, audience: false }),
		/** Back to the plaza. */
		back: () => show({ kind: 'plaza' }),
		/** Watching a game from the room's audience, with no seat. */
		watch: () => show({ kind: 'table', table: 'games', plazaHidden: false, audience: true }),
		setEntering,
	};
}

describe('atTable', () => {
	it('reads whether the room’s view has the player at its table', () => {
		expect(atTable(roomWith({ seated: true }))).toBe(true);
		expect(atTable(roomWith())).toBe(false);
		expect(atTable(roomWith({ public: false }))).toBe(false);
	});
});

describe('sitAsShown', () => {
	it('sits the player at a public room’s table as they press Play, and stands them up in the plaza', async () => {
		const { asked, enter, answer, sit, back } = setUp();
		const stay = enter();
		stay.in(roomWith());
		expect(asked).toEqual([]);
		sit();
		expect(asked).toEqual([true]);
		await answer();
		stay.in(roomWith({ seated: true }));
		back();
		expect(asked).toEqual([true, false]);
		await answer();
		stay.in(roomWith());
		expect(asked).toEqual([true, false]);
	});

	it('asks once for each choice, whatever the room says meanwhile', async () => {
		const { asked, enter, answer, sit } = setUp();
		const stay = enter();
		stay.in(roomWith());
		sit();
		stay.in(roomWith());
		await answer();
		stay.in(roomWith());
		expect(asked).toEqual([true]);
	});

	it('tells the latest choice once the one on its way is answered', async () => {
		const { asked, enter, answer, sit, back } = setUp();
		const stay = enter();
		stay.in(roomWith());
		sit();
		back();
		sit();
		back();
		expect(asked).toEqual([true]);
		stay.in(roomWith({ seated: true }));
		await answer();
		expect(asked).toEqual([true, false]);
	});

	it('sits the player at the table as their room comes, where they pressed Play while it was on its way', () => {
		const { asked, enter, sit } = setUp();
		sit();
		const stay = enter();
		expect(asked).toEqual([]);
		stay.in(roomWith());
		expect(asked).toEqual([true]);
	});

	it('sits them again as the room opens again with them out of the table, while their screen still shows it', async () => {
		const { asked, enter, answer, sit } = setUp();
		const stay = enter();
		stay.in(roomWith());
		sit();
		await answer();
		stay.in(roomWith({ seated: true }));
		stay.reconnecting(roomWith({ seated: true }));
		stay.in(roomWith());
		expect(asked).toEqual([true, true]);
	});

	it('tells nothing where the room has them as their screen does', () => {
		const { asked, enter, sit } = setUp();
		const stay = enter();
		stay.in(roomWith());
		sit();
		stay.in(roomWith({ seated: true }));
		const next = enter();
		next.in(roomWith({ seated: true }));
		expect(asked).toEqual([true]);
	});

	it('sits the player as the room has them while the entry’s Play is on its way, and asks nothing more as it opens the table', async () => {
		const { asked, enter, answer, sit, setEntering } = setUp();
		setEntering(true);
		const stay = enter();
		expect(asked).toEqual([]);
		stay.in(roomWith());
		expect(asked).toEqual([true]);
		await answer();
		stay.in(roomWith({ seated: true }));
		// As the entry's Play ends its way, it opens the table.
		setEntering(false);
		sit();
		await Promise.resolve();
		expect(asked).toEqual([true]);
	});

	it('stands the player up where the entry’s Play ends its way without the table', async () => {
		const { asked, enter, answer, setEntering } = setUp();
		setEntering(true);
		const stay = enter();
		stay.in(roomWith());
		await answer();
		stay.in(roomWith({ seated: true }));
		setEntering(false);
		await Promise.resolve();
		expect(asked).toEqual([true, false]);
	});

	it('tells nothing in a private room, nor from the room’s audience', () => {
		const { asked, enter, sit, back, watch } = setUp();
		enter().in(roomWith({ public: false }));
		sit();
		back();
		enter().in(roomWith({ audience: true }));
		sit();
		back();
		watch();
		expect(asked).toEqual([]);
	});

	it('tells nothing in a private room, nor from the audience, while the entry’s Play is on its way', async () => {
		const { asked, enter, setEntering } = setUp();
		setEntering(true);
		enter().in(roomWith({ public: false }));
		enter().in(roomWith({ audience: true }));
		await Promise.resolve();
		expect(asked).toEqual([]);
	});
});
