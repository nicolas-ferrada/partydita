// Reporting a revealed question, as the production client's flag does, with its reasons opening in
// place under the flag rather than over the screen: a press opens them, and a second press, Back or
// the next question closes them, sending nothing. Only a pick sends, through the screen's asks, which
// say why one was refused or got no answer; the report goes without the step, since its question's
// index guards it in any phase. Once the room takes it, its question is thanked for as long as the
// game's screen lasts, "Try again" included.
import type { ActionOutcome, GameContext } from '@partydita/game-kit';
import { quizReport, type Action, type QuizReportReason } from '@partydita/protocol';

/** Where the reasons show: under the flag of the question `index`, on the screen `at`. */
export interface OpenReasons {
	/** The screen they opened on, as the phase and the question name it (`enterOf`). */
	readonly at: string;
	readonly index: number;
}

/** A snapshot, replaced whole by the next one. */
export interface ReportsState {
	readonly open: OpenReasons | null;
	/** The questions whose report the room took, in the order it took them. */
	readonly taken: readonly number[];
}

/** The question whose reasons show on the screen `at`: none once the screen moved on. */
export function openOn(state: ReportsState, at: string): number | null {
	return state.open?.at === at ? state.open.index : null;
}

export interface Reports {
	/** A store's subscribe: calls `run` with the state now and on every change. */
	subscribe(run: (state: ReportsState) => void): () => void;
	readonly state: ReportsState;
	/**
	 * The room's `act`, which the screen's asks send every action through, so that the room's
	 * answer to a report is heard, after "Try again" too. Any other action's goes by as it is.
	 */
	readonly act: GameContext['act'];
	/**
	 * A press on the flag of the question `index`, on the screen `at`: its reasons open, those of
	 * another flag closing, or close on a second press. A question already thanked opens nothing.
	 */
	press(at: string, index: number): void;
	/** The reasons close, sending nothing. */
	close(): void;
	/**
	 * The player picks `reason` from the reasons open on the screen `at`: they close, and this gives
	 * the report to send. Null where none are open there.
	 */
	pick(at: string, reason: QuizReportReason): Action<string> | null;
}

/** What a phase's flags read and do, on the screen they show on, as the game's root hands it down. */
export interface Reporting {
	/** The question whose reasons show, or null. */
	readonly open: number | null;
	/** The questions whose report the room took. */
	readonly taken: readonly number[];
	/** No report can go now: one is on its way, or the room opens again. */
	readonly busy: boolean;
	/** A press on the flag of the question `index`. */
	press(index: number): void;
	/** The reasons close, sending nothing. */
	close(): void;
	/** The player picks `reason` from the reasons open, which sends the report. */
	pick(reason: QuizReportReason): void;
}

/** The reports of a game's screen, over the room's `act`. */
export function createReports(act: GameContext['act']): Reports {
	let state: ReportsState = { open: null, taken: [] };
	const runs = new Set<(state: ReportsState) => void>();
	// The reports picked, by the question each reports, so that the room's answer to one is heard.
	const picked = new WeakMap<Action<string>, number>();

	const set = (change: Partial<ReportsState>): void => {
		state = { ...state, ...change };
		for (const run of [...runs]) run(state);
	};

	/** What the room answered `index`'s report, heard, and how to try once more where it didn't. */
	const heard = async (index: number, answer: Promise<ActionOutcome>): Promise<ActionOutcome> => {
		const outcome = await answer;
		if (outcome.ok) {
			if (!state.taken.includes(index)) set({ taken: [...state.taken, index] });
			return outcome;
		}
		if (outcome.why === 'refused') return outcome;
		return { ...outcome, retry: () => heard(index, outcome.retry()) };
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (now: ReportsState): void => run(now);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		act(action, options) {
			const index = picked.get(action);
			const answer = act(action, options);
			return index === undefined ? answer : heard(index, answer);
		},
		press(at, index) {
			if (openOn(state, at) === index) set({ open: null });
			else if (!state.taken.includes(index)) set({ open: { at, index } });
		},
		close() {
			if (state.open !== null) set({ open: null });
		},
		pick(at, reason) {
			const index = openOn(state, at);
			if (index === null) return null;
			set({ open: null });
			const report = quizReport(index, reason);
			picked.set(report, index);
			return report;
		},
	};
}
