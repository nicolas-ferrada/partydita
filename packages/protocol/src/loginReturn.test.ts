import { describe, expect, it } from 'vitest';
import { LOGIN_ERROR_CODES, readLoginReturn, type LoginErrorCode } from './loginReturn';

describe('readLoginReturn', () => {
	it('reads a signed-in return, with or without the query’s ?', () => {
		expect(readLoginReturn('?login=discord')).toEqual({ outcome: { kind: 'signed-in' } });
		expect(readLoginReturn('login=google')).toEqual({ outcome: { kind: 'signed-in' } });
	});

	it('reads a sign-in that must accept the terms first', () => {
		expect(readLoginReturn('?login=discord&login_error=consent_required')).toEqual({
			outcome: { kind: 'consent-required' },
		});
	});

	it('reads a failed sign-in’s code, known or not', () => {
		expect(readLoginReturn('?login_error=account_in_use')).toEqual({
			outcome: { kind: 'failed', error: 'account_in_use' },
		});
		expect(readLoginReturn('?login_error=something_new')).toEqual({
			outcome: { kind: 'failed', error: 'something_new' },
		});
	});

	it('keeps the room and the account screen to go on to', () => {
		expect(readLoginReturn('?login=discord&room=ABCD&open=account')).toEqual({
			outcome: { kind: 'signed-in' },
			room: 'ABCD',
			open: 'account',
		});
		expect(readLoginReturn('?login_error=login_denied&room=ABCD')).toEqual({
			outcome: { kind: 'failed', error: 'login_denied' },
			room: 'ABCD',
		});
	});

	it('reads nothing from a query that isn’t a sign-in’s return', () => {
		expect(readLoginReturn('')).toEqual({});
		expect(readLoginReturn('?lang=es')).toEqual({});
		expect(readLoginReturn('?login=&login_error=&room=&open=settings')).toEqual({});
	});

	it('types the failed codes apart', () => {
		const denied: LoginErrorCode = 'login_denied';
		// @ts-expect-error: consent_required is its own outcome, not a failure.
		const consent: LoginErrorCode = 'consent_required';
		expect(LOGIN_ERROR_CODES).toContain(denied);
		expect(LOGIN_ERROR_CODES).not.toContain(consent);
	});
});
