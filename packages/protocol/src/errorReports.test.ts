import { describe, expect, it } from 'vitest';
import {
	errorReportAuth,
	errorReportEnvelope,
	errorReportUrl,
	type ErrorReportEvent,
} from './errorReports';

const EVENT: ErrorReportEvent = {
	event_id: '0123456789abcdef0123456789abcdef',
	timestamp: 1_700_000_000.5,
	platform: 'javascript',
	level: 'error',
	release: 'partydita@abc1234',
	environment: 'dev',
	tags: { platform: 'web' },
	contexts: { device: { screen_resolution: '390x844', online: true } },
	request: { headers: { 'User-Agent': 'Mozilla/5.0' } },
	exception: {
		values: [
			{
				type: 'TypeError',
				value: 'x is undefined',
				mechanism: { type: 'onerror', handled: false },
				stacktrace: { frames: [{ filename: 'https://a.test/app.js', lineno: 1, colno: 2 }] },
			},
		],
	},
};

describe('errorReportUrl', () => {
	it("is the relay's path for the project on the page's own origin, with the key", () => {
		expect(errorReportUrl('42', 'abc123')).toBe(
			'/api/errors/api/42/envelope/?sentry_version=7&sentry_key=abc123',
		);
	});

	it('escapes what it puts in the path and the query', () => {
		expect(errorReportUrl('4/2', 'a&b')).toBe(
			'/api/errors/api/4%2F2/envelope/?sentry_version=7&sentry_key=a%26b',
		);
	});
});

describe('errorReportAuth', () => {
	it("is Sentry's authentication header with the key", () => {
		expect(errorReportAuth('abc123')).toBe('Sentry sentry_version=7, sentry_key=abc123');
	});
});

describe('errorReportEnvelope', () => {
	it('is a header, an item header and the event, a line each', () => {
		const lines = errorReportEnvelope(EVENT, '2026-11-07T12:00:00.000Z').split('\n');
		expect(lines.map((line) => JSON.parse(line) as unknown)).toEqual([
			{ event_id: EVENT.event_id, sent_at: '2026-11-07T12:00:00.000Z' },
			{ type: 'event' },
			EVENT,
		]);
	});
});
