import { describe, expect, it } from 'vitest';
import { es } from './es';
import { name } from './index';

describe('the Zapping’s name', () => {
	it('is the production client’s own, in each language', () => {
		expect(name.en).toBe('Shuffle');
		expect(name.es).toBe(es);
		expect(name.es.trim()).not.toBe('');
		expect(name.es).not.toBe(name.en);
	});
});
