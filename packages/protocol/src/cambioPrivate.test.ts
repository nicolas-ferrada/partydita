import { describe, expect, it } from 'vitest';
import { readCambioPrivate } from './cambioPrivate';
import { ProtocolError } from './parse';

describe('readCambioPrivate', () => {
	it('reads the verdict on each of the player’s results, null where none came yet', () => {
		const own = {
			block: 2,
			results: [{ ok: true, precision: 812 }, { ok: false, precision: 0 }, null],
		};
		expect(readCambioPrivate(own)).toEqual(own);
	});

	it('reads nothing outside a block’s play', () => {
		expect(readCambioPrivate(null)).toBeNull();
	});

	it('refuses one off the API’s shape', () => {
		for (const own of [
			{ block: 2 },
			{ block: 2, results: [{ ok: 'yes', precision: 1 }] },
			{ block: 2, results: [{ ok: true }] },
			[],
		]) {
			expect(() => readCambioPrivate(own)).toThrow(ProtocolError);
		}
	});
});
