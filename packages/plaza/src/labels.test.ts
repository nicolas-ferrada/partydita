import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { createLabels, screenSpot, type ShowName } from './labels';
import { stackNames } from './nameStack';
import { OVERVIEW } from './overview';
import { applyShot } from './shot';

// The names' placement as it is, watched for how often it runs.
vi.mock('./nameStack', async (original) => {
	const actual = await original<typeof import('./nameStack')>();
	return { ...actual, stackNames: vi.fn(actual.stackNames) };
});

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
	/** How many times it was measured. */
	measured = 0;
	/** As wide as the page would set its text: 7 px a letter, and its padding. */
	get offsetWidth(): number {
		this.measured++;
		return this.style.display === 'none' ? 0 : 7 * this.textContent.length + 14;
	}
	get offsetHeight(): number {
		return this.style.display === 'none' ? 0 : 19;
	}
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

/** A frame's step at a phone's cap, in seconds. */
const FRAME = 1 / 30;

function setUp(reducedMotion = false) {
	const host = new FakeElement();
	const camera = new PerspectiveCamera();
	applyShot(camera, OVERVIEW, WIDTH / HEIGHT);
	let names: Parameters<ShowName>[] = [];
	const labels = createLabels(host as unknown as HTMLElement, reducedMotion, (show) => {
		for (const name of names) show(...name);
	});
	const layer = host.children[0];
	const tags = (): FakeElement[] => layer?.children ?? [];
	const update = (
		next: Parameters<ShowName>[],
		space = { left: 0, right: WIDTH, top: 0, band: false },
	): void => {
		names = next;
		labels.update(camera, WIDTH, HEIGHT, FRAME, space);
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
			[1, 'Ana', false, -2, 1.4, 0, false],
			[2, '<b>Beto</b>', false, 2, 1.4, 0, false],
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
		update([[1, 'Ana', false, 0, 1.4, 0, false]]);
		update([[1, 'Ana', false, 0.0001, 1.4, 0, false]]);
		const [ana] = tags();
		expect(ana?.moves).toBe(1);
		update([[1, 'Ana', false, 1, 1.4, 0, false]]);
		expect(ana?.moves).toBe(2);
	});

	it('renames, fades the name of whoever is away, and brings it back', () => {
		const { tags, update } = setUp();
		update([[1, 'Ana', false, 0, 1.4, 0, false]]);
		update([[1, 'Ana B', true, 0, 1.4, 0, false]]);
		const [ana] = tags();
		expect(ana?.textContent).toBe('Ana B');
		expect(Number(ana?.style.opacity)).toBeLessThan(1);
		update([[1, 'Ana B', false, 0, 1.4, 0, false]]);
		expect(ana?.style.opacity).toBe('');
	});

	it('hides a name behind the camera, and takes off one no longer given', () => {
		const { tags, update, camera } = setUp();
		const behind = camera.position.clone().add(camera.getWorldDirection(new Vector3()).negate());
		update([
			[1, 'Ana', false, 0, 1.4, 0, false],
			[2, 'Beto', false, behind.x, behind.y, behind.z, false],
		]);
		expect(tags().map((t) => t.style.display)).toEqual(['', 'none']);
		update([[2, 'Beto', false, 0, 1.4, 0, false]]);
		expect(tags().map((t) => t.textContent)).toEqual(['Beto']);
		expect(tags()[0]?.style.display).toBe('');
	});

	/** Where a tag's foot's middle goes, as its transform puts it. */
	const spotOf = (t: FakeElement | undefined): { x: number; y: number } => {
		const [, x = 'NaN', y = 'NaN'] =
			/translate\((-?\d+)px, (-?\d+)px\)/.exec(t?.style.transform ?? '') ?? [];
		return { x: Number(x), y: Number(y) };
	};

	it('places the names of those at a table told to stack so that none covers another', () => {
		const { tags, update } = setUp();
		update([
			[1, 'Ana', false, -0.1, 1.4, 0, true],
			[2, 'Valentina', false, 0, 1.4, 0, true],
			[3, 'Juan Pablo', false, 0.1, 1.4, 0, true],
		]);
		const boxes = tags().map((t) => {
			const { x, y } = spotOf(t);
			const width = t.offsetWidth;
			return { left: x - width / 2, right: x + width / 2, top: y - 19, bottom: y };
		});
		boxes.forEach((a, i) => {
			for (const b of boxes.slice(i + 1))
				expect(a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom).toBe(
					false,
				);
		});
	});

	it('leaves the names not told to stack where they hang, over each other or not', () => {
		const { tags, update } = setUp();
		update([
			[1, 'Ana', false, 0, 1.4, 0, false],
			[2, 'Beto', false, 0, 1.4, 0, false],
		]);
		const [ana, beto] = tags();
		expect(spotOf(ana)).toEqual(spotOf(beto));
	});

	it('keeps stacked names within the space given, cut short where they fit no other way', () => {
		const { tags, update } = setUp();
		const space = { left: 100, right: 220, top: 0, band: false };
		update(
			[1, 2, 3, 4, 5, 6].map((k) => [k, 'Bartholomew', false, (k - 3.5) * 0.05, 1.4, 0, true]),
			space,
		);
		const below = Math.max(...tags().map((t) => spotOf(t).y));
		for (const t of tags()) {
			const { x, y } = spotOf(t);
			const width = Math.min(
				t.offsetWidth,
				Number.parseFloat(t.style.maxWidth ?? '') + 14 || Infinity,
			);
			expect(x - width / 2).toBeGreaterThanOrEqual(space.left);
			expect(x + width / 2).toBeLessThanOrEqual(space.right);
			expect(y).toBeLessThanOrEqual(below);
		}
	});

	it('measures each name once, not on every frame', () => {
		const { tags, update } = setUp();
		for (let frame = 0; frame < 5; frame++) update([[1, 'Ana', false, 0, 1.4, 0, true]]);
		expect(tags()[0]?.measured).toBe(1);
	});

	it('places the names at a table again only once a spot they hang from moves a pixel', () => {
		const { update } = setUp();
		const names = (x: number): Parameters<ShowName>[] => [
			[1, 'Ana', false, x, 1.4, 0, true],
			[2, 'Beto', false, 0.1, 1.4, 0, true],
		];
		vi.mocked(stackNames).mockClear();
		for (let frame = 0; frame < 5; frame++) update(names(0));
		expect(stackNames).toHaveBeenCalledTimes(1);
		update(names(0.0001));
		expect(stackNames).toHaveBeenCalledTimes(1);
		update(names(0.5));
		expect(stackNames).toHaveBeenCalledTimes(2);
	});

	it('glides a name at a table to a new place, a few pixels a frame, rather than jump there', () => {
		const { tags, update } = setUp();
		const ana: Parameters<ShowName> = [1, 'Ana', false, 0, 1.4, 0, true];
		const beto: Parameters<ShowName> = [2, 'Beto', false, 0, 1.4, 0, true];
		update([ana, beto]);
		const [first, second] = tags();
		const low = spotOf(first);
		let at = spotOf(second);
		expect(at.y).toBeLessThan(low.y - 15);
		// Ana goes: Beto's name comes down to where hers was.
		const steps: number[] = [];
		for (let frame = 0; frame < 30; frame++) {
			update([beto]);
			const next = spotOf(second);
			steps.push(Math.hypot(next.x - at.x, next.y - at.y));
			at = next;
		}
		expect(at).toEqual(low);
		expect(Math.max(...steps)).toBeLessThanOrEqual(5);
		expect(steps.filter((step) => step > 0).length).toBeGreaterThan(3);
	});

	it('keeps a name held at the space’s side there as its spot moves on, rather than lag', () => {
		const { tags, update, camera } = setUp();
		const space = { left: WIDTH - 60, right: WIDTH, top: 0, band: false };
		const { x, y, z } = OVERVIEW.target;
		const out = { x: 0, y: 0 };
		for (let frame = 0; frame < 10; frame++) {
			// Someone walking toward the space, fast, still to its left.
			const along = x - 1 + 0.08 * frame;
			expect(screenSpot(camera, new Vector3(along, y + 1.4, z), WIDTH, HEIGHT, out)).toBe(true);
			expect(out.x).toBeLessThan(space.left - 40);
			update([[1, 'Ana', false, along, y + 1.4, z, true]], space);
			const [ana] = tags();
			expect(spotOf(ana).x, `${frame}`).toBe(Math.round(space.left + (ana?.offsetWidth ?? 0) / 2));
		}
	});

	it('keeps a name at a table over its spot as its spot moves fast, rather than lag', () => {
		const { tags, update, camera } = setUp();
		const { x, y, z } = OVERVIEW.target;
		const out = { x: 0, y: 0 };
		for (let frame = 0; frame < 10; frame++) {
			const along = x - 0.5 + 0.1 * frame;
			update([[1, 'Ana', false, along, y + 1.4, z, true]]);
			screenSpot(camera, new Vector3(along, y + 1.4, z), WIDTH, HEIGHT, out);
			expect(spotOf(tags()[0]), `${frame}`).toEqual({ x: Math.round(out.x), y: Math.round(out.y) });
		}
	});

	it('puts a name at a table in its new place at once with less motion', () => {
		const { tags, update } = setUp(true);
		update([
			[1, 'Ana', false, 0, 1.4, 0, true],
			[2, 'Beto', false, 0, 1.4, 0, true],
		]);
		const [first, second] = tags();
		const low = spotOf(first);
		update([[2, 'Beto', false, 0, 1.4, 0, true]]);
		expect(spotOf(second)).toEqual(low);
	});

	it('takes every name off the page when disposed of', () => {
		const { host, labels, update } = setUp();
		update([[1, 'Ana', false, 0, 1.4, 0, false]]);
		labels.dispose();
		expect(host.children).toHaveLength(0);
	});
});
