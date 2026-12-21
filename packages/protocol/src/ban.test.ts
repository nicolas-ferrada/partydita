import { describe, expect, it } from 'vitest';
import { BAN_REASONS, BANNED, type Ban } from './ban';
import { parseErrorBody } from './errors';
import { ProtocolError } from './parse';

const UNTIL = Date.UTC(2026, 11, 21, 17, 31);

describe('a banned body', () => {
	it('carries until when and why, beside its code', () => {
		expect(parseErrorBody({ error: BANNED, until: UNTIL, reason: 'drawing' })).toEqual({
			error: 'banned',
			ban: { until: UNTIL, reason: 'drawing' },
		});
	});

	it('reads a suspension for good as one with no end', () => {
		const ban: Ban | undefined = parseErrorBody({ error: BANNED, until: null, reason: 'name' }).ban;
		expect(ban).toEqual({ until: null, reason: 'name' });
	});

	it('takes each reason the contract names', () => {
		for (const reason of BAN_REASONS) {
			expect(parseErrorBody({ error: BANNED, until: UNTIL, reason }).ban?.reason).toBe(reason);
		}
		expect(BAN_REASONS).toEqual(['name', 'avatar', 'drawing', 'behavior', 'other']);
	});

	it('reads a reason it doesn’t know as other', () => {
		expect(parseErrorBody({ error: BANNED, until: UNTIL, reason: 'spam' }).ban).toEqual({
			until: UNTIL,
			reason: 'other',
		});
	});

	it('refuses an off-shape until or reason', () => {
		for (const body of [
			{ error: BANNED, reason: 'name' },
			{ error: BANNED, until: '2026-12-21', reason: 'name' },
			{ error: BANNED, until: Number.NaN, reason: 'name' },
			{ error: BANNED, until: UNTIL },
			{ error: BANNED, until: UNTIL, reason: 3 },
		]) {
			expect(() => parseErrorBody(body)).toThrow(ProtocolError);
		}
	});

	it('reads no suspension on any other code, even with the same fields', () => {
		expect(parseErrorBody({ error: 'too_many_rooms', until: UNTIL, reason: 'name' })).toEqual({
			error: 'too_many_rooms',
		});
	});
});
