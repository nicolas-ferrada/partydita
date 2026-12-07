// One opening of the Daily Trivia's screen, as a store of what it shows: where today's play stands,
// at once from the card's status and then from the server's as it opens: its start, a play left
// halfway with "Continue", or a finished one's result; the start, with the Activity's instance where
// the app runs in one, and none where the screen closed before it went; each question, read alone
// until the server's reading time has passed since it came, then its options and its time to
// answer, both counted on the device; the pick, sent once, as its place on screen; no pick as the
// time runs out, sent as none; and the result, which the card then shows, which renews the session
// once where it raised the player's level, and which the account's shop is told of, for the coins
// it gave. The server decides everything: when the options open, what counts, every point. A play
// finished or moved on elsewhere shows what the server says of it now, and a finished one never
// offers another start. A failure shows as any failed call does, and a day with none says so.
// Nothing the player picks, and nothing the server sends to continue a play, is logged or reported.
// Once the screen closes, nothing it asked for shows, and its clocks stop; a play it leaves halfway
// has the card ask where it stands.
import { describeFailure, type Failure, type Session, type Timers } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import {
	answerDaily,
	isDailyResult,
	startDaily,
	type ApiRequest,
	type DailyLocale,
	type DailyQuestion,
	type DailyResult,
	type DailyStatus,
	type DailyStep,
} from '@partydita/protocol';
import { createStore } from '../gameHost/store';
import type { GestureShop } from '../gestureShop';
import type { Step } from '../maintenance';
import { raisedLevel } from '../profile/afterGameNews';
import type { ActivityInstance } from './activityInstance';
import {
	isFinished,
	type DailyCard,
	type DailyStatusStore,
	type PlayedStatus,
} from './dailyStatus';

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
	/**
	 * Today's start, with "Play", or a play left halfway, with "Continue", and whether its start is
	 * on its way.
	 */
	| { readonly kind: 'start'; readonly status: DailyStatus; readonly starting: boolean }
	| DailyAsking
	/** The play just finished, with what it gave. */
	| { readonly kind: 'result'; readonly result: DailyResult }
	/** Today's play, finished before, as today's status says it. */
	| { readonly kind: 'played'; readonly status: PlayedStatus }
	/** The server said today's play is finished, though today's status didn't say so yet. */
	| { readonly kind: 'over' }
	/** The server has no Daily Trivia here or today. */
	| { readonly kind: 'off' }
	/** Why the last call failed, with "Try again". */
	| { readonly kind: 'failed'; readonly note: Note };

export interface DailyPlayOptions {
	/** Today's status, which the card shows too: asked as the screen opens and on "Try again". */
	readonly status: Pick<DailyStatusStore, 'state' | 'ask' | 'finished' | 'off'>;
	/** The player's session, which starts and answers, and is renewed after a level up. */
	readonly session: Pick<Session, 'send' | 'renew'>;
	/** The account's shop, told what a finished play gave the player, for the coins it gave. */
	readonly shop: Pick<GestureShop, 'earned'>;
	/**
	 * The Daily Trivia's language for the one on screen (`dailyLocale`), which a play's questions
	 * come in.
	 */
	readonly lang: () => DailyLocale;
	/**
	 * The Activity's instance the app runs in, which every start sends there, for the server to count
	 * the play in its server's channel: none elsewhere.
	 */
	readonly instance: ActivityInstance;
	readonly timers: Timers;
	/** A clock in milliseconds that never goes back, which the timer on screen reads too. */
	readonly now: () => number;
	/** A call met the server's maintenance: its screen's "Try again" runs `step` again. */
	readonly onMaintenance: (step: Step) => void;
	/** The server asked for the current terms, which "Before you play" asks the player for. */
	readonly onTerms: () => void;
}

export interface DailyPlay extends Readable<DailyShown> {
	/** As the screen opens: asks for today's status. */
	open(): void;
	/** "Play", or "Continue": starts today's play, or resumes it. */
	play(): void;
	/** Picks the option at `place` on screen, and says whether it took it: only once, while open. */
	pick(place: number): boolean;
	/** "Try again" after a failure: asks for today's status again. */
	retry(): void;
	/** The screen closed. */
	stop(): void;
}

const LOADING: DailyShown = { kind: 'loading' };
const OVER: DailyShown = { kind: 'over' };
const OFF: DailyShown = { kind: 'off' };
const UNEXPECTED: Note = { kind: 'note', text: 'failure.unexpected', retry: true };

/**
 * What today's status shows: its result where today's play is finished, and otherwise its start,
 * but "already played" where the server said that day's play is finished (`over`).
 */
function shownOf(status: DailyStatus, over?: number): DailyShown {
	if (isFinished(status)) return { kind: 'played', status };
	if (status.day === over) return OVER;
	return { kind: 'start', status, starting: false };
}

/** What the screen shows as it opens, from what the card knows. */
function shownFirst(card: DailyCard): DailyShown {
	if (card.kind === 'today') return shownOf(card.status);
	if (card.kind === 'off') return OFF;
	return LOADING;
}

/** Whether something the screen asked for is on its way, which its frame tells screen readers. */
export function waitsOnServer(shown: DailyShown): boolean {
	if (shown.kind === 'loading') return true;
	if (shown.kind === 'start') return shown.starting;
	return shown.kind === 'question' && shown.closed;
}

/**
 * Whether leaving now would cost a question: one is on screen, or on its way after "Play", and on
 * coming back it counts as wrong.
 */
export function costsAQuestion(shown: DailyShown): boolean {
	return shown.kind === 'question' || (shown.kind === 'start' && shown.starting);
}

export function createDailyPlay({
	status,
	session,
	shop,
	lang,
	instance,
	timers,
	now,
	onMaintenance,
	onTerms,
}: DailyPlayOptions): DailyPlay {
	const shown = createStore<DailyShown>(shownFirst(status.state));
	let stopped = false;
	let clocks: number[] = [];
	// The day of the play this opening started or resumed, until its result comes.
	let playing: number | undefined;
	// The day the server said today's play is finished.
	let over: number | undefined;
	// A start or an answer on its way.
	let sending = false;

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
			current.kind === 'played' ||
			(current.kind === 'start' && !current.starting);
		if (!waiting) return;
		if (asked.kind === 'today') show(shownOf(asked.status, over));
		else if (asked.kind === 'off') show(OFF);
		// With the card's status on screen, its start still works, and its result still shows.
		else if (current.kind === 'start' || current.kind === 'played') return;
		else if (asked.kind === 'maintenance') onMaintenance(askStatus);
		else show({ kind: 'failed', note: asked });
	};

	/** What the server says of today's play now, after it said the play moved on without this one. */
	const askAgain = (): void => {
		show(LOADING);
		void askStatus();
	};

	/** The screen closed on a play left halfway: the card asks where it stands, once. */
	const left = (): void => {
		if (playing === undefined) return;
		playing = undefined;
		void status.ask();
	};

	const finish = (result: DailyResult): void => {
		playing = undefined;
		// Even once the screen closed: the play is over, and the card and the session say so.
		status.finished(result);
		// Once for this play, never tried again: a failure leaves the level the session had.
		if (raisedLevel(result.progress)) session.renew().catch(() => {});
		shop.earned(result.progress);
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
		if (failure.kind === 'maintenance') onMaintenance(again);
		else if (failure.kind === 'note') show({ kind: 'failed', note: failure });
		else if (failure.code === 'no_daily') {
			status.off();
			show(OFF);
		} else if (failure.code === 'already_played') {
			// Finished elsewhere: its result, and never another start for that day.
			over = playing;
			playing = undefined;
			askAgain();
		}
		// Moved on elsewhere, or sent twice: where it stands, which "Continue" resumes.
		else if (failure.code === 'stale_state') askAgain();
		else if (failure.code === 'consent_required') {
			playing = undefined;
			onTerms();
		}
		// The account no longer exists: the session forgets it, and the screen closes.
		else if (failure.code === 'session_revoked') playing = undefined;
		else show({ kind: 'failed', note: UNEXPECTED });
	};

	/** Sends a start or an answer, and shows what comes: again, as is, after maintenance. */
	const go = async (request: ApiRequest<DailyStep, string>): Promise<void> => {
		sending = true;
		let step: DailyStep;
		try {
			step = await session.send(request);
		} catch (error) {
			sending = false;
			if (stopped) left();
			else failed(error, request.errors, () => go(request));
			return;
		}
		sending = false;
		if (stopped && !isDailyResult(step)) left();
		else next(step);
	};

	/**
	 * Starts or resumes today's play in the language on screen as "Play" was pressed, with the
	 * Activity's instance where the app runs in one. Where the screen closed before the instance
	 * came, nothing goes: the play isn't taken, and the card has nothing new to ask about.
	 */
	const start = async (): Promise<void> => {
		const asked = lang();
		sending = true;
		const instanceId = await instance();
		if (stopped) {
			sending = false;
			playing = undefined;
			return;
		}
		await go(startDaily(asked, instanceId));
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
			playing = current.status.day;
			show({ ...current, starting: true });
			void start();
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
			askAgain();
		},
		stop() {
			stopped = true;
			clear();
			// A start or an answer on its way says where the play stands once it's back.
			if (!sending) left();
		},
	};
}
