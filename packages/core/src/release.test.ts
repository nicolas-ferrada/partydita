import { describe, expect, it } from 'vitest';
import { releaseOf } from './release';

describe('releaseOf', () => {
	it('names a build by the app and its commit', () => {
		expect(releaseOf('abc1234')).toBe('partydita@abc1234');
	});
});
