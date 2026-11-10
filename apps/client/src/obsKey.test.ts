import { ApiError, NetworkError } from '@partydita/core';
import { ProtocolError, type ApiRequest } from '@partydita/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMaintenance, type Step } from './maintenance';
import { createObsKey, type ObsKeyPlace } from './obsKey';

const KEY = 'stream-screen-test-key';
const ROOM = 'c4'.repeat(32);

/** A promise and the hands that settle it. */
function deferred<Value>() {
	let resolve!: (value: Value) => void;
	let reject!: (reason: unknown) => void;
	const promise = new Promise<Value>((yes, no) => {
		resolve = yes;
		reject = no;
	});
	return { promise, resolve, reject };
}

/** Lets every settled promise run its handlers. */
const settle = () => new Promise<void>((done) => setTimeout(done, 0));

/**
 * The key over a session whose calls the test answers one by one, with the player in `room`, or in
 * none for null. It records each call, every place the key goes through, the steps that met
 * maintenance, which it also hands `report`, if any, and how many times the session logged out.
 */
function setup(room: string | null = ROOM, report?: (step: Step) => void) {
	const calls: { request: ApiRequest<unknown, string>; answer: ReturnType<typeof deferred> }[] = [];
	const steps: Step[] = [];
	let logOuts = 0;
	const obsKey = createObsKey({
		session: {
			send<Response, Code extends string>(request: ApiRequest<Response, Code>) {
				const answer = deferred<unknown>();
				calls.push({ request, answer });
				return answer.promise as Promise<Response>;
			},
			logOut: () => {
				logOuts += 1;
			},
		},
		room: () => room ?? undefined,
		onMaintenance: (step) => {
			steps.push(step);
			report?.(step);
		},
	});
	const places: ObsKeyPlace[] = [];
	obsKey.subscribe((place) => places.push(place));
	return {
		obsKey,
		calls,
		steps,
		places,
		logOuts: () => logOuts,
		/** The last call answers `answer`: the key, or an error. */
		async answer(answer: { key: string } | Error) {
			const call = calls.at(-1);
			if (answer instanceof Error) call?.answer.reject(answer);
			else call?.answer.resolve(answer);
			await settle();
		},
	};
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe('createObsKey', () => {
	it('asks for the key once, as the sheet opens, naming the room the player is in', async () => {
		const setUp = setup();
		expect(setUp.calls.map(({ request }) => [request.path, request.body])).toEqual([
			['/api/obs/link', { room: ROOM }],
		]);
		expect(setUp.calls[0]?.request.session).toBe('required');
		expect(setUp.obsKey.place).toEqual({ kind: 'loading' });
		await setUp.answer({ key: KEY });
		expect(setUp.places).toEqual([{ kind: 'loading' }, { kind: 'ready', key: KEY }]);
		expect(setUp.calls).toHaveLength(1);
	});

	it('names no room where the player is in none', () => {
		const setUp = setup(null);
		expect(setUp.calls[0]?.request.body).toEqual({});
	});

	it('says why it failed, and asks again on "Try again"', async () => {
		const setUp = setup();
		await setUp.answer(new NetworkError());
		expect(setUp.obsKey.place).toEqual({
			kind: 'failed',
			note: { kind: 'note', text: 'failure.offline', retry: true },
		});
		setUp.obsKey.retry();
		expect(setUp.obsKey.place).toEqual({ kind: 'loading' });
		expect(setUp.calls).toHaveLength(2);
		await setUp.answer({ key: KEY });
		expect(setUp.obsKey.place).toEqual({ kind: 'ready', key: KEY });
	});

	it('says anything unexpected as unexpected, an answer off the API’s shape included', async () => {
		for (const error of [
			new ApiError(500, { error: 'internal' }),
			new ProtocolError('body.key', 'a string'),
		]) {
			const setUp = setup();
			await setUp.answer(error);
			expect(setUp.obsKey.place).toEqual({
				kind: 'failed',
				note: { kind: 'note', text: 'failure.unexpected', retry: true },
			});
		}
	});

	it('asks the player to wait a moment after too many asks, with no "Try again"', async () => {
		const setUp = setup();
		await setUp.answer(new ApiError(429, { error: 'too_many_changes' }));
		expect(setUp.obsKey.place).toEqual({
			kind: 'failed',
			note: { kind: 'note', text: 'failure.wait', retry: false },
		});
	});

	it('shows the maintenance screen, whose "Try again" asks again', async () => {
		const maintenance = createMaintenance();
		const setUp = setup(ROOM, (step) => maintenance.report(step));
		await setUp.answer(new ApiError(503, { error: 'maintenance' }));
		expect(setUp.steps).toHaveLength(1);
		expect(maintenance.state.shown).toBe(true);
		expect(setUp.obsKey.place).toEqual({ kind: 'loading' });
		const trying = maintenance.retry();
		expect(setUp.calls).toHaveLength(2);
		await setUp.answer({ key: KEY });
		await trying;
		expect(maintenance.state.shown).toBe(false);
		expect(setUp.obsKey.place).toEqual({ kind: 'ready', key: KEY });
	});

	it('logs out on this device where the account no longer exists', async () => {
		const setUp = setup();
		await setUp.answer(new ApiError(404, { error: 'no_profile' }));
		expect(setUp.logOuts()).toBe(1);
		expect(setUp.places).toEqual([{ kind: 'loading' }]);
	});

	it('changes nothing, and asks nothing, once the sheet closed', async () => {
		const setUp = setup();
		setUp.obsKey.stop();
		await setUp.answer({ key: KEY });
		expect(setUp.places).toEqual([{ kind: 'loading' }]);

		const failing = setup();
		await failing.answer(new ApiError(503, { error: 'maintenance' }));
		failing.obsKey.stop();
		await failing.steps[0]?.();
		expect(failing.calls).toHaveLength(1);

		const failed = setup();
		await failed.answer(new NetworkError());
		failed.obsKey.stop();
		failed.obsKey.retry();
		expect(failed.calls).toHaveLength(1);
	});

	it('asks once while a "Try again" is on its way, however often it’s pressed', async () => {
		const setUp = setup();
		await setUp.answer(new NetworkError());
		setUp.obsKey.retry();
		setUp.obsKey.retry();
		expect(setUp.calls).toHaveLength(2);
	});

	it('never logs the key, whether the call succeeds or fails', async () => {
		const logged = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
			vi.spyOn(console, method).mockImplementation(() => {}),
		);
		for (const answer of [
			{ key: KEY },
			new NetworkError(),
			new ApiError(500, { error: 'internal' }),
			new ApiError(404, { error: 'no_profile' }),
		]) {
			const setUp = setup();
			await setUp.answer(answer);
		}
		for (const spy of logged) expect(spy).not.toHaveBeenCalled();
	});
});
