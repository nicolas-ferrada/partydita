// Whether a step met the server's maintenance, as a store, and the steps that the maintenance
// screen's "Try again" repeats. Nothing here retries by itself: a step runs again only on a press.

/**
 * A step that calls the server, such as a sign-in, which "Try again" runs again as a whole. It
 * shows its own failures, and reports maintenance again if it meets it again.
 */
export type Step = () => unknown;

export interface MaintenanceState {
	/** Whether the maintenance screen shows: a step met maintenance, or one is being tried again. */
	readonly shown: boolean;
	/** Whether "Try again" is running the steps that met it, and a press waits for them. */
	readonly trying: boolean;
}

export interface Maintenance {
	/** A store's subscribe: calls `run` with the state now and on every change. */
	subscribe(run: (state: MaintenanceState) => void): () => void;
	readonly state: MaintenanceState;
	/** A step met maintenance: the screen shows, and its "Try again" runs `step` again. */
	report(step: Step): void;
	/**
	 * "Try again": runs each step that met maintenance again, once, and settles once they all have,
	 * rejecting as the first step that threw. The screen stays while they run, and goes unless one
	 * meets it again. A press while they run, or with none to run, does nothing.
	 */
	retry(): Promise<void>;
}

export function createMaintenance(): Maintenance {
	// A set, so that a step reported twice before a press runs once.
	const steps = new Set<Step>();
	let trying = false;
	let state: MaintenanceState = { shown: false, trying: false };
	const runs = new Set<(state: MaintenanceState) => void>();

	const update = (): void => {
		const shown = trying || steps.size > 0;
		if (shown === state.shown && trying === state.trying) return;
		state = { shown, trying };
		for (const run of [...runs]) run(state);
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: MaintenanceState): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		report(step) {
			steps.add(step);
			update();
		},
		async retry() {
			if (trying || steps.size === 0) return;
			const tried = [...steps];
			steps.clear();
			trying = true;
			update();
			const results = await Promise.allSettled(tried.map(async (step) => step()));
			trying = false;
			update();
			// A step shows its own failures, so one that throws is a bug: it goes on to the error
			// reports rather than vanish here.
			for (const result of results) if (result.status === 'rejected') throw result.reason;
		},
	};
}
