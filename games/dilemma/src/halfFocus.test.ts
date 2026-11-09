import type { DilemmaSide } from '@partydita/protocol';
import { describe, expect, it, vi, type Mock } from 'vitest';
import { halfFocus } from './halfFocus';

/** A page with no DOM: what has the focus, and a dilemma's two halves on it. */
function fakePage() {
	const body = { tagName: 'BODY' };
	const page = { body, activeElement: body as unknown };
	const halfOf = (side: DilemmaSide) => {
		const focus = vi.fn();
		const half = { tagName: 'BUTTON', dataset: { half: String(side) }, focus };
		focus.mockImplementation(() => void (page.activeElement = half));
		return half as unknown as HTMLElement & { readonly focus: Mock };
	};
	/** A new dilemma's halves, drawn. */
	const draw = () => [halfOf(0), halfOf(1)] as const;
	return {
		page: page as unknown as Document,
		draw,
		focusOn: (element: unknown) => void (page.activeElement = element),
		/** The focused half goes as its dilemma does, and the focus falls to the page. */
		drop: () => void (page.activeElement = body),
	};
}

const HEADER_BUTTON = { tagName: 'BUTTON', dataset: {} } as unknown as HTMLElement;

describe('the focus on a half, from one dilemma to the next', () => {
	it('goes to the half in the same place on the next dilemma, through the reveal', () => {
		for (const side of [0, 1] as const) {
			const focus = halfFocus();
			const { page, draw, focusOn, drop } = fakePage();
			const first = draw();
			focusOn(first[side]);
			focus.moved(first[side]);
			drop();
			const next = draw();
			focus.restore(page, (at) => next[at]);
			expect(next[side].focus, String(side)).toHaveBeenCalledOnce();
			expect(next[1 - side]?.focus, String(side)).not.toHaveBeenCalled();
		}
	});

	it('keeps going there, dilemma after dilemma', () => {
		const focus = halfFocus();
		const { page, draw, focusOn, drop } = fakePage();
		const first = draw();
		focusOn(first[1]);
		focus.moved(first[1]);
		for (let n = 0; n < 3; n++) {
			drop();
			const next = draw();
			focus.restore(page, (at) => next[at]);
			expect(next[1].focus).toHaveBeenCalledOnce();
			// The focus coming back to the half is a move to it too.
			focus.moved(next[1]);
		}
	});

	it('goes nowhere where no half had the focus', () => {
		const focus = halfFocus();
		const { page, draw } = fakePage();
		const next = draw();
		focus.restore(page, (at) => next[at]);
		expect(next[0].focus).not.toHaveBeenCalled();
		expect(next[1].focus).not.toHaveBeenCalled();
	});

	it('goes nowhere once the focus moved on from the half, as to the header', () => {
		const focus = halfFocus();
		const { page, draw, focusOn, drop } = fakePage();
		const first = draw();
		focus.moved(first[0]);
		focusOn(HEADER_BUTTON);
		focus.moved(HEADER_BUTTON);
		drop();
		const next = draw();
		focus.restore(page, (at) => next[at]);
		expect(next[0].focus).not.toHaveBeenCalled();
	});

	it('never takes the focus from what has it now, as a dialog’s button', () => {
		const focus = halfFocus();
		const { page, draw, focusOn } = fakePage();
		const first = draw();
		focus.moved(first[0]);
		focusOn({ tagName: 'BUTTON' });
		const next = draw();
		focus.restore(page, (at) => next[at]);
		expect(next[0].focus).not.toHaveBeenCalled();
	});

	it('goes nowhere where the new dilemma draws no half there', () => {
		const focus = halfFocus();
		const { page, draw, drop } = fakePage();
		focus.moved(draw()[1]);
		drop();
		expect(() => focus.restore(page, () => null)).not.toThrow();
	});
});
