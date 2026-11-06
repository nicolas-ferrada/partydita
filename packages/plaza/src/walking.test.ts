import { PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import type { Crowd } from './avatars/crowd';
import type { Marker } from './marker';
import { OVERVIEW } from './overview';
import { applyShot } from './shot';
import { createWalking, type TapTarget } from './walking';

/** A button that counts how often it was blurred. */
function fakeButton() {
	return {
		tagName: 'BUTTON',
		isContentEditable: false,
		blurred: 0,
		blur() {
			this.blurred++;
		},
	};
}

/** A window, a canvas, a crowd and a marker, faked to record what walking does with them. */
function setUp(targets: readonly TapTarget[] = [], walks: () => boolean = () => true) {
	const body = {};
	const button = fakeButton();
	const document = Object.assign(new EventTarget(), {
		visibilityState: 'visible',
		body,
		activeElement: button as unknown,
	});
	const window = Object.assign(new EventTarget(), {
		document,
		navigator: { getGamepads: () => [] },
	});
	const canvas = Object.assign(new EventTarget(), {
		getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
	});
	const camera = new PerspectiveCamera();
	applyShot(camera, OVERVIEW, 1);
	const walked: [number, number][] = [];
	const steered: [number, number][] = [];
	const marked: [number, number][] = [];
	const crowd = {
		walkTo: (_id: number, x: number, z: number) => {
			walked.push([x, z]);
			return { x, z };
		},
		steer: (_id: number, x: number, z: number) => steered.push([x, z]),
	} as unknown as Crowd;
	const marker: Marker = { show: (x, z) => marked.push([x, z]) };
	const walking = createWalking({
		window: window as unknown as Window,
		canvas: canvas as unknown as HTMLElement,
		camera,
		crowd,
		marker,
		targets,
		walks,
	});
	/** A tap in the canvas's middle. */
	const tap = (): void => {
		for (const type of ['pointerdown', 'pointerup']) {
			const event = Object.assign(new Event(type), {
				clientX: 50,
				clientY: 50,
				pointerId: 1,
				button: 0,
				isPrimary: true,
			});
			canvas.dispatchEvent(Object.defineProperty(event, 'timeStamp', { value: 0 }));
		}
	};
	const key = (type: 'keydown' | 'keyup', code: string) => {
		const event = Object.assign(new Event(type, { cancelable: true }), {
			code,
			key: code,
			ctrlKey: false,
			metaKey: false,
			altKey: false,
			composedPath: () => [document.activeElement],
		});
		window.dispatchEvent(event);
		return event;
	};
	return { walking, walked, steered, marked, button, tap, key };
}

describe('createWalking', () => {
	it('walks to where a tap lands on the ground, marks it, and takes the focus off a control', () => {
		const { walked, marked, button, tap } = setUp();
		tap();
		expect(walked).toHaveLength(1);
		expect(marked).toEqual(walked);
		expect(button.blurred).toBe(1);
	});

	it('gives a tap to the first target that takes it, and then walks nowhere', () => {
		const tried: string[] = [];
		const { walked, marked, tap } = setUp([
			() => (tried.push('first'), false),
			() => (tried.push('second'), true),
			() => (tried.push('third'), true),
		]);
		tap();
		expect(tried).toEqual(['first', 'second']);
		expect(walked).toEqual([]);
		expect(marked).toEqual([]);
	});

	it('steers the player the way the keys point on screen, and lets go with them', () => {
		const { walking, steered, button, key } = setUp();
		key('keydown', 'ArrowUp');
		walking.update();
		const [x, z] = steered[0] ?? [0, 0];
		// Up the screen is away from the camera, which stands in front of the plaza.
		expect(z).toBeLessThan(-0.9);
		expect(Math.hypot(x, z)).toBeCloseTo(1);
		expect(button.blurred).toBe(1);
		key('keyup', 'ArrowUp');
		walking.update();
		expect(steered.at(-1)).toEqual([0, 0]);
		walking.update();
		expect(steered).toHaveLength(2);
	});

	it('walks to no ground while the keys steer, but a target still takes the tap', () => {
		let takes = false;
		const taken: boolean[] = [];
		const { walking, walked, tap, key } = setUp([() => (taken.push(takes), takes)]);
		key('keydown', 'KeyD');
		walking.update();
		tap();
		expect(walked).toEqual([]);
		takes = true;
		tap();
		expect(taken).toEqual([false, true]);
	});

	it("neither steers nor takes a tap while the player doesn't walk, and lets go of a steer", () => {
		let walks = true;
		const tried: boolean[] = [];
		const { walking, walked, steered, tap, key } = setUp(
			[() => (tried.push(true), true)],
			() => walks,
		);
		key('keydown', 'ArrowLeft');
		walking.update();
		// Sat down at a table, with the key still held.
		walks = false;
		walking.update();
		expect(steered.at(-1)).toEqual([0, 0]);
		const count = steered.length;
		const other = key('keydown', 'ArrowUp');
		expect(other.defaultPrevented).toBe(false);
		walking.update();
		tap();
		expect(steered).toHaveLength(count);
		expect(tried).toEqual([]);
		expect(walked).toEqual([]);
		// Back in the plaza, the key still held walks again.
		walks = true;
		walking.update();
		expect(steered.at(-1)?.[0]).toBeLessThan(-0.9);
	});

	it('stops listening once disposed', () => {
		const { walking, walked, steered, tap, key } = setUp();
		walking.dispose();
		tap();
		key('keydown', 'ArrowUp');
		walking.update();
		expect(walked).toEqual([]);
		expect(steered).toEqual([]);
	});
});
