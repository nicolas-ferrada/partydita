import { describe, expect, it } from 'vitest';
import { textProblems } from '../gameHost/texts';
import { DRAW_DEMO_TEXTS } from './texts';

describe('the drawing demo’s texts', () => {
	it('have the same keys and parameters in every language, none empty', () => {
		expect(textProblems(DRAW_DEMO_TEXTS)).toEqual([]);
	});
});
