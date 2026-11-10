// What the player looks at: the plaza, or a table with the plaza shown as a strip above it or
// hidden, and the moves between them, passed on to the plaza while one is drawn. No table opens
// while something covers the plaza, but the one a game starts at, which the player sits at in
// their seat there, or from the room's audience, watches with no seat, the plaza drawing nothing.
import type { Plaza, TableId } from '@partydita/plaza';

export type View =
	| { readonly kind: 'plaza' }
	| {
			readonly kind: 'table';
			readonly table: TableId;
			readonly plazaHidden: boolean;
			/**
			 * The player watches the game there from the room's audience, with no seat: the plaza draws
			 * nothing meanwhile, whatever `plazaHidden` says, which keeps the player's own pick.
			 */
			readonly audience: boolean;
	  };

export interface ViewState {
	readonly view: View;
	/** The table the player stands next to in the plaza, if any. */
	readonly near: TableId | null;
}

export interface Views {
	/** A store's subscribe: calls `run` with the state now and on every change. */
	subscribe(run: (state: ViewState) => void): () => void;
	readonly state: ViewState;
	/**
	 * From the plaza, opens the table view of `table`, the player sitting down at it, unless
	 * something covers the plaza. Where they watch the game there from the room's audience, they
	 * watch it instead, with no seat.
	 */
	sit(table: TableId): void;
	/**
	 * As a game starts at `table`, or runs there as the player comes into its room, takes the player
	 * there from wherever they look, whatever covers the plaza, to sit in `seat`, by its place among
	 * the table's seats. At that table already, they move to it. A plaza the player hid at a table
	 * stays hidden.
	 */
	seatAt(table: TableId, seat: number): void;
	/**
	 * As a game starts at `table`, or runs there, with the player in the room's audience, or as they
	 * move there, takes them to watch it from wherever they look, whatever covers the plaza, with no
	 * seat: seated, they stand up, and the plaza draws nothing until they go back. A plaza the player
	 * hid at a table stays hidden.
	 */
	watch(table: TableId): void;
	/** The screen's own action (Enter, or A with no control focused): sits at the table near. */
	action(): void;
	/** Back (Escape, B, or the button): from a table, to the plaza, the player standing up. */
	back(): void;
	/**
	 * At a table, hides the plaza, which then draws nothing, or shows it again. Watching from the
	 * audience, it's only kept for later: the plaza draws nothing there.
	 */
	setPlazaHidden(hidden: boolean): void;
	/**
	 * Drives `plaza` from now on, and follows the table the player stands next to and the tables
	 * tapped. Returns the function that lets it go.
	 */
	connect(plaza: Plaza): () => void;
}

const PLAZA: View = { kind: 'plaza' };

/**
 * `covered` says whether something covers the plaza, such as a menu or the entry, which covers it
 * until the player has entered. `seatFor` says the player's seat at a table where a game runs, by
 * its place among the table's seats: elsewhere, they sit at a free one. `watchesAt` says whether the
 * player, in the room's audience, watches the game running at a table: sitting there, they watch it.
 */
export function createViews(
	covered: () => boolean,
	seatFor: (table: TableId) => number | undefined = () => undefined,
	watchesAt: (table: TableId) => boolean = () => false,
): Views {
	let state: ViewState = { view: PLAZA, near: null };
	let plaza: Plaza | undefined;
	const runs = new Set<(state: ViewState) => void>();

	const set = (next: Partial<ViewState>): void => {
		state = { ...state, ...next };
		for (const run of [...runs]) run(state);
	};

	const watch = (table: TableId): void => {
		const { view } = state;
		if (view.kind === 'table' && view.table === table && view.audience) return;
		// Seated as one of the room's members before they moved to the audience.
		if (view.kind === 'table') plaza?.standUp();
		plaza?.stop();
		set({
			view: {
				kind: 'table',
				table,
				plazaHidden: view.kind === 'table' && view.plazaHidden,
				audience: true,
			},
		});
	};

	// Whatever asks, a tap on the 3D plaza, a table's button or the action, so that none of them has
	// to know what covers the plaza, nor count on a covered button being out of reach.
	const sit = (table: TableId): void => {
		if (state.view.kind !== 'plaza' || covered()) return;
		if (watchesAt(table)) {
			watch(table);
			return;
		}
		plaza?.sitAt(table, seatFor(table));
		set({ view: { kind: 'table', table, plazaHidden: false, audience: false } });
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: ViewState): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		sit,
		seatAt(table, seat) {
			const { view } = state;
			const hidden = view.kind === 'table' && view.plazaHidden;
			// One of the room's members again, the plaza draws again, unless they hid it.
			if (view.kind === 'table' && view.audience && !hidden) plaza?.start();
			plaza?.sitAt(table, seat);
			if (view.kind === 'table' && view.table === table && !view.audience) return;
			set({ view: { kind: 'table', table, plazaHidden: hidden, audience: false } });
		},
		watch,
		action() {
			if (state.near !== null) sit(state.near);
		},
		back() {
			const { view } = state;
			if (view.kind !== 'table') return;
			if (view.plazaHidden || view.audience) plaza?.start();
			// From the audience, they never sat.
			if (!view.audience) plaza?.standUp();
			set({ view: PLAZA });
		},
		setPlazaHidden(hidden) {
			const { view } = state;
			if (view.kind !== 'table' || view.plazaHidden === hidden) return;
			// Watching from the audience, the plaza draws nothing whatever the player picks.
			if (!view.audience) {
				if (hidden) plaza?.stop();
				else plaza?.start();
			}
			set({ view: { ...view, plazaHidden: hidden } });
		},
		connect(connected) {
			plaza = connected;
			// A table opened while no plaza was drawn is sat at now, unless the player watches the game
			// there from the audience, where it draws nothing.
			const { view } = state;
			if (view.kind === 'table' && view.audience) {
				connected.stop();
			} else if (view.kind === 'table') {
				connected.sitAt(view.table, seatFor(view.table));
				if (view.plazaHidden) connected.stop();
			}
			const unwatch = connected.watchNearTable((near) => set({ near }));
			const untap = connected.onTableTap(sit);
			return () => {
				unwatch();
				untap();
				if (plaza === connected) plaza = undefined;
				set({ near: null });
			};
		},
	};
}
