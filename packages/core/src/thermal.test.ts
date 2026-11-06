import { describe, expect, it } from 'vitest';
import { runsHot } from './thermal';

describe('runsHot', () => {
	it('is true from serious on', () => {
		expect(runsHot('serious')).toBe(true);
		expect(runsHot('critical')).toBe(true);
	});

	it('is false below serious, and while the state is unknown', () => {
		expect(runsHot('nominal')).toBe(false);
		expect(runsHot('fair')).toBe(false);
		expect(runsHot(undefined)).toBe(false);
	});
});
