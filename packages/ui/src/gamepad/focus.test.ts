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

/** An element the controls may be in: its parent, and whether it scrolls what overflows it. */
interface FakeParent {
	readonly parentElement: FakeParent | null;
	readonly overflow: string;
	contains(other: { parentElement: FakeParent | null }): boolean;
	getBoundingClientRect(): Rect;
	readonly clientLeft: number;
	readonly clientTop: number;
	readonly clientWidth: number;
	readonly clientHeight: number;
}

/** Whether `other` is `parent`, or in it. */
function within(parent: unknown, other: { parentElement: FakeParent | null }): boolean {
	for (let at: unknown = other; at; at = (at as { parentElement: unknown }).parentElement) {
		if (at === parent) return true;
	}
	return false;
}

/** A page with no DOM: what the focus reads of a window, with its controls. */
function fakePage() {
	const body = {};
	const controls: ReturnType<typeof fakeControl>[] = [];
	const document = {
		body,
		activeElement: body as unknown,
		querySelectorAll: () => controls,
	};
	const window = {
		document,
		innerWidth: 800,
		innerHeight: 600,
		getComputedStyle: (element: FakeParent) => ({
			overflowX: element.overflow,
			overflowY: element.overflow,
		}),
	};

	/** A control laid out in `boxes`, one per line it takes, which `bounds` encloses. */
	function fakeControl(boxes: readonly Rect[], bounds: Rect, parentElement: FakeParent | null) {
		const control = {
			tabIndex: 0,
			parentElement,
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
		/** A control laid out in a single box, in `parent` where given. */
		add(rect: Rect, parent: FakeParent | null = null) {
			return this.addLaidOut({ boxes: [rect], bounds: rect }, parent);
		},
		addLaidOut(
			{ boxes, bounds }: { boxes: readonly Rect[]; bounds: Rect },
			parent: FakeParent | null = null,
		) {
			const control = fakeControl(boxes, bounds, parent);
			controls.push(control);
			return control;
		},
		/**
		 * A part of the page in `rect`, which scrolls what overflows it, as `overflow: auto` does, or
		 * lets it show, in `parent` where given.
		 */
		part(rect: Rect, overflow: 'auto' | 'visible', parent: FakeParent | null = null): FakeParent {
			const part: FakeParent = {
				parentElement: parent,
				overflow,
				contains: (other) => within(part, other),
				getBoundingClientRect: () => rect,
				clientLeft: 0,
				clientTop: 0,
				clientWidth: rect.right - rect.left,
				clientHeight: rect.bottom - rect.top,
			};
			return part;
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

// A dialog whose card scrolls in its upper part, with choices under it: what the card scrolls out
// of sight below lies, on screen, behind and under the choices.
describe('moveFocus, with a part of the page that scrolls', () => {
	function dialog() {
		const page = fakePage();
		const frame = page.part(box(0, 0, 300, 600), 'auto');
		const card = page.part(box(0, 0, 300, 400), 'auto', frame);
		return { page, frame, card };
	}

	it('passes over a control the part scrolled out of sight, from outside it', () => {
		const { page, frame, card } = dialog();
		page.add(box(104, 466, 92, 60), card);
		const first = page.add(box(0, 420, 300, 44), frame);
		const second = page.add(box(0, 472, 300, 44), frame);
		first.focus();
		moveFocus(page.window, 'down');
		expect(page.active()).toBe(second);
	});

	it('goes on within the part, out of sight too, before going out of it', () => {
		const { page, frame, card } = dialog();
		const tile = page.add(box(100, 330, 92, 60), card);
		const next = page.add(box(100, 431, 92, 60), card);
		page.add(box(0, 420, 300, 44), frame);
		tile.focus();
		moveFocus(page.window, 'down');
		expect(page.active()).toBe(next);
	});

	it('goes out of the part once nothing in it lies that way', () => {
		const { page, frame, card } = dialog();
		const tile = page.add(box(100, 330, 92, 60), card);
		const choice = page.add(box(0, 420, 300, 44), frame);
		tile.focus();
		moveFocus(page.window, 'down');
		expect(page.active()).toBe(choice);
	});

	it('reaches a control in sight in the part from outside it, as any other', () => {
		const { page, frame, card } = dialog();
		const seen = page.add(box(100, 300, 92, 60), card);
		page.add(box(100, 700, 92, 60), card);
		const choice = page.add(box(0, 420, 300, 44), frame);
		choice.focus();
		moveFocus(page.window, 'up');
		expect(page.active()).toBe(seen);
	});

	it('reaches one out of sight, as if at the part’s edge, where nothing in sight lies that way', () => {
		const { page, frame, card } = dialog();
		const hidden = page.add(box(100, 700, 92, 60), card);
		const choice = page.add(box(0, 420, 300, 44), frame);
		choice.focus();
		moveFocus(page.window, 'up');
		expect(page.active()).toBe(hidden);
	});

	it('lands a first press on a control in sight, not on one scrolled out of it', () => {
		const { page, frame, card } = dialog();
		page.add(box(100, -200, 92, 60), card);
		const top = page.add(box(100, 100, 92, 60), card);
		page.add(box(0, 420, 300, 44), frame);
		moveFocus(page.window, 'down');
		expect(page.active()).toBe(top);
	});

	it('hides nothing in a part that lets what overflows it show', () => {
		const page = fakePage();
		const part = page.part(box(0, 0, 300, 400), 'visible');
		const below = page.add(box(104, 466, 92, 60), part);
		const first = page.add(box(0, 420, 300, 44));
		page.add(box(0, 472, 300, 44));
		first.focus();
		moveFocus(page.window, 'down');
		expect(page.active()).toBe(below);
	});
});
