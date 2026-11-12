// A layer's focus, with no page: it takes the focus as it opens unless what it holds took it, and
// gives it back to what had it as it closes, once the screen behind is within reach again.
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
}

/** A layer, holding the elements given, on a page whose focus is on `active`. */
function setUp(active?: 'inside' | 'behind') {
	const document: { activeElement: unknown } = { activeElement: null };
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
		await new Promise((resolve) => setTimeout(resolve));
		expect(behind.focused).toBe(0);
		expect(document.activeElement).toBe(layer);
	});
});

describe('focusedNow', () => {
	it('says nothing has the focus where there is no page', () => {
		expect(focusedNow()).toBeNull();
	});
});
