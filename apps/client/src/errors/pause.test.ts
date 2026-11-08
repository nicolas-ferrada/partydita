import { describe, expect, it } from 'vitest';
import { DEFAULT_PAUSE_MS, pauseAfter } from './pause';

const NOW = Date.parse('2026-11-07T12:00:00Z');

const answer = (status: number, headers: Record<string, string> = {}) => ({
	status,
	headers: new Headers(headers),
});

describe('pauseAfter', () => {
	it('sets no pause after a report the relay took', () => {
		expect(pauseAfter(answer(200), NOW)).toBe(0);
	});

	it('sets none after a refusal that is not about the rate, such as the tracker not answering', () => {
		expect(pauseAfter(answer(502), NOW)).toBe(0);
		expect(pauseAfter(answer(413), NOW)).toBe(0);
	});

	it("waits a 429's Retry-After, in seconds or as a date", () => {
		expect(pauseAfter(answer(429, { 'Retry-After': '30' }), NOW)).toBe(30_000);
		expect(pauseAfter(answer(429, { 'Retry-After': 'Sat, 07 Nov 2026 12:02:00 GMT' }), NOW)).toBe(
			120_000,
		);
	});

	it("waits a default after a 429 that doesn't say how long", () => {
		expect(pauseAfter(answer(429), NOW)).toBe(DEFAULT_PAUSE_MS);
		expect(pauseAfter(answer(429, { 'Retry-After': 'soon' }), NOW)).toBe(DEFAULT_PAUSE_MS);
	});

	it("waits the tracker's longest limit on errors, whatever the status", () => {
		expect(
			pauseAfter(
				answer(200, {
					'X-Sentry-Rate-Limits': '60:error;transaction:key, 2700:replay:organization',
				}),
				NOW,
			),
		).toBe(60_000);
		expect(pauseAfter(answer(429, { 'X-Sentry-Rate-Limits': '120::organization' }), NOW)).toBe(
			120_000,
		);
	});

	it("doesn't wait for a limit on something else than errors", () => {
		expect(pauseAfter(answer(200, { 'X-Sentry-Rate-Limits': '60:transaction:key' }), NOW)).toBe(0);
	});
});
