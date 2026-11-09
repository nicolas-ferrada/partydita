import { describe, expect, it } from 'vitest';
import { focusedControl, moveFocus, reachableControls } from './focus';
import type { Rect } from './spatial';

/** A box from its top left corner and its size. */
function box(left: number, top: number, width = 100, height = 40): Rect {
	return { left, top, right: left + width, bottom: top + height };
}

// What a browser reads of an element that isn't displayed, as one inside a part of the page with
// display: none: no boxes, and an empty one at the page's top left corner around them.
const NOT_DISPLAYED = { boxes: [], bounds: box(0, 0, 0, 0) };

/** A page with no DOM: what the focus reads of a window, with its controls. */
function fakePage() {
	const body = {};
	const controls: ReturnType<typeof fakeControl>[] = [];
	const document = {
		body,
		activeElement: body as unknown,
		querySelectorAll: () => controls,
	};
	const window = { document, innerWidth: 800, innerHeight: 600 };

	/** A control laid out in `boxes`, one per line it takes, which `bounds` encloses. */
	function fakeControl(boxes: readonly Rect[], bounds: Rect) {
		const control = {
			tabIndex: 0,
			matches: () => false,
			closest: () => null,
			getClientRects: () => boxes,
			getBoundingClientRect: () => bounds,
			focus: () => void (document.activeElement = control),
		};
		return control;
	}

	return {
		window: window as unknown as Window,
		document: document as unknown as Document,
		active: () => document.activeElement,
		/** A control laid out in a single box. */
		add(rect: Rect) {
			return this.addLaidOut({ boxes: [rect], bounds: rect });
		},
		addLaidOut({ boxes, bounds }: { boxes: readonly Rect[]; bounds: Rect }) {
			const control = fakeControl(boxes, bounds);
			controls.push(control);
			return control;
		},
	};
}

describe('reachableControls', () => {
	it('takes a control laid out on the page', () => {
		const page = fakePage();
		const button = page.add(box(100, 100));
		expect(reachableControls(page.document)).toEqual([button]);
	});

	it('leaves out a control that isn’t displayed, whose box is empty at the page’s corner', () => {
		const page = fakePage();
		const button = page.add(box(100, 100));
		page.addLaidOut(NOT_DISPLAYED);
		expect(reachableControls(page.document)).toEqual([button]);
	});

	it('leaves out a control laid out with an empty box, which shows nothing to press', () => {
		const page = fakePage();
		const button = page.add(box(100, 100));
		page.add(box(0, 0, 0, 0));
		page.add(box(300, 100, 0, 40));
		page.add(box(300, 200, 100, 0));
		expect(reachableControls(page.document)).toEqual([button]);
	});

	it('takes a control over two lines, whose box encloses both', () => {
		const page = fakePage();
		const link = page.addLaidOut({
			boxes: [box(600, 100, 150, 20), box(0, 120, 80, 20)],
			bounds: { left: 0, top: 100, right: 750, bottom: 140 },
		});
		expect(reachableControls(page.document)).toEqual([link]);
	});
});

describe('focusedControl', () => {
	it('is none while the focused control has an empty box', () => {
		const page = fakePage();
		page.add(box(100, 100));
		page.add(box(0, 0, 0, 0)).focus();
		expect(focusedControl(page.document)).toBeUndefined();
	});
});

describe('moveFocus', () => {
	it('lands a first press down on the topmost control on screen, not on one not displayed', () => {
		const page = fakePage();
		page.addLaidOut(NOT_DISPLAYED);
		const top = page.add(box(300, 50));
		page.add(box(300, 150));
		moveFocus(page.window, 'down');
		expect(page.active()).toBe(top);
	});

	it('lands a first press down on a control on screen, not on an empty box at the corner', () => {
		const page = fakePage();
		page.add(box(0, 0, 0, 0));
		const top = page.add(box(300, 50));
		moveFocus(page.window, 'down');
		expect(page.active()).toBe(top);
	});

	it('passes over an empty box in line, to the next control on screen that way', () => {
		const page = fakePage();
		const start = page.add(box(300, 50));
		page.add(box(350, 100, 0, 0));
		const next = page.add(box(300, 200));
		start.focus();
		moveFocus(page.window, 'down');
		expect(page.active()).toBe(next);
	});

	it('keeps the focus where only controls with no box or an empty one lie that way', () => {
		const page = fakePage();
		const start = page.add(box(300, 50));
		page.addLaidOut(NOT_DISPLAYED);
		page.add(box(350, 0, 0, 0));
		start.focus();
		moveFocus(page.window, 'up');
		expect(page.active()).toBe(start);
	});
});
