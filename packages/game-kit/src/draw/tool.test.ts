import { describe, expect, it } from 'vitest';
import { FILL } from './drawing';
import { styleOf, toolAfterInk, toolAfterPress, toolAfterThickness } from './tool';

describe('the pad’s tool', () => {
	it('leaves the eraser for the pen as an ink is picked, and keeps the bucket', () => {
		expect(toolAfterInk('eraser')).toBe('pen');
		expect(toolAfterInk('fill')).toBe('fill');
		expect(toolAfterInk('pen')).toBe('pen');
	});

	it('leaves the bucket for the pen as a thickness is picked, and keeps the eraser', () => {
		expect(toolAfterThickness('fill')).toBe('pen');
		expect(toolAfterThickness('eraser')).toBe('eraser');
		expect(toolAfterThickness('pen')).toBe('pen');
	});

	it('takes the eraser or the bucket on a press, and puts it down on the next', () => {
		expect(toolAfterPress('pen', 'fill')).toBe('fill');
		expect(toolAfterPress('eraser', 'fill')).toBe('fill');
		expect(toolAfterPress('fill', 'fill')).toBe('pen');
		expect(toolAfterPress('fill', 'eraser')).toBe('eraser');
		expect(toolAfterPress('eraser', 'eraser')).toBe('pen');
	});

	it('makes a line, an eraser’s line or a fill in the ink picked', () => {
		expect(styleOf('pen', 3, 2)).toEqual({ ink: 3, thickness: 2, eraser: false });
		expect(styleOf('eraser', 3, 2)).toEqual({ ink: 3, thickness: 2, eraser: true });
		expect(styleOf('fill', 3, 2)).toEqual({ ink: 3, thickness: FILL, eraser: false });
	});
});
