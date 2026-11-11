import { UNAVAILABLE, type Capability, type Lifecycle } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { followPlatformFailure } from './platformFailure';

/** Lets pending work run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A lifecycle whose ready() settles as `ready` does. */
const lifecycle = (ready: Promise<void>): Capability<Lifecycle> => ({
	available: true,
	ready: () => ready,
	failure: { hint: 'platformFailed.reopen', label: 'newVersion.closeActivity', run() {} },
});

describe('followPlatformFailure', () => {
	it('says the platform failed once its lifecycle can’t get ready, and tells it', async () => {
		let fail: (error: Error) => void = () => {};
		const failure = followPlatformFailure(
			lifecycle(
				new Promise((_, reject) => {
					fail = reject;
				}),
			),
		);
		const told: boolean[] = [];
		failure.subscribe((failed) => told.push(failed));
		await settle();
		expect(failure.state).toBe(false);
		fail(new Error('Discord never said it was ready'));
		await settle();
		expect(failure.state).toBe(true);
		expect(told).toEqual([false, true]);
	});

	it('never says so while it gets ready, or never does, or where there’s nothing to wait for', async () => {
		const failures = [
			followPlatformFailure(lifecycle(Promise.resolve())),
			followPlatformFailure(lifecycle(new Promise(() => {}))),
			followPlatformFailure(UNAVAILABLE),
		];
		await settle();
		expect(failures.map(({ state }) => state)).toEqual([false, false, false]);
	});
});
