import {
	ERROR_REPORT_ERROR_CODES,
	GENERIC_ERROR_CODES,
	GUEST_ERROR_CODES,
	PROFILE_ERROR_CODES,
	ProtocolError,
	REFRESH_ERROR_CODES,
} from '@partydita/protocol';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { MESSAGES } from '../i18n/dictionaries';
import type { MessageKey } from '../i18n/messages';
import { ApiError, NetworkError } from './errors';
import { describeErrorCode, describeFailure, suspensionOf, type Failure } from './failure';

const answered = (status: number, error: string): ApiError => new ApiError(status, { error });

const MAINTENANCE = { kind: 'maintenance' };
const WAIT = { kind: 'note', text: 'failure.wait', retry: false };
const UNEXPECTED = { kind: 'note', text: 'failure.unexpected', retry: true };
const OFFLINE = { kind: 'note', text: 'failure.offline', retry: true };

// Every `too_many_*` the server's API answers, each the code of one kind of request.
const TOO_MANY = [
	'too_many_attempts',
	'too_many_changes',
	'too_many_logins',
	'too_many_reports',
	'too_many_rooms',
	'too_many_tickets',
];

describe('describeFailure', () => {
	it('shows the maintenance screen for 503 maintenance', () => {
		expect(describeFailure(answered(503, 'maintenance'))).toEqual(MAINTENANCE);
		expect(describeFailure(answered(503, 'maintenance'), GUEST_ERROR_CODES)).toEqual(MAINTENANCE);
	});

	it.each(TOO_MANY)('asks to wait a moment, with no "Try again", for %s', (code) => {
		expect(describeFailure(answered(429, code))).toEqual(WAIT);
	});

	it('asks to wait for an endpoint’s own too_many_* as for any other', () => {
		expect(describeFailure(answered(429, 'too_many_logins'), GUEST_ERROR_CODES)).toEqual(WAIT);
		expect(describeFailure(answered(429, 'too_many_changes'), PROFILE_ERROR_CODES)).toEqual(WAIT);
	});

	it.each(['internal', 'bad_json', 'not_found', 'too_large', 'unauthorized'])(
		'says something went wrong, with "Try again", for %s',
		(code) => {
			expect(describeFailure(answered(500, code))).toEqual(UNEXPECTED);
		},
	);

	it('says so, with "Try again", when the server can’t be reached', () => {
		expect(describeFailure(new NetworkError())).toEqual(OFFLINE);
	});

	it('says something went wrong for an answer off the API’s shape, or anything else thrown', () => {
		expect(describeFailure(new ProtocolError('body.user', 'an object'))).toEqual(UNEXPECTED);
		expect(describeFailure(new TypeError('not a function'))).toEqual(UNEXPECTED);
		expect(describeFailure('a string')).toEqual(UNEXPECTED);
		expect(describeFailure(undefined)).toEqual(UNEXPECTED);
	});

	it('leaves an endpoint’s own code to its caller', () => {
		expect(describeFailure(answered(400, 'bad_nickname'), GUEST_ERROR_CODES)).toEqual({
			kind: 'own',
			code: 'bad_nickname',
		});
		expect(describeFailure(answered(409, 'consent_required'), GUEST_ERROR_CODES)).toEqual({
			kind: 'own',
			code: 'consent_required',
		});
	});

	it('leaves a generic code to the caller of an endpoint that gives it a meaning of its own', () => {
		expect(describeFailure(answered(401, 'unauthorized'), REFRESH_ERROR_CODES)).toEqual({
			kind: 'own',
			code: 'unauthorized',
		});
		expect(describeFailure(answered(404, 'not_found'), ERROR_REPORT_ERROR_CODES)).toEqual({
			kind: 'own',
			code: 'not_found',
		});
	});

	it('says something went wrong for a code the endpoint doesn’t answer, or this app doesn’t know', () => {
		expect(describeFailure(answered(400, 'bad_nickname'))).toEqual(UNEXPECTED);
		expect(describeFailure(answered(400, 'bad_avatar'), GUEST_ERROR_CODES)).toEqual(UNEXPECTED);
		expect(describeFailure(answered(418, 'teapot'), GUEST_ERROR_CODES)).toEqual(UNEXPECTED);
	});

	it('types an endpoint’s own codes without the ones it shows itself', () => {
		const failure = describeFailure(answered(400, 'bad_nickname'), GUEST_ERROR_CODES);
		expectTypeOf(failure).toEqualTypeOf<
			Failure<'bad_nickname' | 'blocked_word' | 'consent_required'>
		>();
		expectTypeOf(describeFailure(new NetworkError())).toEqualTypeOf<Failure>();
	});

	it('has a text in English and Spanish for each generic code and a network failure', () => {
		const failures = [
			...GENERIC_ERROR_CODES.map((code) => answered(400, code)),
			...TOO_MANY.map((code) => answered(429, code)),
			new NetworkError(),
		];
		const textsOf = (shown: Failure): MessageKey[] =>
			shown.kind === 'maintenance'
				? ['maintenance.title', 'maintenance.body']
				: shown.kind === 'note'
					? [shown.text]
					: [];
		for (const failure of failures) {
			const texts = textsOf(describeFailure(failure));
			expect(texts).not.toEqual([]);
			for (const text of texts) {
				expect(MESSAGES.en[text]).not.toBe('');
				// Translated, not left in English.
				expect(MESSAGES.es[text]).not.toBe(MESSAGES.en[text]);
			}
		}
	});
});

describe('describeErrorCode', () => {
	it('shows a code that comes without a call as describeFailure shows it', () => {
		expect(describeErrorCode('maintenance')).toEqual(MAINTENANCE);
		expect(describeErrorCode('too_many_logins')).toEqual(WAIT);
		expect(describeErrorCode('internal')).toEqual(UNEXPECTED);
		expect(describeErrorCode('account_in_use', ['account_in_use'])).toEqual({
			kind: 'own',
			code: 'account_in_use',
		});
	});
});

describe('suspensionOf', () => {
	const until = Date.UTC(2026, 11, 21, 17, 31);

	it('gives the suspension a way into a room met, for good or until when', () => {
		const dated = new ApiError(403, { error: 'banned', ban: { until, reason: 'drawing' } });
		expect(suspensionOf(dated)).toEqual({ until, reason: 'drawing' });
		const forGood = new ApiError(403, { error: 'banned', ban: { until: null, reason: 'other' } });
		expect(suspensionOf(forGood)).toEqual({ until: null, reason: 'other' });
	});

	it('gives none for any other failure, maintenance and too many tries included', () => {
		for (const error of [
			answered(503, 'maintenance'),
			answered(429, 'too_many_rooms'),
			answered(403, 'banned'),
			answered(500, 'internal'),
			new NetworkError(),
			new ProtocolError('body', 'an object'),
			new Error('banned'),
			undefined,
		]) {
			expect(suspensionOf(error)).toBeUndefined();
		}
	});
});
