// A guest's or the host's connection to an event: a ticket, then the socket, whose view it keeps, and
// back again by itself whenever it drops, but where the server closed it for good. It keeps the
// server's clock, sends the heartbeats, and answers each action with whether the event took it.
import {
	ApiError,
	reconnectDelay,
	type OpenSocket,
	type RoomSocket,
	type Timers,
} from '@partydita/core';
import {
	ACTION_TIMEOUT_MS,
	eventAct,
	eventExitOf,
	eventSocketPath,
	HEARTBEAT_ANSWER_MS,
	HEARTBEAT_INTERVAL_MS,
	OPENING_STEP_MS,
	readEventMessage,
	type EventAction,
	type EventExit,
	type EventMe,
	type EventPerson,
	type EventView,
} from '@partydita/protocol';

/**
 * How it stands: coming in for the first time, in, coming back after a drop, or over, for one of the
 * server's reasons, or since it doesn't take this guest's token or the host's key (`refused`).
 */
export type EventStatus = 'opening' | 'open' | 'reconnecting' | EventExit | 'refused';

export interface EventSnapshot {
	readonly status: EventStatus;
	/** The last view it had, kept while it comes back, or null before the first. */
	readonly view: EventView | null;
	/** A guest's own part: null for the host. */
	readonly me: EventMe | null;
	/** Who is there, for the host alone, in the order they came in. */
	readonly people: readonly EventPerson[];
	/** How many answered the open question, for the host alone. */
	readonly answered: number;
}

/** What came of an action: taken, refused with the event's code, or lost with the connection. */
export type EventActOutcome = 'taken' | 'lost' | { readonly refused: string };

export interface EventConnection {
	/** A store's subscribe: calls `run` with the snapshot, now and on changes. */
	subscribe(run: (snapshot: EventSnapshot) => void): () => void;
	/** The server's time now, in ms, or null before it said it. */
	now(): number | null;
	act(action: EventAction): Promise<EventActOutcome>;
	/** Asks whether the socket is still there, as when the page shows again. */
	check(): void;
	/** Opens it again after it ended, or without waiting for the next try. */
	reopen(): void;
	close(): void;
}

export interface EventConnectionOptions {
	readonly code: string;
	/** A new ticket: rejects with an ApiError where the server refuses it. */
	readonly ticket: () => Promise<string>;
	readonly open: OpenSocket;
	readonly timers: Timers;
	readonly random: () => number;
	/** The device's clock, in ms. */
	readonly clock: () => number;
}

const HEARTBEAT = '{"t":"hb"}';

/** What a refused ticket means, or null for one to ask for again: the network, or a busy server. */
function endOf(error: unknown): EventStatus | null {
	if (!(error instanceof ApiError)) return null;
	switch (error.code) {
		case 'unauthorized':
		case 'bad_key':
			return 'refused';
		case 'event_not_found':
			return 'gone';
		default:
			return null;
	}
}

export function createEventConnection({
	code,
	ticket,
	open,
	timers,
	random,
	clock,
}: EventConnectionOptions): EventConnection {
	let snapshot: EventSnapshot = {
		status: 'opening',
		view: null,
		me: null,
		people: [],
		answered: 0,
	};
	const runs = new Set<(snapshot: EventSnapshot) => void>();
	const waiting = new Map<string, (outcome: EventActOutcome) => void>();
	let socket: RoomSocket | null = null;
	let welcomed = false;
	// Each opening's own number: what a socket or a ticket of an earlier one says is over.
	let opening = 0;
	let failures = 0;
	let acts = 0;
	// Everyone seen here, by when they first were: the server lists who is there in no order.
	const arrivals = new Map<string, number>();
	// How far the server's clock is ahead of the device's. A message takes time to come, so of all of
	// them the one that says most is the closest.
	let ahead: number | null = null;
	let retryTimer: number | undefined;
	let stepTimer: number | undefined;
	let beatTimer: number | undefined;
	let answerTimer: number | undefined;

	const tell = (change: Partial<EventSnapshot>): void => {
		snapshot = { ...snapshot, ...change };
		for (const run of [...runs]) run(snapshot);
	};

	const stopTimers = (): void => {
		for (const timer of [retryTimer, stepTimer, beatTimer, answerTimer]) {
			if (timer !== undefined) timers.clearTimeout(timer);
		}
		retryTimer = stepTimer = beatTimer = answerTimer = undefined;
	};

	/** Lets go of the socket and of everything that waited on it. */
	const leave = (closeCode?: number): void => {
		opening += 1;
		stopTimers();
		socket?.close(closeCode);
		socket = null;
		welcomed = false;
		for (const settle of [...waiting.values()]) settle('lost');
		waiting.clear();
	};

	const end = (status: EventStatus): void => {
		leave();
		tell({ status });
	};

	const tryAgain = (): void => {
		leave();
		tell({ status: snapshot.view === null ? 'opening' : 'reconnecting' });
		retryTimer = timers.setTimeout(start, reconnectDelay(failures, random));
		failures += 1;
	};

	/** A beat, and the socket is dead unless something comes back in time. */
	const beat = (): void => {
		if (!welcomed || socket === null) return;
		socket.send(HEARTBEAT);
		if (answerTimer === undefined) {
			answerTimer = timers.setTimeout(tryAgain, HEARTBEAT_ANSWER_MS);
		}
		if (beatTimer !== undefined) timers.clearTimeout(beatTimer);
		beatTimer = timers.setTimeout(beat, HEARTBEAT_INTERVAL_MS);
	};

	const hear = (text: string): void => {
		if (answerTimer !== undefined) timers.clearTimeout(answerTimer);
		answerTimer = undefined;
		const message = readEventMessage(text);
		if (message === null) return;
		switch (message.t) {
			case 'welcome':
			case 'state': {
				const said = message.serverTime - clock();
				ahead = ahead === null ? said : Math.max(ahead, said);
				if (message.t === 'welcome') {
					welcomed = true;
					failures = 0;
					if (stepTimer !== undefined) timers.clearTimeout(stepTimer);
					stepTimer = undefined;
					beatTimer = timers.setTimeout(beat, HEARTBEAT_INTERVAL_MS);
				}
				const { view } = message;
				// How many answered is the open question's own.
				const same = view.phase === 'question' && view.index === snapshot.view?.index;
				tell({
					status: 'open',
					view,
					me: message.me ?? null,
					...(same ? {} : { answered: 0 }),
				});
				break;
			}
			case 'people': {
				for (const { id } of message.people) {
					if (!arrivals.has(id)) arrivals.set(id, arrivals.size);
				}
				const since = ({ id }: EventPerson): number => arrivals.get(id) ?? 0;
				tell({ people: [...message.people].sort((a, b) => since(a) - since(b)) });
				break;
			}
			case 'answered':
				if (message.index === snapshot.view?.index) tell({ answered: message.count });
				break;
			case 'ack':
				waiting.get(message.cid)?.('taken');
				break;
			case 'err':
				waiting.get(message.cid)?.({ refused: message.code });
				break;
			case 'hb_ack':
		}
	};

	async function start(): Promise<void> {
		leave();
		const mine = opening;
		stepTimer = timers.setTimeout(tryAgain, OPENING_STEP_MS);
		let given: string;
		try {
			given = await ticket();
		} catch (error) {
			if (mine !== opening) return;
			const over = endOf(error);
			if (over === null) tryAgain();
			else end(over);
			return;
		}
		if (mine !== opening) return;
		if (stepTimer !== undefined) timers.clearTimeout(stepTimer);
		stepTimer = timers.setTimeout(tryAgain, OPENING_STEP_MS);
		try {
			socket = open(eventSocketPath(code, given), {
				open() {},
				message(text) {
					if (mine !== opening) return;
					try {
						hear(text);
					} catch {
						// A message this app can't read: asking again brings the event as it stands.
						tryAgain();
					}
				},
				close(closeCode, reason) {
					if (mine !== opening) return;
					socket = null;
					const exit = eventExitOf(closeCode, reason);
					if (exit === null) tryAgain();
					else end(exit);
				},
			});
		} catch {
			tryAgain();
		}
	}

	void start();

	return {
		subscribe(run) {
			const entry = (value: EventSnapshot): void => run(value);
			runs.add(entry);
			entry(snapshot);
			return () => {
				runs.delete(entry);
			};
		},
		now: () => (ahead === null ? null : clock() + ahead),
		act(action) {
			if (!welcomed || socket === null) return Promise.resolve('lost');
			acts += 1;
			const cid = String(acts);
			const sent = socket;
			return new Promise((resolve) => {
				const timer = timers.setTimeout(() => {
					waiting.delete(cid);
					resolve('lost');
					beat();
				}, ACTION_TIMEOUT_MS);
				waiting.set(cid, (outcome) => {
					timers.clearTimeout(timer);
					waiting.delete(cid);
					resolve(outcome);
				});
				sent.send(eventAct(cid, action));
			});
		},
		check: beat,
		reopen() {
			failures = 0;
			tell({ status: snapshot.view === null ? 'opening' : 'reconnecting' });
			void start();
		},
		close() {
			leave(1000);
			runs.clear();
		},
	};
}
