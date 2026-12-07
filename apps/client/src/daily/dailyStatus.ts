// Today's Daily Trivia as the player stands in it, which its card and its screen show: asked once
// the player may play, and again as the screen asks, never on a timer, naming the Discord server's
// channel the Activity runs in, where it runs in one; forgotten as the player can no longer play,
// so that a late answer for a session that went shows nothing. A finished play tells it at once,
// with no call, and the server saying there's none hides it. A failure leaves it as it was. Nothing
// of it is logged or reported.
import { describeFailure, type Session } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import {
	DAILY_QUESTIONS,
	DAILY_STATUS_ERROR_CODES,
	getDailyStatus,
	type ActivityChannel,
	type DailyLocale,
	type DailyPlayed,
	type DailyResult,
	type DailyStatus,
} from '@partydita/protocol';
import type { Failed } from '../account';
import { createStore } from '../gameHost/store';
import type { ReadyToPlay } from '../readyToPlay';

/** Where today's Daily Trivia stands, for its card. */
export type DailyCard =
	/** Not known: not asked yet, or the player may not play now. */
	| { readonly kind: 'unknown' }
	/** The server has none here or today: no card. */
	| { readonly kind: 'off' }
	| { readonly kind: 'today'; readonly status: DailyStatus };

/** How an ask for today's status went. */
export type DailyAsked =
	| { readonly kind: 'today'; readonly status: DailyStatus }
	| { readonly kind: 'off' }
	/** It failed: the store stays as it was, for the screen that asked to say why. */
	| Exclude<Failed, { kind: 'signedOut' }>;

export interface DailyStatusStore extends Readable<DailyCard> {
	/** Asks for today's status, as the screen opens: what it says shows, and the ask settles with it. */
	ask(): Promise<DailyAsked>;
	/** Today's play finished: the card shows it at once, with no call. */
	finished(result: DailyResult): void;
	/** The server said there's no Daily Trivia: no card. */
	off(): void;
}

export interface DailyStatusOptions {
	readonly session: Pick<Session, 'send'>;
	/** Whether the player may play: signed in, with the current terms. */
	readonly ready: Pick<ReadyToPlay, 'subscribe'>;
	/**
	 * The Daily Trivia's language for the one on screen (`dailyLocale`), which its categories come
	 * in.
	 */
	readonly lang: () => DailyLocale;
	/**
	 * The Discord server's channel the Activity runs in, where it runs in one, for the server to say
	 * whether it's that server's Daily Trivia channel.
	 */
	readonly channel: ActivityChannel | undefined;
}

const UNKNOWN: DailyCard = { kind: 'unknown' };
const OFF: DailyCard = { kind: 'off' };

/** For as long as the page lives. */
export function createDailyStatus({
	session,
	ready,
	lang,
	channel,
}: DailyStatusOptions): DailyStatusStore {
	const card = createStore<DailyCard>(UNKNOWN);
	let may = false;
	// Each ask's number: only the latest one's answer shows, and none once the player can't play.
	let asked = 0;

	const ask = async (): Promise<DailyAsked> => {
		const mine = (asked += 1);
		const current = (): boolean => mine === asked && may;
		try {
			const status = await session.send(getDailyStatus(lang(), channel));
			if (current()) card.set({ kind: 'today', status });
			return { kind: 'today', status };
		} catch (error) {
			const failure = describeFailure(error, DAILY_STATUS_ERROR_CODES);
			if (failure.kind === 'own') {
				if (current()) card.set(OFF);
				return { kind: 'off' };
			}
			return failure;
		}
	};

	ready.subscribe((now) => {
		may = now;
		if (now) {
			void ask();
			return;
		}
		asked += 1;
		card.set(UNKNOWN);
	});

	return {
		subscribe: (run) => card.subscribe(run),
		get state() {
			return card.state;
		},
		ask,
		finished(result) {
			if (!may) return;
			// An ask on its way may have left before the play finished: what it says is older.
			asked += 1;
			card.set({ kind: 'today', status: statusAfter(result) });
		},
		off() {
			if (!may) return;
			asked += 1;
			card.set(OFF);
		},
	};
}

/** Today's status as a finished play leaves it, as the server would answer it then. */
export function statusAfter(result: DailyResult): PlayedStatus {
	return {
		day: result.day,
		endsAt: result.endsAt,
		played: {
			mask: result.mask,
			hits: result.hits,
			score: result.score,
			streak: result.streak,
			step: result.results.length,
			questions: result.results.map(({ cat, catName, text, options, correct }) => ({
				cat,
				catName,
				text,
				answer: options[correct] ?? '',
			})),
		},
		streak: result.streak,
		stats: result.stats,
	};
}

/** Today's status once the player has started today's play. */
export type PlayedStatus = DailyStatus & { readonly played: DailyPlayed };

/** Whether today's play is finished: every question of it closed. */
export function isFinished(status: DailyStatus): status is PlayedStatus {
	return status.played !== null && status.played.step >= DAILY_QUESTIONS;
}

/** Whether the question at `index`, from 0, was right, as a play's mask of right answers says. */
export function rightAt(mask: number, index: number): boolean {
	// The mask's bits read one by one: no more than the day's few questions.
	return Math.floor(mask / 2 ** index) % 2 === 1;
}
