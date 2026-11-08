import { createApiClient, describeFailure, type Fetch } from '@partydita/core';
import {
	GENERIC_ERROR_CODES,
	GUEST_ERROR_CODES,
	signInAsGuest,
	type GenericErrorCode,
} from '@partydita/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMaintenance, type Maintenance, type MaintenanceState } from './maintenance';

const HIDDEN: MaintenanceState = { shown: false, trying: false };
const SHOWN: MaintenanceState = { shown: true, trying: false };
const TRYING: MaintenanceState = { shown: true, trying: true };

/** A long while, in which nothing must happen without a press. */
const HOUR = 60 * 60 * 1000;

function deferred() {
	let resolve: () => void = () => {};
	const promise = new Promise<void>((settle) => {
		resolve = settle;
	});
	return { promise, resolve };
}

/** The maintenance store and every state it tells. */
function setup() {
	const maintenance = createMaintenance();
	const states: MaintenanceState[] = [];
	maintenance.subscribe((state) => states.push(state));
	return { maintenance, states };
}

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

describe('createMaintenance', () => {
	it('starts hidden, and shows once a step meets maintenance, without running it', async () => {
		const { maintenance, states } = setup();
		const step = vi.fn();
		maintenance.report(step);
		await vi.advanceTimersByTimeAsync(HOUR);
		expect(states).toEqual([HIDDEN, SHOWN]);
		expect(maintenance.state).toEqual(SHOWN);
		expect(step).not.toHaveBeenCalled();
	});

	it('runs each step that met it again, once per press, and goes once none meets it again', async () => {
		const { maintenance, states } = setup();
		const signIn = vi.fn();
		const loadAccount = vi.fn(async () => {});
		maintenance.report(signIn);
		maintenance.report(loadAccount);
		// The same step, met again before a press, still runs once.
		maintenance.report(signIn);
		await maintenance.retry();
		expect(signIn).toHaveBeenCalledOnce();
		expect(loadAccount).toHaveBeenCalledOnce();
		expect(states).toEqual([HIDDEN, SHOWN, TRYING, HIDDEN]);
	});

	it('stays, for the next press, while a step meets it again', async () => {
		const { maintenance, states } = setup();
		const step = vi.fn(() => maintenance.report(step));
		maintenance.report(step);
		await maintenance.retry();
		expect(states).toEqual([HIDDEN, SHOWN, TRYING, SHOWN]);
		await vi.advanceTimersByTimeAsync(HOUR);
		expect(step).toHaveBeenCalledOnce();
		await maintenance.retry();
		expect(step).toHaveBeenCalledTimes(2);
	});

	it('does nothing on a press while the steps run, or with none to run', async () => {
		const { maintenance, states } = setup();
		await maintenance.retry();
		expect(states).toEqual([HIDDEN]);
		const answer = deferred();
		const step = vi.fn(() => answer.promise);
		maintenance.report(step);
		const pressed = maintenance.retry();
		await maintenance.retry();
		await maintenance.retry();
		expect(maintenance.state).toEqual(TRYING);
		answer.resolve();
		await pressed;
		expect(step).toHaveBeenCalledOnce();
		expect(maintenance.state).toEqual(HIDDEN);
	});

	it('does nothing on a press while a step that met it again still runs', async () => {
		const { maintenance, states } = setup();
		const answer = deferred();
		const step = vi.fn(async () => {
			maintenance.report(step);
			await answer.promise;
		});
		maintenance.report(step);
		const pressed = maintenance.retry();
		await maintenance.retry();
		expect(step).toHaveBeenCalledOnce();
		answer.resolve();
		await pressed;
		expect(states).toEqual([HIDDEN, SHOWN, TRYING, SHOWN]);
	});

	it('rejects as a step that threw once every step has settled, and the screen goes', async () => {
		const { maintenance } = setup();
		const bug = new TypeError('a bug in a step');
		const slow = deferred();
		const other = vi.fn(() => slow.promise);
		maintenance.report(() => {
			throw bug;
		});
		maintenance.report(other);
		const pressed = maintenance.retry();
		let settled = false;
		void pressed.catch(() => (settled = true));
		await vi.advanceTimersByTimeAsync(0);
		expect(settled).toBe(false);
		slow.resolve();
		await expect(pressed).rejects.toBe(bug);
		expect(other).toHaveBeenCalledOnce();
		expect(maintenance.state).toEqual(HIDDEN);
	});

	it('stops telling a subscriber that unsubscribed', () => {
		const maintenance = createMaintenance();
		const states: MaintenanceState[] = [];
		const stop = maintenance.subscribe((state) => states.push(state));
		stop();
		maintenance.report(() => {});
		expect(states).toEqual([HIDDEN]);
	});
});

describe('a step that calls the server and fails', () => {
	/** How the server answers a call. One that throws stands for a network failure. */
	type Answer = () => { readonly status: number; readonly body: unknown };

	/** A server that answers each call with the next of `answers`, counting the calls. */
	function server(...answers: Answer[]) {
		let calls = 0;
		const fetch: Fetch = async () => {
			const answer = answers[calls] ?? answers[answers.length - 1];
			calls += 1;
			const { status, body } = answer?.() ?? { status: 599, body: {} };
			return { status, text: async () => JSON.stringify(body) };
		};
		return { api: createApiClient(fetch), calls: () => calls };
	}

	const failed =
		(status: number, error: string): Answer =>
		() => ({ status, body: { error } });
	const offline: Answer = () => {
		throw new TypeError('Failed to fetch');
	};
	const signedIn = () => ({
		status: 200,
		body: {
			session: 'a.session.token',
			user: { id: 'an-id', name: 'Luna', kind: 'guest', avatar: null, character: null, level: 1 },
		},
	});

	/** Entering as a guest, as a screen does it: maintenance goes to the store, the rest to a note. */
	function guestEntry(api: ReturnType<typeof createApiClient>, maintenance: Maintenance) {
		const shown: string[] = [];
		const enter = async (): Promise<void> => {
			try {
				await api.send(signInAsGuest('Luna'));
				shown.push('entered');
			} catch (error) {
				const failure = describeFailure(error, GUEST_ERROR_CODES);
				if (failure.kind === 'maintenance') maintenance.report(enter);
				else shown.push(failure.kind === 'note' ? failure.text : failure.code);
			}
		};
		return { enter, shown };
	}

	const STATUS: Readonly<Record<GenericErrorCode, number>> = {
		bad_json: 400,
		unauthorized: 401,
		not_found: 404,
		too_large: 413,
		internal: 500,
		maintenance: 503,
	};

	const GENERIC: readonly (readonly [string, Answer])[] = [
		...GENERIC_ERROR_CODES.map((code) => [code, failed(STATUS[code], code)] as const),
		['too_many_logins', failed(429, 'too_many_logins')],
		['a network failure', offline],
		['an answer off the API’s shape', () => ({ status: 200, body: { session: 42 } })],
	];

	it.each(GENERIC)(
		'calls the server once on %s, and never again without a press',
		async (_, answer) => {
			const { api, calls } = server(answer);
			const maintenance = createMaintenance();
			const { enter } = guestEntry(api, maintenance);
			await enter();
			await vi.advanceTimersByTimeAsync(HOUR);
			expect(calls()).toBe(1);
		},
	);

	it('shows the maintenance screen, and calls again once per press of "Try again"', async () => {
		const { api, calls } = server(failed(503, 'maintenance'), failed(503, 'maintenance'), signedIn);
		const maintenance = createMaintenance();
		const { enter, shown } = guestEntry(api, maintenance);
		await enter();
		expect(maintenance.state).toEqual(SHOWN);
		await vi.advanceTimersByTimeAsync(HOUR);
		expect(calls()).toBe(1);

		await maintenance.retry();
		expect(calls()).toBe(2);
		expect(maintenance.state).toEqual(SHOWN);

		const pressed = maintenance.retry();
		// Pressed again while it tries: no call of its own.
		void maintenance.retry();
		await pressed;
		expect(calls()).toBe(3);
		expect(maintenance.state).toEqual(HIDDEN);
		expect(shown).toEqual(['entered']);
	});

	it('leaves the screen for a note where the action was when the next try fails otherwise', async () => {
		const { api, calls } = server(failed(503, 'maintenance'), offline);
		const maintenance = createMaintenance();
		const { enter, shown } = guestEntry(api, maintenance);
		await enter();
		await maintenance.retry();
		expect(maintenance.state).toEqual(HIDDEN);
		expect(shown).toEqual(['failure.offline']);
		await vi.advanceTimersByTimeAsync(HOUR);
		expect(calls()).toBe(2);
	});
});
