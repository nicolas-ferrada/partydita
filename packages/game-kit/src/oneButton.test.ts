import { PAD_PRESS, PAD_RELEASE } from '@partydita/ui';
import { describe, expect, it } from 'vitest';
import {
	eventTime,
	gestureOf,
	HOLD_MS,
	listenOneButton,
	serverTimeOf,
	SWIPE_MS,
	SWIPE_PX,
	swipeOf,
	type ButtonInput,
} from './oneButton';

// The server's clock is this far ahead of the page's, by the room's estimate.
const OFFSET = 1_700_000_000_000;

/** An event of `type` with what a browser's would carry, `timeStamp` its own time. */
function event(type: string, fields: Record<string, unknown> = {}): Event {
	const made = new Event(type, { cancelable: true });
	for (const [name, value] of Object.entries(fields)) {
		Object.defineProperty(made, name, { value });
	}
	return made;
}

/** A stage on a page, with the page's clock at `time`, and the inputs it reported. */
function setUp({ clockKnown = true } = {}) {
	let time = 1000;
	const window = new EventTarget();
	const page = Object.assign(new EventTarget(), {
		visibilityState: 'visible' as DocumentVisibilityState,
		defaultView: window,
	});
	const captured: number[] = [];
	const stage = Object.assign(new EventTarget(), {
		ownerDocument: page,
		setPointerCapture: (id: number) => void captured.push(id),
	});
	const inputs: ButtonInput[] = [];
	const stop = listenOneButton(stage as unknown as HTMLElement, {
		clock: { now: () => (clockKnown ? time + OFFSET : null) },
		onInput: (input) => void inputs.push(input),
		now: () => time,
	});
	// An event comes at its own time, or later where the page's clock has moved on further.
	const pointer = (type: string, at: number, fields: Record<string, unknown> = {}) => {
		time = Math.max(time, at);
		const made = event(type, {
			pointerId: 1,
			button: 0,
			clientX: 100,
			clientY: 100,
			timeStamp: at,
			...fields,
		});
		stage.dispatchEvent(made);
		return made;
	};
	const key = (type: string, name: string, at: number, fields: Record<string, unknown> = {}) => {
		time = Math.max(time, at);
		const made = event(type, { key: name, repeat: false, timeStamp: at, ...fields });
		stage.dispatchEvent(made);
		return made;
	};
	return {
		stage,
		page,
		window,
		inputs,
		captured,
		stop,
		pointer,
		key,
		/** The page's clock moves on to `to`. */
		at: (to: number) => (time = to),
		/** What the inputs were, by kind and gesture. */
		kinds: () =>
			inputs.map((input) =>
				input.kind === 'release'
					? `release ${input.gesture}`
					: input.kind === 'swipe'
						? `swipe ${input.direction}`
						: input.kind,
			),
	};
}

describe('the times', () => {
	it('takes an event’s own time, or now where it has none that can be', () => {
		expect(eventTime(950, 1000)).toBe(950);
		expect(eventTime(0, 1000)).toBe(1000);
		// An old browser's time since the epoch.
		expect(eventTime(OFFSET, 1000)).toBe(1000);
	});

	it('reads an event’s time on the server’s clock, by how long ago it was', () => {
		expect(serverTimeOf(950, 1000, { now: () => 5000 })).toBe(4950);
		expect(serverTimeOf(950, 1000, { now: () => null })).toBeNull();
	});
});

describe('the gestures', () => {
	it('is a tap under the hold’s time, and a hold from it', () => {
		expect(gestureOf(0, null)).toBe('tap');
		expect(gestureOf(HOLD_MS - 1, null)).toBe('tap');
		expect(gestureOf(HOLD_MS, null)).toBe('hold');
		expect(gestureOf(120, 'left')).toBe('swipe');
	});

	it('is a swipe quick, far and sideways enough', () => {
		expect(swipeOf(200, SWIPE_PX, 0)).toBe('right');
		expect(swipeOf(200, -SWIPE_PX, 10)).toBe('left');
		expect(swipeOf(200, SWIPE_PX - 1, 0)).toBeNull();
		expect(swipeOf(SWIPE_MS + 1, 200, 0)).toBeNull();
		expect(swipeOf(200, 60, 60)).toBeNull();
	});
});

describe('listenOneButton', () => {
	it('reports a tap from a finger or the mouse, each at its own time on both clocks', () => {
		const { pointer, inputs, at, captured } = setUp();
		at(1050);
		pointer('pointerdown', 1010);
		at(1200);
		pointer('pointerup', 1090);
		expect(inputs).toEqual([
			{ kind: 'press', time: 1010, serverTime: 1010 + OFFSET },
			{ kind: 'release', time: 1090, serverTime: 1090 + OFFSET, held: 80, gesture: 'tap' },
		]);
		// Its release comes to the stage wherever the pointer goes.
		expect(captured).toEqual([1]);
	});

	it('reports a hold, as long as it was held', () => {
		const { pointer, kinds, inputs } = setUp();
		pointer('pointerdown', 1000);
		pointer('pointerup', 1000 + HOLD_MS + 200);
		expect(kinds()).toEqual(['press', 'release hold']);
		expect(inputs[1]).toMatchObject({ held: HOLD_MS + 200 });
	});

	it('reports times with no server time before the clock is known', () => {
		const { pointer, inputs } = setUp({ clockKnown: false });
		pointer('pointerdown', 1000);
		expect(inputs).toEqual([{ kind: 'press', time: 1000, serverTime: null }]);
	});

	it('reports a quick sideways stroke as a swipe, right before its release', () => {
		const { pointer, kinds } = setUp();
		pointer('pointerdown', 1000, { clientX: 300 });
		pointer('pointerup', 1150, { clientX: 300 - SWIPE_PX - 10, clientY: 110 });
		pointer('pointerdown', 1300, { clientX: 100 });
		pointer('pointerup', 1400, { clientX: 100 + SWIPE_PX });
		expect(kinds()).toEqual([
			'press',
			'swipe left',
			'release swipe',
			'press',
			'swipe right',
			'release swipe',
		]);
	});

	it('takes one press at a time, and no other button of the mouse', () => {
		const { pointer, kinds } = setUp();
		pointer('pointerdown', 1000, { button: 2 });
		pointer('pointerdown', 1010);
		pointer('pointerdown', 1020, { pointerId: 2 });
		pointer('pointerup', 1030, { pointerId: 2 });
		pointer('pointerup', 1040);
		expect(kinds()).toEqual(['press', 'release tap']);
	});

	it('releases a pointer the browser took, or the stage lost, and only once', () => {
		const { pointer, kinds, inputs } = setUp();
		pointer('pointerdown', 1000);
		pointer('pointercancel', 1500);
		pointer('lostpointercapture', 1510);
		pointer('pointerdown', 2000);
		pointer('lostpointercapture', 2100);
		pointer('pointerup', 2110);
		expect(kinds()).toEqual(['press', 'release hold', 'press', 'release tap']);
		expect(inputs[1]).toMatchObject({ time: 1500, held: 500 });
	});

	it('presses with the space bar or Enter, ignoring its repeats, and swipes with the arrows', () => {
		const { key, kinds } = setUp();
		const down = key('keydown', ' ', 1000);
		key('keydown', ' ', 1030, { repeat: true });
		const up = key('keyup', ' ', 1400);
		key('keydown', 'Enter', 1500);
		key('keyup', 'Enter', 1550);
		const arrow = key('keydown', 'ArrowLeft', 1600);
		key('keydown', 'ArrowLeft', 1630, { repeat: true });
		key('keydown', 'ArrowRight', 1700);
		expect(kinds()).toEqual([
			'press',
			'release hold',
			'press',
			'release tap',
			'swipe left',
			'swipe right',
		]);
		// None of them scrolls the page or presses anything else.
		expect([down.defaultPrevented, up.defaultPrevented, arrow.defaultPrevented]).toEqual([
			true,
			true,
			true,
		]);
	});

	it('leaves every other key, and a shortcut, to the page', () => {
		const { key, inputs } = setUp();
		const tab = key('keydown', 'Tab', 1000);
		const escape = key('keydown', 'Escape', 1000);
		const shortcut = key('keydown', ' ', 1000, { ctrlKey: true });
		expect(inputs).toEqual([]);
		expect([tab.defaultPrevented, escape.defaultPrevented, shortcut.defaultPrevented]).toEqual([
			false,
			false,
			false,
		]);
	});

	it('releases a key held as the focus leaves the stage, but not a finger', () => {
		const { key, pointer, stage, kinds, at } = setUp();
		key('keydown', ' ', 1000);
		at(1100);
		stage.dispatchEvent(event('blur'));
		pointer('pointerdown', 1200);
		stage.dispatchEvent(event('blur'));
		expect(kinds()).toEqual(['press', 'release tap', 'press']);
	});

	it('releases what’s held as the page hides or the window loses the focus', () => {
		const { pointer, key, page, window, kinds, at } = setUp();
		pointer('pointerdown', 1000);
		at(1500);
		page.visibilityState = 'hidden';
		page.dispatchEvent(event('visibilitychange'));
		page.visibilityState = 'visible';
		key('keydown', ' ', 2000);
		at(2100);
		window.dispatchEvent(event('blur'));
		expect(kinds()).toEqual(['press', 'release hold', 'press', 'release tap']);
	});

	it('presses with a controller’s A and swipes with its d-pad’s sides, which it takes from the page, and leaves its other buttons', () => {
		const { stage, kinds } = setUp();
		const presses = ['a', 'left', 'right', 'down', 'up', 'b'].map(
			(detail) => new CustomEvent(PAD_PRESS, { detail, cancelable: true }),
		);
		for (const press of presses) stage.dispatchEvent(press);
		expect(kinds()).toEqual(['press', 'swipe left', 'swipe right']);
		expect(presses.map((press) => press.defaultPrevented)).toEqual([
			true,
			true,
			true,
			false,
			false,
			false,
		]);
	});

	it('holds with a controller’s A for as long as it stays down, and taps with a quick one', () => {
		const { stage, kinds, at } = setUp();
		const pad = (type: string) =>
			stage.dispatchEvent(new CustomEvent(type, { detail: 'a', cancelable: true }));
		pad(PAD_PRESS);
		at(1000 + HOLD_MS + 200);
		pad(PAD_PRESS);
		pad(PAD_RELEASE);
		at(2000);
		pad(PAD_PRESS);
		at(2050);
		pad(PAD_RELEASE);
		expect(kinds()).toEqual(['press', 'release hold', 'press', 'release tap']);
	});

	it('takes no controller’s release for a press of another kind', () => {
		const { stage, pointer, kinds } = setUp();
		pointer('pointerdown', 1000);
		stage.dispatchEvent(new CustomEvent(PAD_RELEASE, { detail: 'a' }));
		pointer('pointerup', 1500);
		expect(kinds()).toEqual(['press', 'release hold']);
	});

	it('opens no menu on a long press', () => {
		const { stage } = setUp();
		const menu = event('contextmenu');
		stage.dispatchEvent(menu);
		expect(menu.defaultPrevented).toBe(true);
	});

	it('listens to nothing once stopped', () => {
		const { pointer, key, page, stop, inputs } = setUp();
		stop();
		pointer('pointerdown', 1000);
		key('keydown', ' ', 1000);
		page.dispatchEvent(event('visibilitychange'));
		expect(inputs).toEqual([]);
	});
});
