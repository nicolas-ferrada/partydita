import { afterEach, describe, expect, it, vi } from 'vitest';
import { needsOwnFocus, reachWhileScrolling, scrollFocused, type FocusedPart } from './scrollReach';

/** A control as the d-pad's reach reads it: one that takes the focus, or one that's disabled. */
function control({ disabled = false, tabIndex = 0 } = {}) {
	return {
		tabIndex,
		matches: (selector: string) => disabled && selector === ':disabled',
		closest: () => null,
		getBoundingClientRect: () => ({ left: 0, top: 0, right: 100, bottom: 40 }),
	};
}

/** A part 300 px tall holding `height` px, its controls, scrolled `scrollTop` down. */
function part(height: number, controls: readonly unknown[] = [], scrollTop = 0): FocusedPart {
	const fake = {
		scrollWidth: 400,
		scrollHeight: height,
		clientWidth: 400,
		clientHeight: 300,
		scrollTop,
		scrollLeft: 0,
		querySelectorAll: () => controls,
		scrollBy({ top = 0, left = 0 }: ScrollToOptions) {
			fake.scrollTop = Math.min(Math.max(fake.scrollTop + top, 0), height - 300);
			fake.scrollLeft += left;
		},
	};
	return fake as unknown as FocusedPart;
}

const SCROLLS = { overflowX: 'hidden', overflowY: 'auto' };

/** A page whose focus is on `focused`, styled as `style` says. */
const page = (focused: unknown, style = SCROLLS) => ({
	document: { activeElement: focused as Element },
	getComputedStyle: () => style as CSSStyleDeclaration,
});

describe('needsOwnFocus', () => {
	it('takes the focus while it scrolls with no control in it', () => {
		expect(needsOwnFocus(part(900), SCROLLS)).toBe(true);
		expect(needsOwnFocus(part(900, [control({ tabIndex: -1 })]), SCROLLS)).toBe(true);
		expect(needsOwnFocus(part(900, [control({ disabled: true })]), SCROLLS)).toBe(true);
		// A whole pixel over scrolls, as the browser has it: Chrome's Tab stops on it.
		expect(needsOwnFocus(part(301), SCROLLS)).toBe(true);
	});

	it('takes none while a control in it takes the focus, or it fits', () => {
		expect(needsOwnFocus(part(900, [control()]), SCROLLS)).toBe(false);
		expect(needsOwnFocus(part(300), SCROLLS)).toBe(false);
		// Less than a pixel over is a rounding.
		expect(needsOwnFocus(part(300.5), SCROLLS)).toBe(false);
	});

	it('takes none where it cuts or shows what overflows rather than scroll it', () => {
		expect(needsOwnFocus(part(900), { overflowX: 'hidden', overflowY: 'hidden' })).toBe(false);
		expect(needsOwnFocus(part(900), { overflowX: 'visible', overflowY: 'visible' })).toBe(false);
	});
});

describe('scrollFocused', () => {
	it('scrolls the focused part half of what shows, until all of it has shown that way', () => {
		const focused = part(900);
		expect(scrollFocused(page(focused), 'down')).toBe(true);
		expect(focused.scrollTop).toBe(150);
		expect(scrollFocused(page(focused), 'down')).toBe(true);
		expect(scrollFocused(page(focused), 'down')).toBe(true);
		expect(scrollFocused(page(focused), 'down')).toBe(true);
		expect(focused.scrollTop).toBe(600);
		// At its foot, the d-pad goes on.
		expect(scrollFocused(page(focused), 'down')).toBe(false);
		expect(scrollFocused(page(focused), 'up')).toBe(true);
		expect(focused.scrollTop).toBe(450);
	});

	it('leaves the focus to move where the part doesn’t scroll that way', () => {
		const focused = part(900);
		expect(scrollFocused(page(focused), 'up')).toBe(false);
		expect(scrollFocused(page(focused), 'left')).toBe(false);
		expect(scrollFocused(page(focused), 'right')).toBe(false);
		expect(focused.scrollTop).toBe(0);
	});

	it('leaves a part with controls, and anything else with the focus, to the focus’s moves', () => {
		expect(scrollFocused(page(part(900, [control()])), 'down')).toBe(false);
		expect(scrollFocused(page(control()), 'down')).toBe(false);
		expect(scrollFocused(page(null), 'down')).toBe(false);
	});
});

describe('reachWhileScrolling', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('reads the part again once the cover it came in under lifts, though its size never changed', () => {
		// What watches attributes, told by hand of a change to what it watches.
		const watching = new Map<unknown, () => void>();
		vi.stubGlobal(
			'MutationObserver',
			class {
				readonly #told: () => void;
				constructor(told: () => void) {
					this.#told = told;
				}
				observe(target: unknown) {
					watching.set(target, this.#told);
				}
				disconnect() {
					for (const [target, told] of watching) if (told === this.#told) watching.delete(target);
				}
			},
		);
		vi.stubGlobal(
			'ResizeObserver',
			class {
				observe() {}
				disconnect() {}
			},
		);
		const frames: FrameRequestCallback[] = [];
		const cover = {};
		let covered = true;
		const scroller = {
			...part(300),
			scrollWidth: 719,
			clientWidth: 340,
			tabIndex: -1,
			children: [],
			closest: () => (covered ? cover : null),
			removeAttribute: () => {},
			ownerDocument: {
				defaultView: {
					getComputedStyle: () => ({ overflowX: 'auto', overflowY: 'hidden' }),
					requestAnimationFrame: (frame: FrameRequestCallback) => frames.push(frame),
					cancelAnimationFrame: () => {},
				},
			},
		};
		reachWhileScrolling(scroller as unknown as HTMLElement);
		expect(scroller.tabIndex).toBe(-1);
		covered = false;
		watching.get(cover)?.();
		for (const frame of frames.splice(0)) frame(0);
		expect(scroller.tabIndex).toBe(0);
	});
});
