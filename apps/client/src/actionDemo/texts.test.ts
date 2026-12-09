import { describe, expect, it } from 'vitest';
import { textProblems } from '../gameHost/texts';
import { DEMO_TEXTS } from './texts';

describe('the action demo’s texts', () => {
	it('have the same keys and parameters in every language, none empty', () => {
		expect(textProblems(DEMO_TEXTS)).toEqual([]);
	});
});
