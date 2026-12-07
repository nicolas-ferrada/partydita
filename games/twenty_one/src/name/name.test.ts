import { describe, expect, it } from 'vitest';
import { name } from './index';

describe('21’s name', () => {
	it('is the production client’s own, the same in each language', () => {
		expect(name).toEqual({ en: '21', es: '21', pt: '21' });
	});
});
