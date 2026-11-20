import { describe, expect, it } from 'vitest';
import { keepFocusClear, RING_ROOM } from './focusClear';

type Overflow = 'visible' | 'clip' | 'hidden' | 'auto' | 'scroll';

/** An element's inline style, as much of it as the foot sets. */
function fakeStyle() {
	const properties = new Map<string, string>();
	return {
		scrollPaddingBottom: '',
		setProperty: (name: string, value: string) => void properties.set(name, value),
		removeProperty: (name: string) => void properties.delete(name),
		getPropertyValue: (name: string) => properties.get(name) ?? '',
	};
}

/** A page with no DOM: what the foot reads of its ancestors, their overflow and its own height. */
function fakePage({ observes = true } = {}) {
	const observers: { fit: () => void; watched: unknown[]; boxes: unknown[]; on: boolean }[] = [];
	const overflows = new Map<unknown, Overflow>();
	const paddings = new Map<unknown, string>();
	const root = { parentElement: null, style: fakeStyle() };
	const document = {
		documentElement: root,
		defaultView: {
			getComputedStyle: (element: unknown) => ({
				overflowY: overflows.get(element) ?? 'visible',
				paddingBottom: paddings.get(element) ?? '0px',
			}),
			...(observes
				? {
						ResizeObserver: class {
							readonly entry;
							constructor(fit: () => void) {
								this.entry = { fit, watched: [] as unknown[], boxes: [] as unknown[], on: true };
								observers.push(this.entry);
							}
							observe(target: unknown, options?: { box?: string }) {
								this.entry.watched.push(target);
								this.entry.boxes.push(options?.box ?? 'content-box');
							}
							disconnect() {
								this.entry.on = false;
							}
						},
					}
				: {}),
		},
	};

	/** An element in `parent`, which lets what overflows it show unless told otherwise. */
	function element(parent: object | null, overflow: Overflow = 'visible') {
		const made = {
			parentElement: parent,
			ownerDocument: document,
			style: fakeStyle(),
			offsetHeight: 0,
		};
		overflows.set(made, overflow);
		return made;
	}

	return {
		root,
		element,
		/** Gives `element` a bottom padding of its own, as its style would. */
		pad: (element: object, bottom: string) => void paddings.set(element, bottom),
		/** Tells every observer still on that what it watches changed size. */
		resize: () => observers.filter(({ on }) => on).forEach(({ fit }) => fit()),
		observers,
		foot(parent: object, height: number) {
			const foot = element(parent);
			foot.offsetHeight = height;
			return foot;
		},
	};
}

const asElement = (fake: object) => fake as unknown as HTMLElement;

describe('keepFocusClear', () => {
	it('pads the foot of what it sticks in with its height and room for a focus ring', () => {
		const page = fakePage();
		const scroller = page.element(page.root, 'auto');
		const place = page.element(scroller);
		const lobby = page.element(place);
		const bar = page.foot(lobby, 78);
		keepFocusClear(asElement(bar));
		expect(scroller.style.scrollPaddingBottom).toBe(`${78 + RING_ROOM}px`);
		for (const passed of [place, lobby, page.root])
			expect(passed.style.scrollPaddingBottom).toBe('');
	});

	it('reaches past what scrolls’ own padding at its foot, where a sticky foot stops', () => {
		const page = fakePage();
		const scroller = page.element(page.root, 'auto');
		page.pad(scroller, '20px');
		const bar = page.foot(page.element(scroller), 78);
		keepFocusClear(asElement(bar));
		expect(scroller.style.scrollPaddingBottom).toBe(`${78 + 20 + RING_ROOM}px`);
		expect(bar.style.getPropertyValue('--focus-clear')).toBe(`${78 + 20 + RING_ROOM}px`);
	});

	it('tells its own controls as much, for the focus on them, always in sight, to scroll nothing', () => {
		const page = fakePage();
		const scroller = page.element(page.root, 'auto');
		const bar = page.foot(scroller, 78);
		keepFocusClear(asElement(bar));
		expect(bar.style.getPropertyValue('--focus-clear')).toBe(`${78 + RING_ROOM}px`);
		expect(bar.style.scrollPaddingBottom).toBe('');
	});

	it('sticks where a sticky element does: the nearest ancestor that clips, scrolled or not', () => {
		const page = fakePage();
		const outer = page.element(page.root, 'auto');
		const clipping = page.element(outer, 'hidden');
		const bar = page.foot(page.element(clipping, 'clip'), 60);
		keepFocusClear(asElement(bar));
		expect(clipping.style.scrollPaddingBottom).toBe(`${60 + RING_ROOM}px`);
		expect(outer.style.scrollPaddingBottom).toBe('');
	});

	it('pads the page’s root where nothing it’s in scrolls', () => {
		const page = fakePage();
		const bar = page.foot(page.element(page.root), 52);
		keepFocusClear(asElement(bar));
		expect(page.root.style.scrollPaddingBottom).toBe(`${52 + RING_ROOM}px`);
	});

	it('follows its height as what it holds changes, as why the room didn’t start', () => {
		const page = fakePage();
		const scroller = page.element(page.root, 'scroll');
		const bar = page.foot(scroller, 78);
		keepFocusClear(asElement(bar));
		expect(page.observers.map(({ watched }) => watched)).toEqual([[bar]]);
		bar.offsetHeight = 104;
		page.resize();
		expect(scroller.style.scrollPaddingBottom).toBe(`${104 + RING_ROOM}px`);
		expect(bar.style.getPropertyValue('--focus-clear')).toBe(`${104 + RING_ROOM}px`);
	});

	it('follows its whole height, its padding too, which the bar alone changes at a breakpoint', () => {
		const page = fakePage();
		const bar = page.foot(page.element(page.root, 'auto'), 78);
		keepFocusClear(asElement(bar));
		expect(page.observers.map(({ boxes }) => boxes)).toEqual([['border-box']]);
	});

	it('gives what it’s in its own padding back once it’s gone, and stops following its height', () => {
		const page = fakePage();
		const scroller = page.element(page.root, 'auto');
		scroller.style.scrollPaddingBottom = '4px';
		const bar = page.foot(scroller, 78);
		const stop = keepFocusClear(asElement(bar));
		stop();
		expect(scroller.style.scrollPaddingBottom).toBe('4px');
		expect(bar.style.getPropertyValue('--focus-clear')).toBe('');
		expect(page.observers.every(({ on }) => !on)).toBe(true);
	});

	it('pads it once where the browser can’t follow a size', () => {
		const page = fakePage({ observes: false });
		const scroller = page.element(page.root, 'auto');
		const stop = keepFocusClear(asElement(page.foot(scroller, 78)));
		expect(scroller.style.scrollPaddingBottom).toBe(`${78 + RING_ROOM}px`);
		stop();
		expect(scroller.style.scrollPaddingBottom).toBe('');
	});
});
