import { PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import { bubbleSpot, createBubbles, type BubbleAnchor } from './bubbles';
import { OVERVIEW } from './overview';
import { applyShot } from './shot';

const WIDTH = 400;
const HEIGHT = 800;
const AREA = { left: 0, right: WIDTH, top: 0, band: false };

/** Just enough of an element for the bubbles: its style, text, children and attributes. */
class FakeElement {
	readonly style: Record<string, string> = {};
	readonly children: FakeElement[] = [];
	readonly attributes = new Map<string, string>();
	parent: FakeElement | null = null;
	textContent = '';
	dir = '';
	/** As wide as the page would set its words: 8 px a letter, and its padding. */
	get offsetWidth(): number {
		return this.style.display === 'none' ? 0 : 8 * this.textContent.length + 20;
	}
	get offsetHeight(): number {
		return this.style.display === 'none' ? 0 : 24;
	}
	readonly ownerDocument = { createElement: () => new FakeElement() };
	setAttribute(name: string, value: string): void {
		this.attributes.set(name, value);
	}
	append(child: FakeElement): void {
		child.parent = this;
		this.children.push(child);
	}
	remove(): void {
		this.parent?.children.splice(this.parent.children.indexOf(this), 1);
		this.parent = null;
	}
}

function setUp() {
	const host = new FakeElement();
	const camera = new PerspectiveCamera();
	applyShot(camera, OVERVIEW, WIDTH / HEIGHT);
	const bubbles = createBubbles(host as unknown as HTMLElement, true);
	const layer = host.children[0];
	const shown = (): FakeElement[] => layer?.children ?? [];
	const target = OVERVIEW.target;
	const anchors = new Map<string, BubbleAnchor>();
	const update = () =>
		bubbles.update(camera, WIDTH, HEIGHT, AREA, (key) => anchors.get(key) ?? null);
	return { host, layer, bubbles, shown, anchors, update, target };
}

/** Where a bubble was put, from its transform. */
const placed = (bubble: FakeElement | undefined) => {
	const [, x, y] = /translate\((-?\d+)px, (-?\d+)px\)/.exec(bubble?.style.transform ?? '') ?? [];
	return { x: Number(x), y: Number(y) };
};

describe('bubbleSpot', () => {
	it('hangs a bubble over its spot, and over the name there', () => {
		expect(bubbleSpot(200, 300, 0, 80, 24, AREA)).toEqual({ x: 200, y: 296 });
		expect(bubbleSpot(200, 300, 19, 80, 24, AREA)).toEqual({ x: 200, y: 277 });
	});

	it('keeps a bubble whole within what shows: never past its sides or its top', () => {
		expect(bubbleSpot(10, 300, 0, 80, 24, AREA).x).toBe(44);
		expect(bubbleSpot(395, 300, 0, 80, 24, AREA).x).toBe(356);
		expect(bubbleSpot(200, 10, 19, 80, 24, AREA).y).toBe(28);
		const covered = { ...AREA, top: 100 };
		expect(bubbleSpot(200, 50, 0, 80, 24, covered).y).toBe(128);
	});

	it('centers a bubble wider than what shows', () => {
		expect(bubbleSpot(10, 300, 0, 500, 24, AREA).x).toBe(200);
	});
});

describe('createBubbles', () => {
	it('lays the bubbles over the canvas, letting taps through and hidden from screen readers', () => {
		const { layer } = setUp();
		expect(layer?.style.pointerEvents).toBe('none');
		expect(layer?.attributes.get('aria-hidden')).toBe('true');
	});

	it('shows what is said as text, over whoever said it, and replaces it with the next', () => {
		const { bubbles, shown, anchors, update, target } = setUp();
		anchors.set('ana', { x: target.x, y: 1.4, z: target.z, under: 0 });
		bubbles.say('ana', '<b>Hello!</b>');
		update();
		expect(shown().map((b) => b.textContent)).toEqual(['<b>Hello!</b>']);
		expect(shown()[0]?.style.display).toBe('');
		bubbles.say('ana', 'One more?');
		update();
		expect(shown().map((b) => b.textContent)).toEqual(['One more?']);
		bubbles.say('ana', null);
		expect(shown()).toEqual([]);
	});

	it('hangs a bubble higher over a name, and hides it where nobody is drawn', () => {
		const { bubbles, shown, anchors, update, target } = setUp();
		anchors.set('ana', { x: target.x, y: 1.4, z: target.z, under: 0 });
		anchors.set('beto', { x: target.x, y: 1.4, z: target.z, under: 19 });
		bubbles.say('ana', 'Hi');
		bubbles.say('beto', 'Hi');
		update();
		const [ana, beto] = shown();
		expect(placed(beto).y).toBe(placed(ana).y - 19);
		anchors.delete('beto');
		update();
		expect(beto?.style.display).toBe('none');
		anchors.set('beto', { x: target.x, y: 1.4, z: target.z, under: 19 });
		update();
		expect(beto?.style.display).toBe('');
	});

	it('grows with the interface, as the names do, and sets its words smaller on a band', () => {
		const { layer, bubbles, update } = setUp();
		update();
		const size = Number.parseFloat(layer?.style.fontSize ?? '');
		bubbles.setScale(2);
		update();
		expect(Number.parseFloat(layer?.style.fontSize ?? '')).toBe(size * 2);
		bubbles.update(new PerspectiveCamera(), WIDTH, HEIGHT, { ...AREA, band: true }, () => null);
		expect(Number.parseFloat(layer?.style.fontSize ?? '')).toBeLessThan(size * 2);
	});

	it('takes every bubble off the page as it goes', () => {
		const { host, bubbles } = setUp();
		bubbles.say('ana', 'Hi');
		bubbles.dispose();
		expect(host.children).toEqual([]);
	});
});
