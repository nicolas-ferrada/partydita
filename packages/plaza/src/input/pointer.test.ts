import { describe, expect, it } from 'vitest';
import { watchTaps } from './pointer';

interface PointerInit {
	readonly x: number;
	readonly y: number;
	readonly time: number;
	readonly id?: number;
	readonly button?: number;
	readonly isPrimary?: boolean;
}

/** A pointer event as the browser sends it, which the test dispatches. */
function pointer(type: string, { x, y, time, id = 1, button = 0, isPrimary = true }: PointerInit) {
	const event = Object.assign(new Event(type), {
		clientX: x,
		clientY: y,
		pointerId: id,
		button,
		isPrimary,
	});
	// An event's time stamp has only a getter, so this one shadows it.
	return Object.defineProperty(event, 'timeStamp', { value: time });
}

function setUp() {
	const element = new EventTarget();
	const taps: [number, number][] = [];
	const stop = watchTaps(element as HTMLElement, (x, y) => taps.push([x, y]));
	const send = (type: string, init: PointerInit): void => {
		element.dispatchEvent(pointer(type, init));
	};
	return { taps, stop, send };
}

describe('watchTaps', () => {
	it('reports a tap where it was let go', () => {
		const { taps, send } = setUp();
		send('pointerdown', { x: 50, y: 60, time: 1000 });
		send('pointerup', { x: 52, y: 61, time: 1100 });
		expect(taps).toEqual([[52, 61]]);
	});

	it("doesn't report a drag, a press the browser took over, or a long press", () => {
		const { taps, send } = setUp();
		send('pointerdown', { x: 50, y: 60, time: 0 });
		send('pointermove', { x: 90, y: 60, time: 50 });
		send('pointerup', { x: 90, y: 60, time: 100 });
		send('pointerdown', { x: 50, y: 60, time: 200 });
		send('pointercancel', { x: 50, y: 60, time: 250 });
		send('pointerup', { x: 50, y: 60, time: 300 });
		send('pointerdown', { x: 50, y: 60, time: 400 });
		send('pointerup', { x: 50, y: 60, time: 1400 });
		expect(taps).toEqual([]);
	});

	it("doesn't take a mouse's other buttons, or a second finger", () => {
		const { taps, send } = setUp();
		send('pointerdown', { x: 50, y: 60, time: 0, button: 2 });
		send('pointerup', { x: 50, y: 60, time: 50, button: 2 });
		send('pointerdown', { x: 50, y: 60, time: 100, id: 2, isPrimary: false });
		send('pointerup', { x: 50, y: 60, time: 150, id: 2, isPrimary: false });
		expect(taps).toEqual([]);
	});

	it('stops listening when asked', () => {
		const { taps, stop, send } = setUp();
		stop();
		send('pointerdown', { x: 50, y: 60, time: 0 });
		send('pointerup', { x: 50, y: 60, time: 50 });
		expect(taps).toEqual([]);
	});
});
