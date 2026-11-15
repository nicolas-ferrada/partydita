import { describe, expect, it } from 'vitest';
import { DRAG_REACH, type PagePoint } from './drag';
import { watchPresses } from './pointer';
import { TAP } from './tap';

interface PointerInit {
	readonly x: number;
	readonly y: number;
	readonly time: number;
	readonly id?: number;
	readonly button?: number;
	readonly buttons?: number;
	readonly isPrimary?: boolean;
	readonly pointerType?: string;
}

/** A pointer event as the browser sends it, which the test dispatches. */
function pointer(
	type: string,
	{
		x,
		y,
		time,
		id = 1,
		button = 0,
		buttons = 1,
		isPrimary = true,
		pointerType = 'touch',
	}: PointerInit,
) {
	const event = Object.assign(new Event(type), {
		clientX: x,
		clientY: y,
		pointerId: id,
		button,
		buttons,
		isPrimary,
		pointerType,
	});
	// An event's time stamp has only a getter, so this one shadows it.
	return Object.defineProperty(event, 'timeStamp', { value: time });
}

/** A touch's move, with how many fingers are on the screen. */
function touchMove(fingers: number) {
	return Object.assign(new Event('touchmove', { cancelable: true }), {
		touches: Array.from({ length: fingers }, () => ({})),
	});
}

function setUp(takes: () => boolean = () => true) {
	const captured: number[] = [];
	const element = Object.assign(new EventTarget(), {
		setPointerCapture: (id: number) => captured.push(id),
	});
	const taps: PagePoint[] = [];
	const drags: [PagePoint, PagePoint][] = [];
	const ends: number[] = [];
	const presses = watchPresses(element as unknown as HTMLElement, {
		takes,
		onTap: (at) => taps.push(at),
		onDrag: (from, to) => drags.push([from, to]),
		onDragEnd: () => ends.push(drags.length),
	});
	const send = (type: string, init: PointerInit): void => {
		element.dispatchEvent(pointer(type, init));
	};
	const touch = (fingers: number): boolean => {
		const event = touchMove(fingers);
		element.dispatchEvent(event);
		return event.defaultPrevented;
	};
	return { presses, taps, drags, ends, captured, send, touch };
}

describe('watchPresses', () => {
	it('reports a tap where it was let go', () => {
		const { taps, drags, send } = setUp();
		send('pointerdown', { x: 50, y: 60, time: 1000 });
		send('pointermove', { x: 51, y: 61, time: 1050 });
		send('pointerup', { x: 52, y: 61, time: 1100 });
		expect(taps).toEqual([{ x: 52, y: 61 }]);
		expect(drags).toEqual([]);
	});

	it("doesn't report a drag, a press the browser took over, or a long press as a tap", () => {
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
		const { taps, captured, send } = setUp();
		send('pointerdown', { x: 50, y: 60, time: 0, button: 2, pointerType: 'mouse' });
		send('pointerup', { x: 50, y: 60, time: 50, button: 2, pointerType: 'mouse' });
		send('pointerdown', { x: 50, y: 60, time: 100, id: 2, isPrimary: false });
		send('pointerup', { x: 50, y: 60, time: 150, id: 2, isPrimary: false });
		expect(taps).toEqual([]);
		expect(captured).toEqual([]);
	});

	it('reports a drag from where it went down, once past a tap’s stray, until it’s let go', () => {
		const { taps, drags, ends, captured, send } = setUp();
		send('pointerdown', { x: 100, y: 300, time: 0, id: 7 });
		expect(captured).toEqual([7]);
		send('pointermove', { x: 100, y: 300 - TAP.slop, time: 20, id: 7 });
		expect(drags).toEqual([]);
		send('pointermove', { x: 100, y: 300 - TAP.slop - 1, time: 40, id: 7 });
		// Back within the stray, it's still a drag, as a stick let back to its middle.
		send('pointermove', { x: 101, y: 300, time: 60, id: 7 });
		send('pointermove', { x: 100 + DRAG_REACH * 3, y: 300, time: 80, id: 7 });
		// Another pointer's moves aren't this press's.
		send('pointermove', { x: 0, y: 0, time: 90, id: 8 });
		const from = { x: 100, y: 300 };
		expect(drags).toEqual([
			[from, { x: 100, y: 300 - TAP.slop - 1 }],
			[from, { x: 101, y: 300 }],
			[from, { x: 100 + DRAG_REACH * 3, y: 300 }],
		]);
		expect(ends).toEqual([]);
		send('pointerup', { x: 100 + DRAG_REACH * 3, y: 300, time: 100, id: 7 });
		expect(ends).toEqual([3]);
		expect(taps).toEqual([]);
		send('pointermove', { x: 0, y: 0, time: 120, id: 7 });
		expect(drags).toHaveLength(3);
	});

	it('ends a drag the browser takes over, or a second finger gives up, or that’s cancelled', () => {
		const { drags, ends, send, presses } = setUp();
		const drag = (time: number): void => {
			send('pointerdown', { x: 100, y: 300, time });
			send('pointermove', { x: 100, y: 250, time: time + 20 });
		};
		drag(0);
		send('pointercancel', { x: 100, y: 250, time: 40 });
		drag(100);
		send('pointerdown', { x: 200, y: 200, time: 140, id: 2, isPrimary: false });
		// The first finger goes on, unheeded.
		send('pointermove', { x: 100, y: 200, time: 160 });
		drag(200);
		presses.cancel();
		expect(ends).toEqual([1, 2, 3]);
		expect(drags).toHaveLength(3);
	});

	it('reports a pen’s drag as a finger’s, but neither a drag nor a tap of a mouse’s', () => {
		const { taps, drags, ends, captured, send } = setUp();
		const pen = { pointerType: 'pen' } as const;
		send('pointerdown', { x: 100, y: 300, time: 0, ...pen });
		send('pointermove', { x: 100, y: 250, time: 20, ...pen });
		send('pointerup', { x: 100, y: 250, time: 40, ...pen });
		expect(drags).toEqual([
			[
				{ x: 100, y: 300 },
				{ x: 100, y: 250 },
			],
		]);
		expect(ends).toEqual([1]);
		const mouse = { pointerType: 'mouse' } as const;
		send('pointerdown', { x: 100, y: 300, time: 100, ...mouse });
		send('pointermove', { x: 100, y: 250, time: 120, ...mouse });
		send('pointermove', { x: 100 + DRAG_REACH * 3, y: 250, time: 140, ...mouse });
		send('pointerup', { x: 100 + DRAG_REACH * 3, y: 250, time: 160, ...mouse });
		expect(drags).toHaveLength(1);
		expect(ends).toEqual([1]);
		expect(taps).toEqual([]);
		// Still followed, so that it lets go here, pressing nothing it strays over.
		expect(captured).toHaveLength(2);
		// A mouse's click is a tap, as a finger's.
		send('pointerdown', { x: 50, y: 60, time: 200, ...mouse });
		send('pointermove', { x: 51, y: 60, time: 220, ...mouse });
		send('pointerup', { x: 51, y: 60, time: 240, ...mouse });
		expect(taps).toEqual([{ x: 51, y: 60 }]);
	});

	it('gives up a mouse’s press once its button is found let go', () => {
		const { taps, send } = setUp();
		const mouse = { pointerType: 'mouse' } as const;
		send('pointerdown', { x: 100, y: 300, time: 0, ...mouse });
		send('pointermove', { x: 100, y: 300, time: 20, buttons: 0, ...mouse });
		send('pointerup', { x: 100, y: 300, time: 40, buttons: 0, ...mouse });
		expect(taps).toEqual([]);
	});

	it('keeps one finger’s moves from scrolling the page while it follows it, but not two', () => {
		let takes = true;
		const { ends, send, touch } = setUp(() => takes);
		expect(touch(1)).toBe(false);
		send('pointerdown', { x: 100, y: 300, time: 0 });
		expect(touch(1)).toBe(true);
		send('pointermove', { x: 100, y: 250, time: 20 });
		expect(touch(1)).toBe(true);
		// A second finger: the drag ends, and the pinch is the browser's.
		expect(touch(2)).toBe(false);
		expect(ends).toEqual([1]);
		expect(touch(1)).toBe(false);
		send('pointerup', { x: 100, y: 250, time: 40 });
		// A press it doesn't take is the browser's too.
		takes = false;
		send('pointerdown', { x: 100, y: 300, time: 100 });
		expect(touch(1)).toBe(false);
	});

	it('stops listening when asked, and ends the drag under way', () => {
		const { taps, drags, ends, presses, send, touch } = setUp();
		send('pointerdown', { x: 100, y: 300, time: 0 });
		send('pointermove', { x: 100, y: 250, time: 20 });
		presses.dispose();
		expect(ends).toEqual([1]);
		send('pointermove', { x: 100, y: 200, time: 40 });
		send('pointerdown', { x: 50, y: 60, time: 100 });
		send('pointerup', { x: 50, y: 60, time: 150 });
		expect(drags).toHaveLength(1);
		expect(taps).toEqual([]);
		expect(touch(1)).toBe(false);
	});
});
