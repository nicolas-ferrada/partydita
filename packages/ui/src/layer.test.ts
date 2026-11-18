// A layer's focus, with no page: it takes the focus as it opens unless what it holds took it, and
// gives it back to what had it as it closes, once the screen behind is within reach again, or where
// that no longer shows, to the control that shows nearest it.
import { describe, expect, it } from 'vitest';
import { focusedNow, holdFocus, type Layer } from './layer';

/** An element that can take the focus, on the page or no longer. */
class FakeElement {
	focused = 0;
	constructor(
		readonly document: { activeElement: unknown },
		public isConnected = true,
	) {}
	focus(): void {
		this.focused += 1;
		this.document.activeElement = this;
	}
	getClientRects(): unknown[] {
		return [{}];
	}
}

/** A layer, holding the elements given, on a page whose focus is on `active`. */
function setUp(active?: 'inside' | 'behind') {
	const document: { activeElement: unknown; body: unknown } = { activeElement: null, body: {} };
	const behind = new FakeElement(document);
	const inside = new FakeElement(document);
	const layer = Object.assign(new FakeElement(document), {
		ownerDocument: document as Layer['ownerDocument'],
		contains: (other: unknown) => other === inside,
	});
	if (active === 'inside') document.activeElement = inside;
	if (active === 'behind') document.activeElement = behind;
	return { document, behind, inside, layer };
}

/** A promise the test settles, as the screen behind comes within reach. */
function settling() {
	let settle: () => void = () => {};
	const settled = new Promise<void>((resolve) => (settle = resolve));
	return { settled: () => settled, settle };
}

/** Lets what a layer does once the screen behind is within reach happen. */
const settledNow = () => new Promise((resolve) => setTimeout(resolve));

describe('holdFocus', () => {
	it('takes the focus on the layer itself as it opens', () => {
		const { document, behind, layer } = setUp('behind');
		holdFocus(layer, behind, () => Promise.resolve());
		expect(document.activeElement).toBe(layer);
		expect(layer.focused).toBe(1);
	});

	it('leaves the focus where what it holds put it first, as its safe choice', () => {
		const { document, inside, layer } = setUp('inside');
		holdFocus(layer, null, () => Promise.resolve());
		expect(document.activeElement).toBe(inside);
		expect(layer.focused).toBe(0);
	});

	it('gives the focus back to what had it, once the screen behind is within reach', async () => {
		const { document, behind, layer } = setUp('behind');
		const { settled, settle } = settling();
		const release = holdFocus(layer, behind, settled);
		release();
		await Promise.resolve();
		expect(document.activeElement).toBe(layer);
		settle();
		await settled();
		await Promise.resolve();
		expect(document.activeElement).toBe(behind);
	});

	it('gives it back to nothing that left the page, nor to nothing at all', async () => {
		const { document, behind, layer } = setUp('behind');
		behind.isConnected = false;
		holdFocus(layer, behind, () => Promise.resolve())();
		holdFocus(layer, null, () => Promise.resolve())();
		holdFocus(layer, { focus: 'not a function', isConnected: true }, () => Promise.resolve())();
		await settledNow();
		expect(behind.focused).toBe(0);
		expect(document.activeElement).toBe(layer);
	});
});

/** A part of a page with no DOM, or a control in it, shown or not. */
interface PageElement {
	readonly name: string;
	/** Where it comes in the page's order. */
	readonly order: number;
	readonly parentElement: PageElement | null;
	shown: boolean;
	focused: number;
	readonly isConnected: boolean;
	readonly tabIndex: number;
	/** What's in it, in the page's order. */
	readonly within: PageElement[];
	matches(): boolean;
	closest(): null;
	getClientRects(): unknown[];
	getBoundingClientRect(): { left: number; top: number; right: number; bottom: number };
	compareDocumentPosition(other: PageElement): number;
	focus(): void;
	querySelectorAll(): PageElement[];
}

/** A page with no DOM: parts of it and controls in them, in the page's order. */
function fakePage() {
	const body = { name: 'body' };
	const document: { activeElement: unknown; body: unknown } = { activeElement: body, body };
	let count = 0;

	/** A part of the page, or a control, in `parent`, after whatever was made before it. */
	function element(name: string, parent: PageElement | null, control: boolean): PageElement {
		const order = count++;
		const made: PageElement = {
			name,
			order,
			parentElement: parent,
			shown: true,
			focused: 0,
			isConnected: true,
			tabIndex: control ? 0 : -1,
			within: [],
			matches: () => false,
			closest: () => null,
			getClientRects: () => (made.shown ? [{}] : []),
			getBoundingClientRect: () => {
				const size = made.shown ? 40 : 0;
				return { left: 0, top: 0, right: size, bottom: size };
			},
			// Node.DOCUMENT_POSITION_FOLLOWING or PRECEDING.
			compareDocumentPosition: (other) => (other.order > order ? 4 : 2),
			// As a browser's: one that doesn't show takes no focus.
			focus() {
				if (!made.shown) return;
				made.focused += 1;
				document.activeElement = made;
			},
			querySelectorAll: () => made.within.filter((each) => each.tabIndex >= 0),
		};
		for (let at = parent; at !== null; at = at.parentElement) at.within.push(made);
		return made;
	}

	const root = element('root', null, false);
	return {
		document,
		active: () => document.activeElement,
		part: (name: string, parent: PageElement = root) => element(name, parent, false),
		control: (name: string, parent: PageElement = root) => element(name, parent, true),
		/** A layer over the page, which takes the focus as it opens, holding what's given. */
		layer(...holds: unknown[]) {
			const layer = element('layer', root, false);
			return Object.assign(layer, {
				ownerDocument: document as Layer['ownerDocument'],
				contains: (other: unknown) => other === layer || holds.includes(other),
			});
		},
	};
}

describe('holdFocus, where what had the focus no longer shows as the layer closes', () => {
	it('gives it to the control that shows nearest, as the layout left out the one that opened it', async () => {
		// The row of the chips, a computer's control in it that a phone's layout leaves out beside the
		// one a phone shows, and the gear further on, in the row around it.
		const page = fakePage();
		const top = page.part('top');
		const chips = page.part('chips', top);
		const shows = page.control('phone chip', chips);
		const opener = page.control('computer card', chips);
		const gear = page.control('gear', top);
		opener.focus();
		const release = holdFocus(page.layer(), opener, () => Promise.resolve());
		opener.shown = false;
		page.document.activeElement = page.document.body;
		release();
		await settledNow();
		expect(opener.focused).toBe(1);
		expect(page.active()).toBe(shows);
		expect(gear.focused).toBe(0);
	});

	it('takes the one after it in the page, as Tab would, or else the last one before it', async () => {
		const page = fakePage();
		const row = page.part('row');
		const first = page.control('first', row);
		const opener = page.control('opener', row);
		const next = page.control('next', row);
		const last = page.control('last', row);
		const close = async (): Promise<unknown> => {
			opener.focus();
			const release = holdFocus(page.layer(), opener, () => Promise.resolve());
			opener.shown = false;
			page.document.activeElement = page.document.body;
			release();
			await settledNow();
			opener.shown = true;
			return page.active();
		};
		expect(await close()).toBe(next);
		next.shown = false;
		last.shown = false;
		expect(await close()).toBe(first);
	});

	it('looks further out only where nothing near it shows', async () => {
		const page = fakePage();
		const before = page.control('before');
		const dock = page.part('dock');
		const hidden = page.part('hidden', dock);
		const opener = page.control('opener', hidden);
		const sibling = page.control('beside it, hidden too', hidden);
		const after = page.control('after');
		hidden.shown = false;
		opener.shown = false;
		sibling.shown = false;
		const release = holdFocus(page.layer(), opener, () => Promise.resolve());
		page.document.activeElement = page.document.body;
		release();
		await settledNow();
		expect(page.active()).toBe(after);
		expect(before.focused).toBe(0);
	});

	it('leaves out what the layer holds, while it is still on the page', async () => {
		const page = fakePage();
		const opener = page.control('opener');
		const inLayer = page.control('in the layer');
		const later = page.control('later');
		const layer = page.layer(inLayer);
		const release = holdFocus(layer, opener, () => Promise.resolve());
		opener.shown = false;
		release();
		await settledNow();
		expect(page.active()).toBe(later);
		expect(inLayer.focused).toBe(0);
	});

	it('takes nothing from what took the focus meanwhile, as another layer', async () => {
		const page = fakePage();
		const opener = page.control('opener');
		const next = page.control('next');
		const other = page.control('another layer');
		const release = holdFocus(page.layer(), opener, () => Promise.resolve());
		opener.shown = false;
		other.focus();
		release();
		await settledNow();
		expect(page.active()).toBe(other);
		expect(next.focused).toBe(0);
	});

	it('gives it to nothing where no control shows', async () => {
		const page = fakePage();
		const opener = page.control('opener');
		const hidden = page.control('hidden');
		hidden.shown = false;
		const release = holdFocus(page.layer(), opener, () => Promise.resolve());
		opener.shown = false;
		page.document.activeElement = page.document.body;
		release();
		await settledNow();
		expect(page.active()).toBe(page.document.body);
		expect(hidden.focused).toBe(0);
	});
});

describe('focusedNow', () => {
	it('says nothing has the focus where there is no page', () => {
		expect(focusedNow()).toBeNull();
	});
});
