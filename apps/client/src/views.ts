// What the player looks at: the plaza, or a table with the plaza shown as a strip above it or
// hidden, and the moves between them, passed on to the plaza while one is drawn. No table opens
// while something covers the plaza.
import type { Plaza, TableId } from '@partydita/plaza';

export type View =
	| { readonly kind: 'plaza' }
	| { readonly kind: 'table'; readonly table: TableId; readonly plazaHidden: boolean };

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
	 * something covers the plaza.
	 */
	sit(table: TableId): void;
	/** The screen's own action (Enter, or A with no control focused): sits at the table near. */
	action(): void;
	/** Back (Escape, B, or the button): from a table, to the plaza, the player standing up. */
	back(): void;
	/** At a table, hides the plaza, which then draws nothing, or shows it again. */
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
 * until the player has entered.
 */
export function createViews(covered: () => boolean): Views {
	let state: ViewState = { view: PLAZA, near: null };
	let plaza: Plaza | undefined;
	const runs = new Set<(state: ViewState) => void>();

	const set = (next: Partial<ViewState>): void => {
		state = { ...state, ...next };
		for (const run of [...runs]) run(state);
	};

	// Whatever asks, a tap on the 3D plaza, a table's button or the action, so that none of them has
	// to know what covers the plaza, nor count on a covered button being out of reach.
	const sit = (table: TableId): void => {
		if (state.view.kind !== 'plaza' || covered()) return;
		plaza?.sitAt(table);
		set({ view: { kind: 'table', table, plazaHidden: false } });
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
		action() {
			if (state.near !== null) sit(state.near);
		},
		back() {
			const { view } = state;
			if (view.kind !== 'table') return;
			if (view.plazaHidden) plaza?.start();
			plaza?.standUp();
			set({ view: PLAZA });
		},
		setPlazaHidden(hidden) {
			const { view } = state;
			if (view.kind !== 'table' || view.plazaHidden === hidden) return;
			if (hidden) plaza?.stop();
			else plaza?.start();
			set({ view: { ...view, plazaHidden: hidden } });
		},
		connect(connected) {
			plaza = connected;
			// A table opened while no plaza was drawn is sat at now.
			const { view } = state;
			if (view.kind === 'table') {
				connected.sitAt(view.table);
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
