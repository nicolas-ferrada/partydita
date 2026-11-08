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
function setUp(seatFor?: (table: TableId) => number | undefined) {
	let covered = false;
	const views = createViews(() => covered, seatFor);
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
		walkTo('trivia');
		expect(views.state.near).toBe('trivia');
		walkTo(null);
		expect(views.state.near).toBeNull();
	});

	it('sits at a tapped table, opening its view', () => {
		const { views, calls, tap } = setUp();
		tap('tutti');
		expect(views.state.view).toEqual({ kind: 'table', table: 'tutti', plazaHidden: false });
		expect(calls).toEqual(['sitAt tutti']);
	});

	it('sits at the table near on the action, and does nothing next to none', () => {
		const { views, calls, walkTo } = setUp();
		views.action();
		expect(views.state.view.kind).toBe('plaza');
		walkTo('impostor');
		views.action();
		expect(views.state.view).toEqual({ kind: 'table', table: 'impostor', plazaHidden: false });
		expect(calls).toEqual(['sitAt impostor']);
	});

	it('ignores taps, the action and other tables while at a table', () => {
		const { views, calls, walkTo, tap } = setUp();
		views.sit('trivia');
		walkTo('trivia');
		tap('impostor');
		views.action();
		views.sit('tutti');
		expect(views.state.view).toEqual({ kind: 'table', table: 'trivia', plazaHidden: false });
		expect(calls).toEqual(['sitAt trivia']);
	});

	it('opens no table while something covers the plaza, whatever asks, and does once it goes', () => {
		const { views, calls, walkTo, tap, cover } = setUp();
		walkTo('trivia');
		cover(true);
		tap('tutti');
		views.sit('impostor');
		views.action();
		expect(views.state.view).toEqual({ kind: 'plaza' });
		expect(calls).toEqual([]);
		cover(false);
		views.action();
		expect(views.state.view).toEqual({ kind: 'table', table: 'trivia', plazaHidden: false });
		expect(calls).toEqual(['sitAt trivia']);
	});

	it('opens no table while something covers the plaza with no plaza drawn', () => {
		const views = createViews(() => true);
		views.sit('tutti');
		expect(views.state.view).toEqual({ kind: 'plaza' });
	});

	it('goes back to the plaza, standing the player up', () => {
		const { views, calls } = setUp();
		views.sit('twentyOne');
		views.back();
		expect(views.state.view).toEqual({ kind: 'plaza' });
		expect(calls).toEqual(['sitAt twentyOne', 'standUp']);
		views.back();
		expect(calls).toEqual(['sitAt twentyOne', 'standUp']);
	});

	it('hides the plaza and shows it again, only at a table', () => {
		const { views, calls } = setUp();
		views.setPlazaHidden(true);
		expect(calls).toEqual([]);
		views.sit('impostor');
		views.setPlazaHidden(true);
		views.setPlazaHidden(true);
		expect(views.state.view).toEqual({ kind: 'table', table: 'impostor', plazaHidden: true });
		views.setPlazaHidden(false);
		expect(views.state.view).toEqual({ kind: 'table', table: 'impostor', plazaHidden: false });
		expect(calls).toEqual(['sitAt impostor', 'stop', 'start']);
	});

	it('shows a hidden plaza again on the way back', () => {
		const { views, calls } = setUp();
		views.sit('impostor');
		views.setPlazaHidden(true);
		views.back();
		expect(calls).toEqual(['sitAt impostor', 'stop', 'start', 'standUp']);
	});

	it('opens a table with no plaza drawn, and sits there once one is', () => {
		const views = createViews(uncovered);
		views.sit('tutti');
		views.setPlazaHidden(true);
		expect(views.state.view).toEqual({ kind: 'table', table: 'tutti', plazaHidden: true });
		const { plaza, calls } = fakePlaza();
		views.connect(plaza);
		expect(calls).toEqual(['sitAt tutti', 'stop']);
	});

	it('lets the plaza go, forgetting the table near', () => {
		const { views, calls, walkTo, tap, disconnect } = setUp();
		walkTo('trivia');
		disconnect();
		expect(views.state.near).toBeNull();
		tap('impostor');
		walkTo('impostor');
		expect(views.state).toEqual({ view: { kind: 'plaza' }, near: null });
		views.sit('trivia');
		views.back();
		expect(calls).toEqual([]);
	});

	it('sits the player in their seat at a table where a game runs, and a free one elsewhere', () => {
		const { views, calls, tap } = setUp((table) => (table === 'impostor' ? 4 : undefined));
		tap('impostor');
		views.back();
		tap('trivia');
		expect(calls).toEqual(['sitAt impostor 4', 'standUp', 'sitAt trivia']);
	});

	it("sits the player in their seat at a game's table from the plaza, whatever covers it", () => {
		const { views, calls, cover } = setUp();
		cover(true);
		views.seatAt('impostor', 2);
		expect(views.state.view).toEqual({ kind: 'table', table: 'impostor', plazaHidden: false });
		expect(calls).toEqual(['sitAt impostor 2']);
	});

	it("takes the player from another table to the game's, the plaza staying as they left it", () => {
		const { views, calls } = setUp();
		views.sit('trivia');
		views.setPlazaHidden(true);
		views.seatAt('impostor', 0);
		expect(views.state.view).toEqual({ kind: 'table', table: 'impostor', plazaHidden: true });
		expect(calls).toEqual(['sitAt trivia', 'stop', 'sitAt impostor 0']);
	});

	it("moves the player at the game's table to their seat, the view staying", () => {
		const { views, calls } = setUp();
		views.seatAt('impostor', 0);
		const { view } = views.state;
		views.seatAt('impostor', 3);
		expect(views.state.view).toBe(view);
		expect(calls).toEqual(['sitAt impostor 0', 'sitAt impostor 3']);
	});

	it("sits the player in their seat once a plaza is drawn at a game's table", () => {
		const views = createViews(uncovered, () => 1);
		views.seatAt('impostor', 1);
		const { plaza, calls } = fakePlaza();
		views.connect(plaza);
		expect(calls).toEqual(['sitAt impostor 1']);
	});

	it('tells its subscribers the state now and on every change, until they leave', () => {
		const { views, walkTo } = setUp();
		const seen: ViewState[] = [];
		const leave = views.subscribe((state) => seen.push(state));
		walkTo('tutti');
		views.action();
		leave();
		views.back();
		expect(seen.map((s) => [s.view.kind, s.near])).toEqual([
			['plaza', null],
			['plaza', 'tutti'],
			['table', 'tutti'],
		]);
	});
});
