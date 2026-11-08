import { describe, expect, it } from 'vitest';
import { checkHealth, parseHealth } from './health';
import { ProtocolError } from './parse';

describe('parseHealth', () => {
	it('reads a healthy answer, ignoring its informational fields', () => {
		expect(parseHealth({ ok: true, version: '1.2.3' })).toEqual({ ok: true, version: '1.2.3' });
		expect(parseHealth({ ok: true, version: '1.2.3', region: 'x' })).toEqual({
			ok: true,
			version: '1.2.3',
		});
	});

	it('refuses an off-shape answer', () => {
		for (const body of [{ ok: false, version: '1' }, { ok: 'true', version: '1' }, { ok: true }]) {
			expect(() => parseHealth(body)).toThrow(ProtocolError);
		}
	});

	it('asks with no session', () => {
		expect(checkHealth()).toMatchObject({ method: 'GET', path: '/api/health', session: 'none' });
	});
});
