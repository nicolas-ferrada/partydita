import { describe, expect, it } from 'vitest';
import { drawLayoutOf } from './layout';

describe('a drawing turn’s layout', () => {
	it('stacks the parts on a tall place, as a phone held upright', () => {
		expect(drawLayoutOf({ width: 390, height: 784 })).toEqual({ beside: false, tight: false });
		expect(drawLayoutOf({ width: 768, height: 968 })).toEqual({ beside: false, tight: false });
	});

	it('is tight on a place lower than the production client’s short screen', () => {
		expect(drawLayoutOf({ width: 339, height: 600 })).toEqual({ beside: false, tight: true });
		expect(drawLayoutOf({ width: 390, height: 643 }).tight).toBe(true);
		expect(drawLayoutOf({ width: 390, height: 644 }).tight).toBe(false);
	});

	it('puts the pad beside the rest on a place wider than tall', () => {
		expect(drawLayoutOf({ width: 1280, height: 664 })).toEqual({ beside: true, tight: false });
		expect(drawLayoutOf({ width: 1440, height: 754 })).toEqual({ beside: true, tight: false });
		expect(drawLayoutOf({ width: 844, height: 330 })).toEqual({ beside: true, tight: true });
		expect(drawLayoutOf({ width: 660, height: 279 })).toEqual({ beside: true, tight: true });
	});

	it('keeps the parts stacked on a place about as wide as tall', () => {
		expect(drawLayoutOf({ width: 375, height: 355 }).beside).toBe(false);
		expect(drawLayoutOf({ width: 600, height: 520 }).beside).toBe(false);
		expect(drawLayoutOf({ width: 600, height: 500 }).beside).toBe(true);
	});

	it('stacks the parts before the place is measured', () => {
		expect(drawLayoutOf({ width: undefined, height: undefined })).toEqual({
			beside: false,
			tight: false,
		});
		expect(drawLayoutOf({ width: 0, height: 0 })).toEqual({ beside: false, tight: false });
	});
});
