import { describe, expect, it } from 'vitest';
import { errorReportsDsn } from './errorReports';

describe('errorReportsDsn', () => {
	it('points the SDK at the relay on the page’s own origin', () => {
		expect(errorReportsDsn('https://example.test', 'abc123', '42')).toBe(
			'https://abc123@example.test/api/errors/42',
		);
		expect(errorReportsDsn('http://localhost:5173', 'abc123', '42')).toBe(
			'http://abc123@localhost:5173/api/errors/42',
		);
	});
});
