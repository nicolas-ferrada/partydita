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

function setUp(takes: () => boolean = () => true, follows: () => boolean = () => true) {
	const captured: number[] = [];
	const element = Object.assign(new EventTarget(), {
		setPointerCapture: (id: number) => captured.push(id),
	});
	const taps: PagePoint[] = [];
	const drags: [PagePoint, PagePoint][] = [];
	const ends: number[] = [];
	// A mouse's presses, its holds, and how many holds each press followed had once it ended.
	const pressed: PagePoint[] = [];
	const holds: PagePoint[] = [];
	const holdEnds: number[] = [];
	const presses = watchPresses(element as unknown as HTMLElement, {
		takes,
		onTap: (at) => taps.push(at),
		onDrag: (from, to) => drags.push([from, to]),
		onDragEnd: () => ends.push(drags.length),
		onPress: (at) => (pressed.push(at), follows()),
		onHold: (at) => holds.push(at),
		onHoldEnd: () => holdEnds.push(holds.length),
	});
	const send = (type: string, init: PointerInit): void => {
		element.dispatchEvent(pointer(type, init));
	};
	const touch = (fingers: number): boolean => {
		const event = touchMove(fingers);
		element.dispatchEvent(event);
		return event.defaultPrevented;
	};
	/** The page's menu, as a right click or a long press asks for it: whether it was kept from opening. */
	const menu = (): boolean => {
		const event = new Event('contextmenu', { cancelable: true });
		element.dispatchEvent(event);
		return event.defaultPrevented;
	};
	return {
		presses,
		taps,
		drags,
		ends,
		pressed,
		holds,
		holdEnds,
		captured,
		send,
		touch,
		menu,
	};
}

const MOUSE = { pointerType: 'mouse' } as const;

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

	it("doesn't take a mouse's middle button, a pen's barrel button, or a second finger", () => {
		const { taps, pressed, captured, send } = setUp();
		send('pointerdown', { x: 50, y: 60, time: 0, button: 1, buttons: 4, ...MOUSE });
		send('pointerup', { x: 50, y: 60, time: 50, button: 1, buttons: 0, ...MOUSE });
		send('pointerdown', { x: 50, y: 60, time: 60, button: 2, buttons: 2, pointerType: 'pen' });
		send('pointerup', { x: 50, y: 60, time: 70, button: 2, buttons: 0, pointerType: 'pen' });
		send('pointerdown', { x: 50, y: 60, time: 100, id: 2, isPrimary: false });
		send('pointerup', { x: 50, y: 60, time: 150, id: 2, isPrimary: false });
		expect(taps).toEqual([]);
		expect(pressed).toEqual([]);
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
		send('pointerdown', { x: 100, y: 300, time: 100, ...MOUSE });
		send('pointermove', { x: 100, y: 250, time: 120, ...MOUSE });
		send('pointermove', { x: 100 + DRAG_REACH * 3, y: 250, time: 140, ...MOUSE });
		send('pointerup', { x: 100 + DRAG_REACH * 3, y: 250, time: 160, ...MOUSE });
		send('pointerdown', { x: 50, y: 60, time: 200, ...MOUSE });
		send('pointerup', { x: 50, y: 60, time: 240, ...MOUSE });
		expect(drags).toHaveLength(1);
		expect(ends).toEqual([1]);
		expect(taps).toEqual([]);
		// Still followed, so that it lets go here, pressing nothing it strays over.
		expect(captured).toHaveLength(3);
	});

	it('reports a mouse’s press as it goes down, however it moves or long it lasts after', () => {
		const { pressed, holds, holdEnds, captured, send } = setUp();
		// A click made while the mouse moves, straying past a tap's.
		send('pointerdown', { x: 100, y: 300, time: 0, id: 1, ...MOUSE });
		expect(pressed).toEqual([{ x: 100, y: 300 }]);
		expect(captured).toEqual([1]);
		send('pointermove', { x: 100 + TAP.slop * 3, y: 300, time: 20, id: 1, ...MOUSE });
		send('pointerup', { x: 100 + TAP.slop * 3, y: 300, time: 40, id: 1, buttons: 0, ...MOUSE });
		// One held long, and let go where it went down.
		send('pointerdown', { x: 50, y: 60, time: 100, id: 1, ...MOUSE });
		send('pointerup', { x: 50, y: 60, time: 100 + TAP.ms * 3, id: 1, buttons: 0, ...MOUSE });
		// Ten quick ones on ten spots.
		for (let k = 0; k < 10; k++) {
			const time = 5000 + k * 30;
			send('pointerdown', { x: 10 * k, y: 200, time, id: 1, ...MOUSE });
			send('pointermove', { x: 10 * k + 15, y: 205, time: time + 10, id: 1, ...MOUSE });
			send('pointerup', { x: 10 * k + 15, y: 205, time: time + 20, id: 1, buttons: 0, ...MOUSE });
		}
		expect(pressed).toHaveLength(12);
		expect(pressed.slice(2)).toEqual(Array.from({ length: 10 }, (_, k) => ({ x: 10 * k, y: 200 })));
		// Each was followed while held, and over once let go.
		expect(holds).toHaveLength(11);
		expect(holdEnds).toHaveLength(12);
	});

	it('follows a mouse’s press while it’s held, wherever it goes, until it’s let go', () => {
		const { pressed, holds, holdEnds, send } = setUp();
		send('pointerdown', { x: 100, y: 300, time: 0, ...MOUSE });
		send('pointermove', { x: 104, y: 300, time: 20, ...MOUSE });
		send('pointermove', { x: 400, y: -20, time: 40, ...MOUSE });
		// Another pointer's moves aren't this press's.
		send('pointermove', { x: 0, y: 0, time: 50, id: 8, ...MOUSE });
		expect(holds).toEqual([
			{ x: 104, y: 300 },
			{ x: 400, y: -20 },
		]);
		expect(holdEnds).toEqual([]);
		send('pointerup', { x: 400, y: -20, time: 60, buttons: 0, ...MOUSE });
		expect(holdEnds).toEqual([2]);
		send('pointermove', { x: 300, y: 300, time: 80, buttons: 0, ...MOUSE });
		expect(holds).toHaveLength(2);
		expect(pressed).toHaveLength(1);
	});

	it('doesn’t follow a mouse’s press that something took as it went down', () => {
		const { pressed, holds, holdEnds, captured, send } = setUp(
			() => true,
			() => false,
		);
		send('pointerdown', { x: 100, y: 300, time: 0, ...MOUSE });
		send('pointermove', { x: 200, y: 300, time: 20, ...MOUSE });
		send('pointerup', { x: 200, y: 300, time: 40, buttons: 0, ...MOUSE });
		expect(pressed).toHaveLength(1);
		// Still captured, so that it lets go here, pressing nothing it strays over.
		expect(captured).toHaveLength(1);
		expect(holds).toEqual([]);
		expect(holdEnds).toEqual([]);
	});

	it('takes a mouse’s other button as its main one, and keeps the page’s menu from opening', () => {
		const { pressed, holds, holdEnds, send, menu } = setUp();
		const right = { button: 2, buttons: 2, ...MOUSE } as const;
		send('pointerdown', { x: 100, y: 300, time: 0, ...right });
		send('pointermove', { x: 150, y: 300, time: 20, ...right, button: -1 });
		expect(menu()).toBe(true);
		send('pointerup', { x: 150, y: 300, time: 40, ...right, buttons: 0 });
		expect(pressed).toEqual([{ x: 100, y: 300 }]);
		expect(holds).toEqual([{ x: 150, y: 300 }]);
		// Let go, as the menu comes after it on some systems: no press is left held.
		expect(holdEnds).toEqual([1]);
		expect(menu()).toBe(true);
		// Held with the main button too, it's followed until both are let go.
		send('pointerdown', { x: 10, y: 10, time: 100, ...right });
		send('pointermove', { x: 20, y: 10, time: 120, ...MOUSE, button: 0, buttons: 3 });
		send('pointermove', { x: 30, y: 10, time: 140, ...MOUSE, button: 2, buttons: 1 });
		expect(holds).toHaveLength(3);
		send('pointermove', { x: 40, y: 10, time: 160, ...MOUSE, button: 0, buttons: 0 });
		expect(holdEnds).toEqual([1, 3]);
	});

	it('leaves the page’s menu to a finger’s long press', () => {
		const { send, menu } = setUp();
		send('pointerdown', { x: 100, y: 300, time: 0 });
		expect(menu()).toBe(false);
		send('pointerup', { x: 100, y: 300, time: 900 });
		expect(menu()).toBe(false);
	});

	it('gives up a mouse’s press once its buttons are found let go, or as it’s cancelled', () => {
		const { holds, holdEnds, presses, send } = setUp();
		send('pointerdown', { x: 100, y: 300, time: 0, ...MOUSE });
		send('pointermove', { x: 100, y: 300, time: 20, buttons: 0, ...MOUSE });
		expect(holdEnds).toEqual([0]);
		send('pointermove', { x: 120, y: 300, time: 30, buttons: 1, ...MOUSE });
		send('pointerup', { x: 100, y: 300, time: 40, buttons: 0, ...MOUSE });
		expect(holds).toEqual([]);
		expect(holdEnds).toEqual([0]);
		send('pointerdown', { x: 100, y: 300, time: 100, ...MOUSE });
		presses.cancel();
		send('pointerdown', { x: 100, y: 300, time: 200, ...MOUSE });
		send('pointercancel', { x: 100, y: 300, time: 220, ...MOUSE });
		// A second press while one is held, its release untold, takes its place.
		send('pointerdown', { x: 100, y: 300, time: 300, ...MOUSE });
		send('pointerdown', { x: 100, y: 300, time: 400, ...MOUSE });
		expect(holdEnds).toEqual([0, 0, 0, 0]);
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
