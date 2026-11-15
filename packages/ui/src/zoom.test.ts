import { describe, expect, it } from 'vitest';
import { drawsZoom, zoomOf } from './zoom';

/** An element in a chain of ancestors, each with its own zoom as the browser computes it. */
function chain(zooms: readonly string[]): Element {
	const styles = new Map<object, string>();
	let parent: object | null = null;
	for (const zoom of zooms) {
		const element: object = { parentElement: parent, ownerDocument: undefined };
		styles.set(element, zoom);
		parent = element;
	}
	const view = { getComputedStyle: (element: object) => ({ zoom: styles.get(element) ?? '' }) };
	for (const element of styles.keys()) {
		Object.assign(element, { ownerDocument: { defaultView: view } });
	}
	return parent as Element;
}

describe('zoomOf', () => {
	it('is 1 where nothing zooms, or the browser knows no zoom', () => {
		expect(zoomOf(chain(['1', '1', '1']))).toBe(1);
		expect(zoomOf(chain(['', 'normal']))).toBe(1);
	});

	it('is the page’s zoom inside it, as on a big screen', () => {
		expect(zoomOf(chain(['1.25', '1', '1']))).toBe(1.25);
	});

	it('takes every zoom on the way, as one that undoes the page’s', () => {
		expect(zoomOf(chain(['1.25', '0.8', '1']))).toBeCloseTo(1);
	});

	it('is 1 for an element with no window, as a test draws it', () => {
		const element = { parentElement: null, ownerDocument: { defaultView: null } };
		expect(zoomOf(element as unknown as Element)).toBe(1);
	});
});

/** A page whose element, zoomed in, the browser reads off the screen as `box` says. */
function fakeDocument(box: (style: Record<string, string>) => object, innerHeight = 1000) {
	const appended: unknown[] = [];
	const document = {
		defaultView: { innerHeight },
		body: { append: (element: unknown) => appended.push(element) },
		createElement: () => {
			const style: Record<string, string> = {};
			const element = {
				style,
				getBoundingClientRect: () => box(style),
				remove: () => appended.splice(appended.indexOf(element), 1),
			};
			return element;
		},
	};
	return { document: document as unknown as Document, appended };
}

describe('drawsZoom', () => {
	it('says yes where an element’s lengths and box grow with its zoom, as the standard says', () => {
		const { document, appended } = fakeDocument(() => ({
			left: 20,
			top: 20,
			width: 20,
			height: 200,
		}));
		expect(drawsZoom(document)).toBe(true);
		expect(appended).toEqual([]);
	});

	it('says no where its box stays its own size, or moves short of its place', () => {
		const own = fakeDocument(() => ({ left: 10, top: 10, width: 10, height: 100 }));
		expect(drawsZoom(own.document)).toBe(false);
		const halfway = fakeDocument(() => ({ left: 10, top: 10, width: 20, height: 200 }));
		expect(drawsZoom(halfway.document)).toBe(false);
		expect(own.appended).toEqual([]);
	});

	it('says no where the viewport’s units don’t grow with it', () => {
		const { document } = fakeDocument(() => ({ left: 20, top: 20, width: 20, height: 100 }));
		expect(drawsZoom(document)).toBe(false);
	});

	it('asks of an element zoomed in, unseen, that takes no press', () => {
		let asked: Record<string, string> = {};
		const { document } = fakeDocument((style) => {
			asked = { ...style };
			return { left: 20, top: 20, width: 20, height: 200 };
		});
		drawsZoom(document);
		expect(asked).toMatchObject({ zoom: '2', visibility: 'hidden', pointerEvents: 'none' });
	});
});
