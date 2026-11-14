import { describe, expect, it } from 'vitest';
import { createDragRing } from './dragRing';
import { DRAG_REACH } from './input/drag';

/** Just enough of an element for the ring: its style, children and attributes. */
class FakeElement {
	readonly style: Record<string, string> = {};
	readonly children: FakeElement[] = [];
	readonly attributes = new Map<string, string>();
	parent: FakeElement | null = null;
	readonly ownerDocument = { createElement: () => new FakeElement() };
	getBoundingClientRect() {
		return { left: 10, top: 100, width: 300, height: 500 };
	}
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

function setUp(reducedMotion = false) {
	const host = new FakeElement();
	const ring = createDragRing(host as unknown as HTMLElement, reducedMotion);
	const element = host.children[0]!;
	const knob = element.children[0]!;
	return { host, ring, element, knob };
}

describe('createDragRing', () => {
	it('lies over the host unseen, lets every press through, and screen readers skip it', () => {
		const { element } = setUp();
		expect(element.attributes.get('aria-hidden')).toBe('true');
		expect(element.style.pointerEvents).toBe('none');
		expect(element.style.visibility).toBe('hidden');
		expect(element.style.width).toBe(`${2 * DRAG_REACH}px`);
	});

	it('shows where the drag went down in the host, its knob under the finger and held within it', () => {
		const { ring, element, knob } = setUp();
		ring.show({ x: 110, y: 400 }, { x: 130, y: 390 });
		expect(element.style.visibility).toBe('visible');
		expect(element.style.opacity).toBe('1');
		expect(element.style.transform).toBe(`translate(${100 - DRAG_REACH}px, ${300 - DRAG_REACH}px)`);
		expect(knob.style.transform).toBe('translate(20px, -10px)');
		ring.show({ x: 110, y: 400 }, { x: 110, y: 400 + 3 * DRAG_REACH });
		expect(knob.style.transform).toBe(`translate(0px, ${DRAG_REACH}px)`);
	});

	it('fades in and out, and with less motion shows and hides at once', () => {
		const moving = setUp();
		moving.ring.show({ x: 0, y: 0 }, { x: 20, y: 0 });
		expect(moving.element.style.transition).toContain('opacity');
		moving.ring.hide();
		expect(moving.element.style.visibility).toBe('hidden');
		expect(moving.element.style.transition).toContain('visibility');
		const still = setUp(true);
		still.ring.show({ x: 0, y: 0 }, { x: 20, y: 0 });
		expect(still.element.style.visibility).toBe('visible');
		expect(still.element.style.transition).toBe('none');
		still.ring.hide();
		expect(still.element.style.visibility).toBe('hidden');
		expect(still.element.style.transition).toBe('none');
	});

	it('comes off the host once disposed', () => {
		const { host, ring } = setUp();
		ring.dispose();
		expect(host.children).toEqual([]);
	});
});
