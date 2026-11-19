import { describe, expect, it } from 'vitest';
import { heldButtons, type PadState } from './mapping';

/** A gamepad with 17 buttons, the standard count, holding the ones at these indices. */
function pad(held: readonly number[], mapping = 'standard'): PadState {
	return {
		mapping,
		buttons: Array.from({ length: 17 }, (_, index) => ({ pressed: held.includes(index) })),
	};
}

describe('heldButtons', () => {
	it('reads A, B and the d-pad from the standard mapping', () => {
		expect(heldButtons([pad([0])])).toEqual(new Set(['a']));
		expect(heldButtons([pad([1])])).toEqual(new Set(['b']));
		expect(heldButtons([pad([12, 13, 14, 15])])).toEqual(new Set(['up', 'down', 'left', 'right']));
	});

	it('reads the shoulder buttons from the standard mapping', () => {
		expect(heldButtons([pad([4])])).toEqual(new Set(['lb']));
		expect(heldButtons([pad([5])])).toEqual(new Set(['rb']));
	});

	it('ignores the buttons the app doesn’t use', () => {
		expect(heldButtons([pad([2, 3, 6, 7, 9, 16])])).toEqual(new Set());
	});

	it('joins the buttons held across gamepads', () => {
		expect(heldButtons([pad([0]), pad([15])])).toEqual(new Set(['a', 'right']));
	});

	it('leaves out a gamepad the browser has no mapping for', () => {
		expect(heldButtons([pad([0, 12], '')])).toEqual(new Set());
	});

	it('reads a gamepad with fewer buttons than the standard', () => {
		expect(heldButtons([{ mapping: 'standard', buttons: [{ pressed: true }] }])).toEqual(
			new Set(['a']),
		);
	});

	it('reads nothing from no gamepads', () => {
		expect(heldButtons([])).toEqual(new Set());
	});
});
