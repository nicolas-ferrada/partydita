import { RECONNECT_BACKOFF } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { reconnectDelay } from './backoff';

const { firstMs, maxMs, jitterMs } = RECONNECT_BACKOFF;

describe('reconnectDelay', () => {
	it('starts at the first wait, and doubles with each failure up to the most', () => {
		const none = () => 0;
		const waits = [0, 1, 2, 3, 4, 5, 6, 20].map((failures) => reconnectDelay(failures, none));
		expect(waits).toEqual([
			firstMs,
			firstMs * 2,
			firstMs * 4,
			firstMs * 8,
			Math.min(firstMs * 16, maxMs),
			maxMs,
			maxMs,
			maxMs,
		]);
	});

	it('adds a random part of the jitter at most', () => {
		expect(reconnectDelay(0, () => 0.5)).toBe(firstMs + jitterMs / 2);
		expect(reconnectDelay(9, () => 0.999)).toBeLessThan(maxMs + jitterMs);
	});
});
