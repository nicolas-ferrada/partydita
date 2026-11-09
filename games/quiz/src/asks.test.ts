import { describe, expect, it } from 'vitest';
import { ASK_KINDS, askOptionsOf } from './asks';

describe('askOptionsOf', () => {
	it('sends every action on the step on screen', () => {
		for (const kind of ASK_KINDS.filter((each) => each !== 'report')) {
			expect(askOptionsOf(kind), kind).toEqual({ atStep: true });
		}
	});

	it('sends the report without it, since its question guards it in any phase', () => {
		expect(askOptionsOf('report')).toEqual({ atStep: false });
	});
});
