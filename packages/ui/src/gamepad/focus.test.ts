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

/**
 * An element the controls may be in: its parent, whether it scrolls what overflows it, and whether it
 * sticks to the edge of what scrolls it.
 */
interface FakeParent {
	readonly parentElement: FakeParent | null;
	readonly overflow: string;
	readonly position: string;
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
		// A control is laid out as any element is: it scrolls nothing, and it stays in its place.
		getComputedStyle: (element: Partial<FakeParent>) => ({
			overflowX: element.overflow ?? 'visible',
			overflowY: element.overflow ?? 'visible',
			position: element.position ?? 'static',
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
		 * lets it show, in `parent` where given; drawn at `zoom`, as the page on a big screen, its
		 * box on the screen and its inner size in its own pixels.
		 */
		part(
			rect: Rect,
			overflow: 'auto' | 'visible',
			parent: FakeParent | null = null,
			position: 'static' | 'sticky' = 'static',
			zoom = 1,
		): FakeParent {
			const part: FakeParent = {
				parentElement: parent,
				overflow,
				position,
				contains: (other) => within(part, other),
				getBoundingClientRect: () => rect,
				clientLeft: 0,
				clientTop: 0,
				clientWidth: (rect.right - rect.left) / zoom,
				clientHeight: (rect.bottom - rect.top) / zoom,
			};
			const zoomed = (element: unknown) => ({ zoom: element === part ? String(zoom) : '1' });
			return Object.assign(part, { ownerDocument: { defaultView: { getComputedStyle: zoomed } } });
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

	it('takes what a part drawn bigger shows at the screen’s size, as on a big screen', () => {
		const page = fakePage();
		const card = page.part(box(0, 0, 375, 500), 'auto', null, 'static', 1.25);
		page.add(box(100, 100, 92, 60), card);
		// Past the 400 own pixels the card's inner height is, but within the 500 it shows.
		const low = page.add(box(100, 420, 92, 60), card);
		const choice = page.add(box(0, 520, 300, 44));
		choice.focus();
		moveFocus(page.window, 'up');
		expect(page.active()).toBe(low);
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

// A lobby taller than what shows of it, in a part that scrolls, at its top: its Start bar sticks to
// the part's foot, over the lobby's end, and the way back follows the lobby, out of sight below.
// What the part scrolled out of sight under the bar comes before the bar in the lobby.
describe('moveFocus, from what sticks to the edge of a part that scrolls', () => {
	function lobby() {
		const page = fakePage();
		const region = page.part(box(0, 0, 800, 600), 'auto');
		const column = page.part(box(0, 0, 800, 1100), 'visible', region);
		const seen = page.add(box(100, 400, 600, 44), column);
		const hidden = page.add(box(100, 640, 600, 44), column);
		const bar = page.part(box(0, 520, 800, 80), 'visible', column, 'sticky');
		const start = page.add(box(150, 536, 500, 44), bar);
		const back = page.add(box(300, 1140, 200, 44), region);
		return { page, column, bar, seen, hidden, start, back };
	}

	it('goes down to what follows the lobby, not to what scrolls under the bar', () => {
		const { page, start, back } = lobby();
		start.focus();
		moveFocus(page.window, 'down');
		expect(page.active()).toBe(back);
	});

	it('goes up to the nearest control in sight above it, as ever', () => {
		const { page, start, seen } = lobby();
		start.focus();
		moveFocus(page.window, 'up');
		expect(page.active()).toBe(seen);
	});

	it('still reaches the bar from what scrolls under it, once in sight above it', () => {
		const { page, start, hidden } = lobby();
		hidden.focus();
		// As the browser scrolls it into sight, clear of the bar.
		Object.assign(hidden, { getBoundingClientRect: () => box(100, 460, 600, 44) });
		moveFocus(page.window, 'down');
		expect(page.active()).toBe(start);
	});

	it('goes down to what scrolls under the bar before the bar, which follows it in the lobby', () => {
		const { page, seen, hidden } = lobby();
		seen.focus();
		moveFocus(page.window, 'down');
		expect(page.active()).toBe(hidden);
	});

	it('goes down to the bar past what lies between them in the lobby another way', () => {
		const page = fakePage();
		const region = page.part(box(0, 0, 800, 600), 'auto');
		const left = page.add(box(100, 400, 280, 44), region);
		page.add(box(420, 400, 280, 44), region);
		const bar = page.part(box(0, 520, 800, 80), 'visible', region, 'sticky');
		const start = page.add(box(150, 536, 500, 44), bar);
		left.focus();
		moveFocus(page.window, 'down');
		expect(page.active()).toBe(start);
	});

	it('goes down to the bar where what lies between them can’t be reached that way', () => {
		const page = fakePage();
		const region = page.part(box(0, 0, 800, 600), 'auto');
		const left = page.add(box(100, 300, 280, 44), region);
		// Beside it, a part that scrolls on its own, ending level with it: what it hides below counts
		// as if at its foot, which lies no lower than the focus.
		const side = page.part(box(400, 100, 400, 230), 'auto', region);
		page.add(box(450, 700, 280, 44), side);
		const bar = page.part(box(0, 520, 800, 80), 'visible', region, 'sticky');
		const start = page.add(box(150, 536, 500, 44), bar);
		left.focus();
		moveFocus(page.window, 'down');
		expect(page.active()).toBe(start);
	});

	it('goes up to what scrolled under a header stuck to its top before the header', () => {
		const page = fakePage();
		page.add(box(700, 0, 80, 40));
		const region = page.part(box(0, 60, 800, 540), 'auto');
		const header = page.part(box(0, 60, 800, 60), 'visible', region, 'sticky');
		page.add(box(700, 70, 80, 40), header);
		const under = page.add(box(700, 10, 80, 40), region);
		const low = page.add(box(700, 200, 80, 40), region);
		low.focus();
		moveFocus(page.window, 'up');
		expect(page.active()).toBe(under);
	});

	it('goes by their boxes among what sticks with it, whatever their order', () => {
		const page = fakePage();
		const region = page.part(box(0, 0, 800, 600), 'auto');
		page.add(box(100, 640, 600, 44), region);
		// Laid out from the right, as a row in reverse.
		const bar = page.part(box(0, 520, 800, 80), 'visible', region, 'sticky');
		const start = page.add(box(400, 536, 300, 44), bar);
		const leave = page.add(box(50, 536, 300, 44), bar);
		start.focus();
		moveFocus(page.window, 'left');
		expect(page.active()).toBe(leave);
	});

	it('goes up out of the part from a header stuck to its top, not to what scrolled under it', () => {
		const page = fakePage();
		const gear = page.add(box(700, 0, 80, 40));
		const region = page.part(box(0, 60, 800, 540), 'auto');
		const header = page.part(box(0, 60, 800, 60), 'visible', region, 'sticky');
		const close = page.add(box(700, 70, 80, 40), header);
		page.add(box(700, 10, 80, 40), region);
		page.add(box(700, 200, 80, 40), region);
		close.focus();
		moveFocus(page.window, 'up');
		expect(page.active()).toBe(gear);
	});
});
