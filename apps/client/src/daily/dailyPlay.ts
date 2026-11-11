// One opening of the Daily Trivia's screen, as a store of what it shows: today's start, at once from
// the card's status and then from the server's as it opens; each question, read alone until the
// server's reading time has passed since it came, then its options and its time to answer, both
// counted on the device; the pick, sent once, as its place on screen; no pick as the time runs out,
// sent as none; and the result, which the card then shows, and which renews the session once where
// it raised the player's level. The server decides everything: when the options open, what counts,
// every point. A failure shows as any failed call does, and a day with none says so. Nothing the
// player picks, and nothing the server sends to continue a play, is logged or reported. Once the
// screen closes, nothing it asked for shows, and its clocks stop.
import { describeFailure, type Failure, type Session, type Timers } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import {
	answerDaily,
	isDailyResult,
	startDaily,
	type ApiRequest,
	type ContentLocale,
	type DailyQuestion,
	type DailyResult,
	type DailyStatus,
	type DailyStep,
} from '@partydita/protocol';
import { createStore } from '../gameHost/store';
import type { Step } from '../maintenance';
import { raisedLevel } from '../profile/afterGameNews';
import type { DailyCard, DailyStatusStore } from './dailyStatus';

type Note = Extract<Failure, { kind: 'note' }>;

/** A question on screen. */
export interface DailyAsking {
	readonly kind: 'question';
	readonly question: DailyQuestion;
	/** Its options are open: the server's reading time has passed since it came. */
	readonly open: boolean;
	/** When its time to answer runs out, on the screen's clock. */
	readonly closesAt: number;
	/** The place on screen picked, or null: none yet, or none as the time ran out. */
	readonly picked: number | null;
	/** Answered, or its time ran out: nothing more goes for it. */
	readonly closed: boolean;
}

/** What the screen shows. */
export type DailyShown =
	/** Today's status is on its way, with nothing to show meanwhile. */
	| { readonly kind: 'loading' }
	/** Today's start, with "Play", and whether its start is on its way. */
	| { readonly kind: 'start'; readonly status: DailyStatus; readonly starting: boolean }
	| DailyAsking
	| { readonly kind: 'result'; readonly result: DailyResult }
	/** The server has no Daily Trivia here or today. */
	| { readonly kind: 'off' }
	/** Why the last call failed, with "Try again". */
	| { readonly kind: 'failed'; readonly note: Note };

export interface DailyPlayOptions {
	/** Today's status, which the card shows too: asked as the screen opens and on "Try again". */
	readonly status: Pick<DailyStatusStore, 'state' | 'ask' | 'finished' | 'off'>;
	/** The player's session, which starts and answers, and is renewed after a level up. */
	readonly session: Pick<Session, 'send' | 'renew'>;
	/** The language on screen, which a play's questions come in. */
	readonly lang: () => ContentLocale;
	readonly timers: Timers;
	/** A clock in milliseconds that never goes back, which the timer on screen reads too. */
	readonly now: () => number;
	/** A call met the server's maintenance: its screen's "Try again" runs `step` again. */
	readonly onMaintenance: (step: Step) => void;
}

export interface DailyPlay extends Readable<DailyShown> {
	/** As the screen opens: asks for today's status. */
	open(): void;
	/** "Play": starts today's play, or resumes it. */
	play(): void;
	/** Picks the option at `place` on screen, and says whether it took it: only once, while open. */
	pick(place: number): boolean;
	/** "Try again" after a failure: asks for today's status again. */
	retry(): void;
	/** The screen closed. */
	stop(): void;
}

const LOADING: DailyShown = { kind: 'loading' };
const OFF: DailyShown = { kind: 'off' };
const UNEXPECTED: Note = { kind: 'note', text: 'failure.unexpected', retry: true };

/** What the screen shows as it opens, from what the card knows. */
function shownFirst(card: DailyCard): DailyShown {
	if (card.kind === 'today') return { kind: 'start', status: card.status, starting: false };
	if (card.kind === 'off') return OFF;
	return LOADING;
}

/** Whether something the screen asked for is on its way, which its frame tells screen readers. */
export function waitsOnServer(shown: DailyShown): boolean {
	if (shown.kind === 'loading') return true;
	if (shown.kind === 'start') return shown.starting;
	return shown.kind === 'question' && shown.closed;
}

export function createDailyPlay({
	status,
	session,
	lang,
	timers,
	now,
	onMaintenance,
}: DailyPlayOptions): DailyPlay {
	const shown = createStore<DailyShown>(shownFirst(status.state));
	let stopped = false;
	let clocks: number[] = [];

	const show = (next: DailyShown): void => {
		if (!stopped) shown.set(next);
	};
	const clear = (): void => {
		for (const clock of clocks) timers.clearTimeout(clock);
		clocks = [];
	};
	/** The question on screen, while it's `question`. */
	const asking = (question: DailyQuestion): DailyAsking | undefined => {
		const current = shown.state;
		return current.kind === 'question' && current.question === question ? current : undefined;
	};

	const askStatus = async (): Promise<void> => {
		const asked = await status.ask();
		if (stopped) return;
		const current = shown.state;
		// A play started meanwhile goes on.
		const waiting =
			current.kind === 'loading' ||
			current.kind === 'failed' ||
			(current.kind === 'start' && !current.starting);
		if (!waiting) return;
		if (asked.kind === 'today') show({ kind: 'start', status: asked.status, starting: false });
		else if (asked.kind === 'off') show(OFF);
		// With the card's status on screen, its "Play" still works.
		else if (current.kind === 'start') return;
		else if (asked.kind === 'maintenance') onMaintenance(askStatus);
		else show({ kind: 'failed', note: asked });
	};

	const finish = (result: DailyResult): void => {
		// Even once the screen closed: the play is over, and the card and the session say so.
		status.finished(result);
		// Once for this play, never tried again: a failure leaves the level the session had.
		if (raisedLevel(result.progress)) session.renew().catch(() => {});
		show({ kind: 'result', result });
	};

	const ask = (question: DailyQuestion): void => {
		const arrived = now();
		const open = !(question.opensIn > 0);
		const opensIn = Math.max(0, question.opensIn);
		const closesIn = opensIn + Math.max(0, question.answerMs);
		show({
			kind: 'question',
			question,
			open,
			closesAt: arrived + closesIn,
			picked: null,
			closed: false,
		});
		if (!open) {
			clocks.push(
				timers.setTimeout(() => {
					const current = asking(question);
					if (current) show({ ...current, open: true });
				}, opensIn),
			);
		}
		clocks.push(
			timers.setTimeout(() => {
				const current = asking(question);
				if (current === undefined || current.closed) return;
				const none = answerDaily(question, null);
				if (none === null) return;
				show({ ...current, open: true, closed: true });
				void go(none);
			}, closesIn),
		);
	};

	const next = (step: DailyStep): void => {
		clear();
		if (isDailyResult(step)) finish(step);
		else if (!stopped) ask(step);
	};

	const failed = (error: unknown, codes: readonly string[], again: Step): void => {
		const failure = describeFailure(error, codes);
		if (failure.kind === 'own' && failure.code === 'no_daily') {
			status.off();
			show(OFF);
		} else if (failure.kind === 'maintenance') onMaintenance(again);
		else show({ kind: 'failed', note: failure.kind === 'note' ? failure : UNEXPECTED });
	};

	/** Sends a start or an answer, and shows what comes: again, as is, after maintenance. */
	const go = async (request: ApiRequest<DailyStep, string>): Promise<void> => {
		let step: DailyStep;
		try {
			step = await session.send(request);
		} catch (error) {
			if (!stopped) failed(error, request.errors, () => go(request));
			return;
		}
		if (stopped && !isDailyResult(step)) return;
		next(step);
	};

	return {
		subscribe: (run) => shown.subscribe(run),
		get state() {
			return shown.state;
		},
		open() {
			void askStatus();
		},
		play() {
			const current = shown.state;
			if (current.kind !== 'start' || current.starting) return;
			show({ ...current, starting: true });
			void go(startDaily(lang()));
		},
		pick(place) {
			const current = shown.state;
			if (current.kind !== 'question' || !current.open || current.closed) return false;
			const answer = answerDaily(current.question, place);
			if (answer === null) return false;
			clear();
			show({ ...current, picked: place, closed: true });
			void go(answer);
			return true;
		},
		retry() {
			if (shown.state.kind !== 'failed') return;
			show(LOADING);
			void askStatus();
		},
		stop() {
			stopped = true;
			clear();
		},
	};
}
