import { ACTION_ID_MIN_LENGTH } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { cidMaker } from './cid';

describe('cidMaker', () => {
	it("makes random ids at least the contract's shortest", () => {
		const randoms = [0.1, 0.99, 0.5, 0, 0.36, 0.72, 0.2, 0.8];
		let next = 0;
		const cid = cidMaker(() => randoms[next++ % randoms.length] ?? 0);
		const id = cid();
		expect(id).toBe('3zi0cp7s0');
		expect(id.length).toBeGreaterThanOrEqual(ACTION_ID_MIN_LENGTH);
	});

	it('never makes the same id twice, even with a random that always says the same', () => {
		const cid = cidMaker(() => 0);
		const ids = Array.from({ length: 40 }, () => cid());
		expect(new Set(ids).size).toBe(40);
		for (const id of ids) {
			expect(id.length).toBeGreaterThanOrEqual(ACTION_ID_MIN_LENGTH);
			expect(id).toMatch(/^[0-9a-z]+$/);
		}
	});
});
