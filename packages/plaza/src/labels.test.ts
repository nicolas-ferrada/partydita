import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createLabels, screenSpot, type ShowName } from './labels';
import { OVERVIEW } from './overview';
import { applyShot } from './shot';

const WIDTH = 400;
const HEIGHT = 800;

/** Just enough of an element for the labels: its style, text, children and attributes. */
class FakeElement {
	readonly style: Record<string, string> = {};
	readonly children: FakeElement[] = [];
	readonly attributes = new Map<string, string>();
	parent: FakeElement | null = null;
	textContent = '';
	dir = '';
	/** How many times its transform was written. */
	moves = 0;
	readonly ownerDocument = { createElement: () => new FakeElement() };
	constructor() {
		const style = this.style;
		Object.defineProperty(style, 'transform', {
			get: () => this.transform,
			set: (value: string) => {
				this.moves++;
				this.transform = value;
			},
		});
	}
	private transform = '';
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
	let names: Parameters<ShowName>[] = [];
	const labels = createLabels(host as unknown as HTMLElement, (show) => {
		for (const name of names) show(...name);
	});
	const layer = host.children[0];
	const tags = (): FakeElement[] => layer?.children ?? [];
	const update = (next: Parameters<ShowName>[]): void => {
		names = next;
		labels.update(camera, WIDTH, HEIGHT);
	};
	return { host, layer, labels, tags, update, camera };
}

describe('screenSpot', () => {
	it('puts a point the camera sees on the canvas, and none behind the camera', () => {
		const camera = new PerspectiveCamera();
		applyShot(camera, OVERVIEW, WIDTH / HEIGHT);
		const out = { x: 0, y: 0 };
		const target = OVERVIEW.target;
		expect(screenSpot(camera, new Vector3(target.x, target.y, target.z), WIDTH, HEIGHT, out)).toBe(
			true,
		);
		expect(out.x).toBeGreaterThan(0);
		expect(out.x).toBeLessThan(WIDTH);
		expect(out.y).toBeGreaterThan(0);
		expect(out.y).toBeLessThan(HEIGHT);
		const behind = camera.position.clone().add(camera.getWorldDirection(new Vector3()).negate());
		expect(screenSpot(camera, behind, WIDTH, HEIGHT, out)).toBe(false);
	});
});

describe('createLabels', () => {
	it('lays the names over the canvas, letting taps through and hidden from screen readers', () => {
		const { layer } = setUp();
		expect(layer?.style.pointerEvents).toBe('none');
		expect(layer?.attributes.get('aria-hidden')).toBe('true');
	});

	it('shows each name given, as text, over its spot', () => {
		const { tags, update } = setUp();
		update([
			[1, 'Ana', false, -2, 1.4, 0],
			[2, '<b>Beto</b>', false, 2, 1.4, 0],
		]);
		expect(tags().map((t) => t.textContent)).toEqual(['Ana', '<b>Beto</b>']);
		expect(tags().map((t) => t.style.display)).toEqual(['', '']);
		const [ana, beto] = tags();
		// Ana stands to the left of Beto.
		const x = (t: FakeElement | undefined): number =>
			Number(/translate\((-?\d+)px/.exec(t?.style.transform ?? '')?.[1]);
		expect(x(ana)).toBeLessThan(x(beto));
	});

	it('moves a name only when its spot moves on screen', () => {
		const { tags, update } = setUp();
		update([[1, 'Ana', false, 0, 1.4, 0]]);
		update([[1, 'Ana', false, 0.0001, 1.4, 0]]);
		const [ana] = tags();
		expect(ana?.moves).toBe(1);
		update([[1, 'Ana', false, 1, 1.4, 0]]);
		expect(ana?.moves).toBe(2);
	});

	it('renames, fades the name of whoever is away, and brings it back', () => {
		const { tags, update } = setUp();
		update([[1, 'Ana', false, 0, 1.4, 0]]);
		update([[1, 'Ana B', true, 0, 1.4, 0]]);
		const [ana] = tags();
		expect(ana?.textContent).toBe('Ana B');
		expect(Number(ana?.style.opacity)).toBeLessThan(1);
		update([[1, 'Ana B', false, 0, 1.4, 0]]);
		expect(ana?.style.opacity).toBe('');
	});

	it('hides a name behind the camera, and takes off one no longer given', () => {
		const { tags, update, camera } = setUp();
		const behind = camera.position.clone().add(camera.getWorldDirection(new Vector3()).negate());
		update([
			[1, 'Ana', false, 0, 1.4, 0],
			[2, 'Beto', false, behind.x, behind.y, behind.z],
		]);
		expect(tags().map((t) => t.style.display)).toEqual(['', 'none']);
		update([[2, 'Beto', false, 0, 1.4, 0]]);
		expect(tags().map((t) => t.textContent)).toEqual(['Beto']);
		expect(tags()[0]?.style.display).toBe('');
	});

	it('takes every name off the page when disposed of', () => {
		const { host, labels, update } = setUp();
		update([[1, 'Ana', false, 0, 1.4, 0]]);
		labels.dispose();
		expect(host.children).toHaveLength(0);
	});
});
