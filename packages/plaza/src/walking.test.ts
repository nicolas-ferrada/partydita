import { PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import type { Crowd } from './avatars/crowd';
import type { DragRing } from './dragRing';
import { DRAG_REACH, type PagePoint } from './input/drag';
import type { Marker } from './marker';
import { OVERVIEW } from './overview';
import { applyShot } from './shot';
import { createWalking, type TapTarget } from './walking';

/** How far the ground under a mouse's held press moves before the walk goes after it, in metres. */
const FOLLOW_STEP = 0.35;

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
		setPointerCapture: () => {},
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
	// What the ring shows: the drag's ends while it does, and null once hidden.
	const rings: ([PagePoint, PagePoint] | null)[] = [];
	const ring: DragRing = {
		show: (from, to) => rings.push([from, to]),
		hide: () => {
			if (rings.length > 0 && rings.at(-1) !== null) rings.push(null);
		},
		dispose: () => {},
	};
	const walking = createWalking({
		window: window as unknown as Window,
		canvas: canvas as unknown as HTMLElement,
		camera,
		crowd,
		marker,
		ring,
		targets,
		followStep: FOLLOW_STEP,
		walks,
	});
	/** A finger's event at (x, y) on the canvas, or another pointer's, by its main button. */
	const press = (
		type: string,
		x: number,
		y: number,
		pointerType = 'touch',
		button = 0,
		buttons = 1,
	): void => {
		const event = Object.assign(new Event(type), {
			clientX: x,
			clientY: y,
			pointerId: 1,
			pointerType,
			button,
			buttons,
			isPrimary: true,
		});
		canvas.dispatchEvent(Object.defineProperty(event, 'timeStamp', { value: 0 }));
	};
	/** A tap in the canvas's middle. */
	const tap = (): void => {
		press('pointerdown', 50, 50);
		press('pointerup', 50, 50);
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
	/** A finger down at (x, y), dragged by (dx, dy). */
	const drag = (x: number, y: number, dx: number, dy: number): void => {
		press('pointerdown', x, y);
		press('pointermove', x + dx, y + dy);
	};
	return { walking, window, walked, steered, marked, rings, button, press, tap, drag, key };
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

	it('steers the player the way a drag points on screen, shows its stick, and lets go with it', () => {
		const { walking, walked, steered, rings, button, press, drag } = setUp();
		drag(50, 80, 0, -DRAG_REACH);
		expect(rings).toEqual([
			[
				{ x: 50, y: 80 },
				{ x: 50, y: 80 - DRAG_REACH },
			],
		]);
		walking.update();
		const [x, z] = steered[0] ?? [0, 0];
		// Up the screen is away from the camera, as with the keys.
		expect(z).toBeLessThan(-0.9);
		expect(Math.hypot(x, z)).toBeCloseTo(1);
		expect(button.blurred).toBe(1);
		press('pointerup', 50, 80 - DRAG_REACH);
		expect(rings.at(-1)).toBeNull();
		walking.update();
		expect(steered.at(-1)).toEqual([0, 0]);
		// It was no tap.
		expect(walked).toEqual([]);
	});

	it('steers part of the way short of its reach, and takes over from a tapped walk', () => {
		const { walking, walked, steered, tap, drag } = setUp();
		tap();
		expect(walked).toHaveLength(1);
		drag(50, 50, DRAG_REACH / 2, 0);
		walking.update();
		const [x, z] = steered[0] ?? [0, 0];
		expect(Math.hypot(x, z)).toBeGreaterThan(0.2);
		expect(Math.hypot(x, z)).toBeLessThan(0.6);
		// To the right on screen, which is across the camera's sight.
		expect(x).toBeGreaterThan(0);
	});

	it('walks as a mouse’s press goes down, marks it, and steers nothing nor shows a stick', () => {
		const { walking, walked, steered, marked, rings, button, press } = setUp();
		press('pointerdown', 50, 80, 'mouse');
		expect(walked).toHaveLength(1);
		expect(marked).toEqual(walked);
		expect(button.blurred).toBe(1);
		// Let go far from where it went down, and long after: it walked all the same.
		press('pointerup', 50, 80 - DRAG_REACH, 'mouse', 0, 0);
		walking.update();
		expect(walked).toHaveLength(1);
		expect(steered).toEqual([]);
		expect(rings).toEqual([]);
		// Ten quick clicks on ten spots, the mouse moving during each: each walks.
		for (let k = 0; k < 10; k++) {
			press('pointerdown', 5 + 9 * k, 60, 'mouse');
			press('pointermove', 5 + 9 * k + 12, 64, 'mouse');
			press('pointerup', 5 + 9 * k + 12, 64, 'mouse', 0, 0);
		}
		expect(walked).toHaveLength(11);
		expect(new Set(walked.map(([x, z]) => `${x},${z}`)).size).toBe(11);
	});

	it('walks after a mouse’s held press, at most once a frame, once its ground moved a step', () => {
		const { walking, walked, marked, press } = setUp();
		press('pointerdown', 50, 60, 'mouse');
		expect(walked).toHaveLength(1);
		// Held still, or barely moved: the walk it set off goes on.
		walking.update();
		press('pointermove', 50.2, 60, 'mouse');
		walking.update();
		expect(walked).toHaveLength(1);
		// Moved on, however often between two frames: one walk, to where it is on the frame.
		press('pointermove', 60, 60, 'mouse');
		press('pointermove', 70, 65, 'mouse');
		press('pointermove', 80, 70, 'mouse');
		expect(walked).toHaveLength(1);
		walking.update();
		expect(walked).toHaveLength(2);
		const [first, second] = walked;
		expect(
			Math.hypot((second?.[0] ?? 0) - (first?.[0] ?? 0), (second?.[1] ?? 0) - (first?.[1] ?? 0)),
		).toBeGreaterThan(FOLLOW_STEP);
		expect(marked).toEqual(walked);
		walking.update();
		expect(walked).toHaveLength(2);
		// Let go, it's no longer walked after.
		press('pointerup', 80, 70, 'mouse', 0, 0);
		press('pointermove', 20, 20, 'mouse', 0, 0);
		walking.update();
		expect(walked).toHaveLength(2);
	});

	it('walks by a mouse’s other button too', () => {
		const { walking, walked, press } = setUp();
		press('pointerdown', 50, 60, 'mouse', 2, 2);
		expect(walked).toHaveLength(1);
		press('pointermove', 80, 70, 'mouse', -1, 2);
		walking.update();
		expect(walked).toHaveLength(2);
		press('pointerup', 80, 70, 'mouse', 2, 0);
		press('pointermove', 20, 20, 'mouse', -1, 0);
		walking.update();
		expect(walked).toHaveLength(2);
	});

	it('gives a mouse’s press to a target that takes it, and then walks after it nowhere', () => {
		const tried: string[] = [];
		const { walking, walked, marked, press } = setUp([() => (tried.push('table'), true)]);
		press('pointerdown', 50, 60, 'mouse');
		expect(tried).toEqual(['table']);
		press('pointermove', 80, 70, 'mouse');
		walking.update();
		expect(walked).toEqual([]);
		expect(marked).toEqual([]);
	});

	it('walks after a mouse’s press held once the keys let go, and not while they steer', () => {
		const { walking, walked, steered, press, key } = setUp();
		key('keydown', 'KeyD');
		walking.update();
		press('pointerdown', 50, 60, 'mouse');
		walking.update();
		expect(walked).toEqual([]);
		key('keyup', 'KeyD');
		walking.update();
		expect(steered.at(-1)).toEqual([0, 0]);
		expect(walked).toHaveLength(1);
		// Steered again mid-walk, and let go: it walks after the press at once.
		key('keydown', 'KeyW');
		walking.update();
		key('keyup', 'KeyW');
		walking.update();
		expect(walked).toHaveLength(2);
	});

	it('neither takes nor follows a mouse’s press while the player doesn’t walk', () => {
		let walks = false;
		const tried: boolean[] = [];
		const { walking, walked, press } = setUp([() => (tried.push(true), false)], () => walks);
		press('pointerdown', 50, 60, 'mouse');
		walking.update();
		expect(walked).toEqual([]);
		expect(tried).toEqual([]);
		// One that began in the plaza stops being walked after once the player sits down.
		walks = true;
		press('pointerdown', 50, 60, 'mouse');
		expect(walked).toHaveLength(1);
		walks = false;
		walking.update();
		walks = true;
		press('pointermove', 80, 70, 'mouse');
		walking.update();
		expect(walked).toHaveLength(1);
	});

	it('lets go of a mouse’s press as the page hides', () => {
		const { walking, window, walked, press } = setUp();
		press('pointerdown', 50, 60, 'mouse');
		Object.assign(window.document, { visibilityState: 'hidden' });
		window.document.dispatchEvent(new Event('visibilitychange'));
		press('pointermove', 80, 70, 'mouse');
		walking.update();
		expect(walked).toHaveLength(1);
	});

	it('neither follows a drag nor shows it while the player doesn’t walk', () => {
		let walks = false;
		const { walking, steered, rings, press, drag } = setUp([], () => walks);
		drag(50, 80, 0, -DRAG_REACH);
		walking.update();
		press('pointerup', 50, 80 - DRAG_REACH);
		expect(steered).toEqual([]);
		expect(rings).toEqual([]);
		// One that began in the plaza stops, and hides its stick, once the player no longer walks.
		walks = true;
		drag(50, 80, 0, -DRAG_REACH);
		walking.update();
		walks = false;
		walking.update();
		expect(steered.at(-1)).toEqual([0, 0]);
		expect(rings.at(-1)).toBeNull();
		press('pointermove', 50, 80 - 2 * DRAG_REACH);
		expect(rings.at(-1)).toBeNull();
	});

	it('lets go of a drag as the page loses the focus', () => {
		const { walking, window, steered, rings, drag } = setUp();
		drag(50, 80, -DRAG_REACH, 0);
		walking.update();
		window.dispatchEvent(new Event('blur'));
		expect(rings.at(-1)).toBeNull();
		walking.update();
		expect(steered.at(-1)).toEqual([0, 0]);
	});

	it('stops listening once disposed', () => {
		const { walking, walked, steered, rings, tap, drag, key } = setUp();
		walking.dispose();
		tap();
		drag(50, 80, 0, -DRAG_REACH);
		key('keydown', 'ArrowUp');
		walking.update();
		expect(walked).toEqual([]);
		expect(steered).toEqual([]);
		expect(rings).toEqual([]);
	});
});
