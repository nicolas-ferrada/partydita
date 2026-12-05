// The Activity's instance as the Daily Trivia sends it: none outside an Activity, its id inside one,
// and none where the platform never got ready to say which.
import { UNAVAILABLE } from '@partydita/core';
import { describe, expect, it, vi } from 'vitest';
import { activityInstance } from './activityInstance';

describe('activityInstance', () => {
	it('is none where the app runs in no Activity', async () => {
		await expect(activityInstance(UNAVAILABLE)()).resolves.toBeUndefined();
	});

	it('is the instance’s id inside an Activity, asked of the platform each time', async () => {
		const instanceId = vi.fn(() => Promise.resolve('1209876543'));
		const instance = activityInstance({ available: true, instanceId });
		expect(instanceId).not.toHaveBeenCalled();
		await expect(instance()).resolves.toBe('1209876543');
		await expect(instance()).resolves.toBe('1209876543');
		expect(instanceId).toHaveBeenCalledTimes(2);
	});

	it('is none, never a rejection, where the platform never got ready to say which', async () => {
		const instance = activityInstance({
			available: true,
			instanceId: () => Promise.reject(new Error('Discord never said it was ready')),
		});
		await expect(instance()).resolves.toBeUndefined();
	});
});
