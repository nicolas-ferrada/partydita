import { CLOSE_CODES, NORMAL_CLOSE, type CloseCode } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { exitAfter } from './exit';

const codes = Object.keys(CLOSE_CODES).map(Number) as CloseCode[];

describe('exitAfter', () => {
	it('opens the room again after a socket that dropped, went dead or took too long', () => {
		expect(exitAfter({ code: 1006, reason: '' }, undefined)).toBeUndefined();
		expect(exitAfter(undefined, undefined)).toBeUndefined();
	});

	it('opens the room again after each close code that says to, and one it does not know', () => {
		const again = codes.filter((code) => CLOSE_CODES[code].reconnect);
		for (const code of [...again, 4999]) {
			const reasons: readonly string[] = CLOSE_CODES[code as CloseCode]?.reasons ?? [];
			for (const reason of ['', ...reasons]) {
				expect(exitAfter({ code, reason }, undefined)).toBeUndefined();
			}
		}
	});

	it('ends the stay after each close code that says not to, with its reason', () => {
		for (const code of codes.filter((code) => !CLOSE_CODES[code].reconnect)) {
			for (const reason of CLOSE_CODES[code].reasons) {
				const exit = exitAfter({ code, reason }, undefined);
				if (code === NORMAL_CLOSE) expect(exit).toEqual({ why: 'left' });
				else if (reason === 'expired') expect(exit).toEqual({ why: 'gone' });
				else if (reason === 'maintenance') {
					expect(exit).toEqual({ why: 'failed', failure: { kind: 'maintenance' } });
				} else expect(exit).toEqual({ why: 'closed', reason, code });
			}
		}
	});

	it('ends the stay as left after a normal close, as when the player left from another socket', () => {
		expect(exitAfter({ code: NORMAL_CLOSE, reason: 'left' }, undefined)).toEqual({ why: 'left' });
		// A close may come without its reason.
		expect(exitAfter({ code: NORMAL_CLOSE, reason: '' }, undefined)).toEqual({ why: 'left' });
		expect(exitAfter({ code: NORMAL_CLOSE, reason: '' }, 'rate_limited')).toEqual({ why: 'left' });
	});

	it('takes the reason from an err before a normal close that says why the stay ends', () => {
		expect(exitAfter({ code: NORMAL_CLOSE, reason: 'left' }, 'kicked')).toEqual({
			why: 'closed',
			reason: 'kicked',
			code: NORMAL_CLOSE,
		});
	});

	it('takes the reason from the err that came before, when the close gives none', () => {
		expect(exitAfter({ code: 4010, reason: '' }, 'removed')).toEqual({
			why: 'closed',
			reason: 'removed',
			code: 4010,
		});
	});

	it('ends the stay after an err that says not to come back, even with no close that says so', () => {
		expect(exitAfter({ code: 1006, reason: '' }, 'kicked')).toEqual({
			why: 'closed',
			reason: 'kicked',
			code: 1006,
		});
		expect(exitAfter(undefined, 'room_full')).toEqual({ why: 'closed', reason: 'room_full' });
		expect(exitAfter(undefined, 'maintenance')).toEqual({
			why: 'failed',
			failure: { kind: 'maintenance' },
		});
	});

	it('opens the room again after an err that says to, or one it does not know', () => {
		expect(exitAfter({ code: 1006, reason: '' }, 'rate_limited')).toBeUndefined();
		expect(exitAfter(undefined, 'a_newer_code')).toBeUndefined();
	});
});
