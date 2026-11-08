import { describe, expect, it } from 'vitest';
import { GENERIC_ERROR_CODES, isErrorCode, parseErrorBody, type GenericErrorCode } from './errors';
import { ProtocolError } from './parse';

describe('parseErrorBody', () => {
	it('reads the code, and a pending sign-in’s token when there is one', () => {
		expect(parseErrorBody({ error: 'bad_nickname' })).toEqual({ error: 'bad_nickname' });
		expect(parseErrorBody({ error: 'consent_required', pending: 'p.q.r' })).toEqual({
			error: 'consent_required',
			pending: 'p.q.r',
		});
	});

	it('takes a code it doesn’t know, and ignores fields it doesn’t know', () => {
		expect(parseErrorBody({ error: 'something_new', retryAfter: 30 })).toEqual({
			error: 'something_new',
		});
	});

	it('refuses an off-shape body', () => {
		for (const body of [null, 'internal', {}, { error: 500 }, { error: 'x', pending: null }]) {
			expect(() => parseErrorBody(body)).toThrow(ProtocolError);
		}
	});
});

describe('the error codes', () => {
	it('narrow a code the server sent to a list’s', () => {
		const codes = ['bad_nickname', 'blocked_word'] as const;
		const sent: string = 'blocked_word';
		if (!isErrorCode(codes, sent)) throw new Error('blocked_word should be on the list');
		const narrowed: 'bad_nickname' | 'blocked_word' = sent;
		expect(narrowed).toBe('blocked_word');
		expect(isErrorCode(codes, 'session_revoked')).toBe(false);
		expect(isErrorCode(GENERIC_ERROR_CODES, 'maintenance')).toBe(true);
	});

	it('don’t type-check a code outside their list', () => {
		const generic: GenericErrorCode = 'maintenance';
		// @ts-expect-error: a 429's code is each endpoint's own.
		const tooMany: GenericErrorCode = 'too_many_logins';
		expect(GENERIC_ERROR_CODES).toContain(generic);
		expect(GENERIC_ERROR_CODES).not.toContain(tooMany);
	});
});
