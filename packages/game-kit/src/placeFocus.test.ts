import { describe, expect, it, vi, type Mock } from 'vitest';
import { placeFocus } from './placeFocus';

const MARK = 'data-half';

type Control = HTMLElement & { readonly focus: Mock };

/** A page with no DOM: what has the focus, and a round's controls drawn on it, each in its place. */
function fakePage() {
	const body = { tagName: 'BODY', getAttribute: () => null };
	const page = { body, activeElement: body as unknown };
	/** A control in `place` as `mark` marks it, which takes the focus where it's asked to. */
	const controlAt = (place: string, mark = MARK): Control => {
		const focus = vi.fn();
		const control = {
			tagName: 'BUTTON',
			getAttribute: (name: string) => (name === mark ? place : null),
			focus,
		};
		focus.mockImplementation(() => void (page.activeElement = control));
		return control as unknown as Control;
	};
	/**
	 * A new round's controls, drawn in what `restore` is attached to, which finds them by an
	 * attribute (`[name]`), as the page does.
	 */
	const draw = (...controls: readonly Control[]) => ({
		controls,
		within: {
			ownerDocument: page,
			querySelectorAll(selector: string) {
				const name = /^\[([^\]]+)\]$/.exec(selector)?.[1] ?? '';
				return controls.filter((control) => control.getAttribute(name) !== null);
			},
		} as unknown as HTMLElement,
	});
	/** A round of two halves, as a dilemma's. */
	const halves = () => draw(controlAt('0'), controlAt('1'));
	return {
		page: page as unknown as Document,
		controlAt,
		draw,
		halves,
		focusOn: (element: unknown) => void (page.activeElement = element),
		/** The focused control goes as its round does, and the focus falls to the page. */
		drop: () => void (page.activeElement = body),
	};
}

const HEADER_BUTTON = { tagName: 'BUTTON', getAttribute: () => null } as unknown as HTMLElement;

describe('the focus on a control, from one round to the next', () => {
	it('goes to the control in the same place on the next round, through what comes between', () => {
		for (const side of [0, 1] as const) {
			const focus = placeFocus(MARK);
			const { halves, focusOn, drop } = fakePage();
			const first = halves().controls;
			focusOn(first[side]);
			focus.moved(first[side] ?? null);
			drop();
			const next = halves();
			focus.restore(next.within);
			expect(next.controls[side]?.focus, String(side)).toHaveBeenCalledOnce();
			expect(next.controls[1 - side]?.focus, String(side)).not.toHaveBeenCalled();
		}
	});

	it('keeps going there, round after round', () => {
		const focus = placeFocus(MARK);
		const { halves, focusOn, drop } = fakePage();
		const first = halves().controls[1] ?? null;
		focusOn(first);
		focus.moved(first);
		for (let n = 0; n < 3; n++) {
			drop();
			const next = halves();
			focus.restore(next.within);
			expect(next.controls[1]?.focus).toHaveBeenCalledOnce();
			// The focus coming back to the control is a move to it too.
			focus.moved(next.controls[1] ?? null);
		}
	});

	it('takes the focus without scrolling to it', () => {
		const focus = placeFocus(MARK);
		const { halves, drop } = fakePage();
		focus.moved(halves().controls[0] ?? null);
		drop();
		const next = halves();
		focus.restore(next.within);
		expect(next.controls[0]?.focus).toHaveBeenCalledWith({ preventScroll: true });
	});

	it('follows places named in words, as a hand’s actions', () => {
		const focus = placeFocus('data-action');
		const { controlAt, draw, drop } = fakePage();
		const hand = () => draw(controlAt('hit', 'data-action'), controlAt('stand', 'data-action'));
		focus.moved(hand().controls[1] ?? null);
		drop();
		const next = hand();
		focus.restore(next.within);
		expect(next.controls[1]?.focus).toHaveBeenCalledOnce();
		expect(next.controls[0]?.focus).not.toHaveBeenCalled();
	});

	it('goes nowhere where no control had the focus', () => {
		const focus = placeFocus(MARK);
		const { halves } = fakePage();
		const next = halves();
		focus.restore(next.within);
		expect(next.controls[0]?.focus).not.toHaveBeenCalled();
		expect(next.controls[1]?.focus).not.toHaveBeenCalled();
	});

	it('goes nowhere once the focus moved on from the control, as to the header', () => {
		const focus = placeFocus(MARK);
		const { halves, focusOn, drop } = fakePage();
		focus.moved(halves().controls[0] ?? null);
		focusOn(HEADER_BUTTON);
		focus.moved(HEADER_BUTTON);
		drop();
		const next = halves();
		focus.restore(next.within);
		expect(next.controls[0]?.focus).not.toHaveBeenCalled();
	});

	it('goes nowhere once the focus moved on to a control marked otherwise', () => {
		const focus = placeFocus(MARK);
		const { halves, controlAt, focusOn, drop } = fakePage();
		focus.moved(halves().controls[0] ?? null);
		const other = controlAt('0', 'data-other');
		focusOn(other);
		focus.moved(other);
		drop();
		const next = halves();
		focus.restore(next.within);
		expect(next.controls[0]?.focus).not.toHaveBeenCalled();
	});

	it('goes to the place the focus moved to meanwhile, the other control', () => {
		const focus = placeFocus(MARK);
		const { halves, focusOn, drop } = fakePage();
		const first = halves().controls;
		focus.moved(first[0] ?? null);
		focusOn(first[1]);
		focus.moved(first[1] ?? null);
		drop();
		const next = halves();
		focus.restore(next.within);
		expect(next.controls[1]?.focus).toHaveBeenCalledOnce();
		expect(next.controls[0]?.focus).not.toHaveBeenCalled();
	});

	it('goes to the place the focus came back to meanwhile, after the header', () => {
		const focus = placeFocus(MARK);
		const { halves, focusOn, drop } = fakePage();
		const first = halves().controls;
		focus.moved(first[0] ?? null);
		focusOn(HEADER_BUTTON);
		focus.moved(HEADER_BUTTON);
		focusOn(first[1]);
		focus.moved(first[1] ?? null);
		drop();
		const next = halves();
		focus.restore(next.within);
		expect(next.controls[1]?.focus).toHaveBeenCalledOnce();
	});

	it('never takes the focus from what has it now, as a dialog’s button', () => {
		const focus = placeFocus(MARK);
		const { halves, focusOn } = fakePage();
		focus.moved(halves().controls[0] ?? null);
		focusOn({ tagName: 'BUTTON', getAttribute: () => null });
		const next = halves();
		focus.restore(next.within);
		expect(next.controls[0]?.focus).not.toHaveBeenCalled();
	});

	it('goes nowhere where the next round draws no control there', () => {
		const focus = placeFocus(MARK);
		const { halves, controlAt, draw, drop } = fakePage();
		focus.moved(halves().controls[1] ?? null);
		drop();
		const next = draw(controlAt('0'));
		expect(() => focus.restore(next.within)).not.toThrow();
		expect(next.controls[0]?.focus).not.toHaveBeenCalled();
		expect(() => focus.restore(draw().within)).not.toThrow();
	});
});
