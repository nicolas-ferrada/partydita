import type { Plaza, TableId } from '@partydita/plaza';
import { describe, expect, it } from 'vitest';
import { createViews, type ViewState } from './views';

/** A plaza that records what it's asked, and lets the test say where the player is and tap. */
function fakePlaza() {
	const calls: string[] = [];
	let near: (table: TableId | null) => void = () => {};
	let tap: (table: TableId) => void = () => {};
	const plaza: Plaza = {
		software: false,
		stats: () => ({ framesDrawn: 0, fps: 0, refreshRate: 60, tier: 'high', pixelRatio: 2 }),
		start: () => void calls.push('start'),
		stop: () => void calls.push('stop'),
		sitAt: (table, seat) =>
			void calls.push(seat === undefined ? `sitAt ${table}` : `sitAt ${table} ${seat}`),
		setStripShape: () => {},
		seatsFromLeft: () => [],
		standUp: () => void calls.push('standUp'),
		changeSeat: () => {},
		onWalk: () => () => {},
		setPlayer: () => {},
		setMember: () => {},
		moveMember: () => {},
		removeMember: () => {},
		setCues: () => {},
		react: () => {},
		endReactions: () => {},
		closeUp: () => {},
		watchNearTable(listener) {
			near = listener;
			listener(null);
			return () => {
				near = () => {};
			};
		},
		onTableTap(listener) {
			tap = listener;
			return () => {
				tap = () => {};
			};
		},
		onLost: () => () => {},
		setQuality: () => {},
		capTier: () => {},
		onTooSlow: () => () => {},
		setWalking: () => {},
		setTopInset: () => {},
		setBottomInset: () => {},
		dispose: () => void calls.push('dispose'),
	};
	return {
		plaza,
		calls,
		walkTo: (table: TableId | null) => near(table),
		tap: (table: TableId) => tap(table),
	};
}

const uncovered = () => false;

/** Views driving a fake plaza, with a handle to say whether something covers the plaza. */
function setUp(
	seatFor?: (table: TableId) => number | undefined,
	watchesAt?: (table: TableId) => boolean,
) {
	let covered = false;
	const views = createViews(() => covered, seatFor, watchesAt);
	const fake = fakePlaza();
	const disconnect = views.connect(fake.plaza);
	return { views, ...fake, disconnect, cover: (on: boolean) => void (covered = on) };
}

describe('createViews', () => {
	it('starts in the plaza, next to no table', () => {
		expect(createViews(uncovered).state).toEqual({ view: { kind: 'plaza' }, near: null });
	});

	it('follows the table the player stands next to', () => {
		const { views, walkTo } = setUp();
		walkTo('games');
		expect(views.state.near).toBe('games');
		walkTo(null);
		expect(views.state.near).toBeNull();
	});

	it('sits at a tapped table, opening its view', () => {
		const { views, calls, tap } = setUp();
		tap('games');
		expect(views.state.view).toEqual({
			kind: 'table',
			table: 'games',
			plazaHidden: false,
			audience: false,
		});
		expect(calls).toEqual(['sitAt games']);
	});

	it('sits at the table near on the action, and does nothing next to none', () => {
		const { views, calls, walkTo } = setUp();
		views.action();
		expect(views.state.view.kind).toBe('plaza');
		walkTo('games');
		views.action();
		expect(views.state.view).toEqual({
			kind: 'table',
			table: 'games',
			plazaHidden: false,
			audience: false,
		});
		expect(calls).toEqual(['sitAt games']);
	});

	it('ignores taps, the action and other tables while at a table', () => {
		const { views, calls, walkTo, tap } = setUp();
		views.sit('games');
		walkTo('games');
		tap('games');
		views.action();
		views.sit('games');
		expect(views.state.view).toEqual({
			kind: 'table',
			table: 'games',
			plazaHidden: false,
			audience: false,
		});
		expect(calls).toEqual(['sitAt games']);
	});

	it('opens no table while something covers the plaza, whatever asks, and does once it goes', () => {
		const { views, calls, walkTo, tap, cover } = setUp();
		walkTo('games');
		cover(true);
		tap('games');
		views.sit('games');
		views.action();
		expect(views.state.view).toEqual({ kind: 'plaza' });
		expect(calls).toEqual([]);
		cover(false);
		views.action();
		expect(views.state.view).toEqual({
			kind: 'table',
			table: 'games',
			plazaHidden: false,
			audience: false,
		});
		expect(calls).toEqual(['sitAt games']);
	});

	it('opens no table while something covers the plaza with no plaza drawn', () => {
		const views = createViews(() => true);
		views.sit('games');
		expect(views.state.view).toEqual({ kind: 'plaza' });
	});

	it('goes back to the plaza, standing the player up', () => {
		const { views, calls } = setUp();
		views.sit('games');
		views.back();
		expect(views.state.view).toEqual({ kind: 'plaza' });
		expect(calls).toEqual(['sitAt games', 'standUp']);
		views.back();
		expect(calls).toEqual(['sitAt games', 'standUp']);
	});

	it('hides the plaza and shows it again, only at a table', () => {
		const { views, calls } = setUp();
		views.setPlazaHidden(true);
		expect(calls).toEqual([]);
		views.sit('games');
		views.setPlazaHidden(true);
		views.setPlazaHidden(true);
		expect(views.state.view).toEqual({
			kind: 'table',
			table: 'games',
			plazaHidden: true,
			audience: false,
		});
		views.setPlazaHidden(false);
		expect(views.state.view).toEqual({
			kind: 'table',
			table: 'games',
			plazaHidden: false,
			audience: false,
		});
		expect(calls).toEqual(['sitAt games', 'stop', 'start']);
	});

	it('shows a hidden plaza again on the way back', () => {
		const { views, calls } = setUp();
		views.sit('games');
		views.setPlazaHidden(true);
		views.back();
		expect(calls).toEqual(['sitAt games', 'stop', 'start', 'standUp']);
	});

	it('opens a table with no plaza drawn, and sits there once one is', () => {
		const views = createViews(uncovered);
		views.sit('games');
		views.setPlazaHidden(true);
		expect(views.state.view).toEqual({
			kind: 'table',
			table: 'games',
			plazaHidden: true,
			audience: false,
		});
		const { plaza, calls } = fakePlaza();
		views.connect(plaza);
		expect(calls).toEqual(['sitAt games', 'stop']);
	});

	it('lets the plaza go, forgetting the table near', () => {
		const { views, calls, walkTo, tap, disconnect } = setUp();
		walkTo('games');
		disconnect();
		expect(views.state.near).toBeNull();
		tap('games');
		walkTo('games');
		expect(views.state).toEqual({ view: { kind: 'plaza' }, near: null });
		views.sit('games');
		views.back();
		expect(calls).toEqual([]);
	});

	it('sits the player in their seat at the table while a game runs there, and a free one otherwise', () => {
		let running = true;
		const { views, calls, tap } = setUp(() => (running ? 4 : undefined));
		tap('games');
		views.back();
		running = false;
		tap('games');
		expect(calls).toEqual(['sitAt games 4', 'standUp', 'sitAt games']);
	});

	it("sits the player in their seat at a game's table from the plaza, whatever covers it", () => {
		const { views, calls, cover } = setUp();
		cover(true);
		views.seatAt('games', 2);
		expect(views.state.view).toEqual({
			kind: 'table',
			table: 'games',
			plazaHidden: false,
			audience: false,
		});
		expect(calls).toEqual(['sitAt games 2']);
	});

	it("takes the player from another table to the game's, the plaza staying as they left it", () => {
		const { views, calls } = setUp();
		views.sit('games');
		views.setPlazaHidden(true);
		views.seatAt('games', 0);
		expect(views.state.view).toEqual({
			kind: 'table',
			table: 'games',
			plazaHidden: true,
			audience: false,
		});
		expect(calls).toEqual(['sitAt games', 'stop', 'sitAt games 0']);
	});

	it("moves the player at the game's table to their seat, the view staying", () => {
		const { views, calls } = setUp();
		views.seatAt('games', 0);
		const { view } = views.state;
		views.seatAt('games', 3);
		expect(views.state.view).toBe(view);
		expect(calls).toEqual(['sitAt games 0', 'sitAt games 3']);
	});

	it("sits the player in their seat once a plaza is drawn at a game's table", () => {
		const views = createViews(uncovered, () => 1);
		views.seatAt('games', 1);
		const { plaza, calls } = fakePlaza();
		views.connect(plaza);
		expect(calls).toEqual(['sitAt games 1']);
	});

	describe('from the room’s audience', () => {
		const WATCHING = { kind: 'table', table: 'games', plazaHidden: false, audience: true };

		it('takes the player to watch the game with no seat, the plaza drawing nothing until they go back', () => {
			const { views, calls } = setUp();
			views.watch('games');
			expect(views.state.view).toEqual(WATCHING);
			expect(calls).toEqual(['stop']);
			views.watch('games');
			expect(calls).toEqual(['stop']);
			views.back();
			expect(views.state.view).toEqual({ kind: 'plaza' });
			expect(calls).toEqual(['stop', 'start']);
		});

		it('takes the player there whatever covers the plaza', () => {
			const { views, calls, cover } = setUp();
			cover(true);
			views.watch('games');
			expect(views.state.view).toEqual(WATCHING);
			expect(calls).toEqual(['stop']);
		});

		it('stands a seated player up as they move to the audience, a plaza they hid staying hidden', () => {
			const { views, calls } = setUp();
			views.seatAt('games', 2);
			views.setPlazaHidden(true);
			views.watch('games');
			expect(views.state.view).toEqual({ ...WATCHING, plazaHidden: true });
			expect(calls).toEqual(['sitAt games 2', 'stop', 'standUp', 'stop']);
			views.back();
			expect(calls.slice(4)).toEqual(['start']);
		});

		it('never draws the plaza while the player watches, whatever its switch says', () => {
			const { views, calls } = setUp();
			views.watch('games');
			views.setPlazaHidden(true);
			expect(views.state.view).toEqual({ ...WATCHING, plazaHidden: true });
			views.setPlazaHidden(false);
			expect(views.state.view).toEqual(WATCHING);
			expect(calls).toEqual(['stop']);
		});

		it('takes the player to watch the game the audience watches where they sit at its table', () => {
			let watches = true;
			const { views, calls, tap, walkTo } = setUp(undefined, () => watches);
			tap('games');
			expect(views.state.view).toEqual(WATCHING);
			views.back();
			walkTo('games');
			views.action();
			expect(views.state.view).toEqual(WATCHING);
			views.back();
			watches = false;
			views.sit('games');
			expect(views.state.view).toEqual({ ...WATCHING, audience: false });
			expect(calls).toEqual(['stop', 'start', 'stop', 'start', 'sitAt games']);
		});

		it('opens no game to watch from a table the player sits at while something covers the plaza', () => {
			const { views, calls, tap, cover } = setUp(undefined, () => true);
			cover(true);
			tap('games');
			expect(views.state.view).toEqual({ kind: 'plaza' });
			expect(calls).toEqual([]);
		});

		it('draws nothing in a plaza drawn while the player watches, and seats them nowhere', () => {
			const views = createViews(uncovered);
			views.watch('games');
			const { plaza, calls } = fakePlaza();
			views.connect(plaza);
			expect(calls).toEqual(['stop']);
		});

		it('seats the player again from the audience’s view, the plaza drawing again unless they hid it', () => {
			const { views, calls } = setUp();
			views.watch('games');
			views.seatAt('games', 1);
			expect(views.state.view).toEqual({ ...WATCHING, audience: false });
			expect(calls).toEqual(['stop', 'start', 'sitAt games 1']);
			views.watch('games');
			views.setPlazaHidden(true);
			views.seatAt('games', 1);
			expect(views.state.view).toEqual({ ...WATCHING, plazaHidden: true, audience: false });
			expect(calls.slice(3)).toEqual(['standUp', 'stop', 'sitAt games 1']);
		});
	});

	it('tells its subscribers the state now and on every change, until they leave', () => {
		const { views, walkTo } = setUp();
		const seen: ViewState[] = [];
		const leave = views.subscribe((state) => seen.push(state));
		walkTo('games');
		views.action();
		leave();
		views.back();
		expect(seen.map((s) => [s.view.kind, s.near])).toEqual([
			['plaza', null],
			['plaza', 'games'],
			['table', 'games'],
		]);
	});
});
