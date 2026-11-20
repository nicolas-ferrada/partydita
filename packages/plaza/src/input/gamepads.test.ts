import { describe, expect, it } from 'vitest';
import { buttonHeld, watchGamepads } from './gamepads';

interface FakePad {
	connected: boolean;
	mapping: string;
	axes: number[];
	buttons?: { pressed: boolean }[];
}

/** A window whose gamepads the test sets, counting how often they're read. */
function fakeWindow(getGamepads?: () => (FakePad | null)[]) {
	const pads: (FakePad | null)[] = [null, null, null, null];
	let reads = 0;
	const navigator = {
		getGamepads:
			getGamepads ??
			(() => {
				reads++;
				return pads;
			}),
	};
	const window = Object.assign(new EventTarget(), { navigator });
	return {
		window: window as unknown as Window,
		pads,
		reads: () => reads,
		connect(pad: FakePad) {
			pads[0] = pad;
			window.dispatchEvent(new Event('gamepadconnected'));
		},
	};
}

describe('watchGamepads', () => {
	it('reads nothing until a gamepad connects', () => {
		const fake = fakeWindow();
		const gamepads = watchGamepads(fake.window);
		const before = fake.reads();
		for (let i = 0; i < 10; i++) expect(gamepads.stick()).toEqual({ x: 0, y: 0 });
		expect(fake.reads()).toBe(before);
	});

	it("reads the connected gamepad's left stick on every call", () => {
		const fake = fakeWindow();
		const gamepads = watchGamepads(fake.window);
		const pad = { connected: true, mapping: 'standard', axes: [0, -1] };
		fake.connect(pad);
		expect(gamepads.stick().y).toBeCloseTo(1);
		pad.axes = [1, 0];
		expect(gamepads.stick().x).toBeCloseTo(1);
	});

	it('reads a gamepad connected before it started', () => {
		const fake = fakeWindow();
		fake.pads[1] = { connected: true, mapping: 'standard', axes: [-1, 0] };
		expect(watchGamepads(fake.window).stick().x).toBeCloseTo(-1);
	});

	it('stays still where the page may not read gamepads', () => {
		const fake = fakeWindow(() => {
			throw new Error('not allowed');
		});
		const gamepads = watchGamepads(fake.window);
		fake.window.dispatchEvent(new Event('gamepadconnected'));
		expect(gamepads.stick()).toEqual({ x: 0, y: 0 });
	});

	it("reads the connected gamepad's buttons, and none until one connects", () => {
		const fake = fakeWindow();
		const gamepads = watchGamepads(fake.window);
		const before = fake.reads();
		expect(gamepads.held(2)).toBe(false);
		expect(fake.reads()).toBe(before);
		const pad: FakePad = { connected: true, mapping: 'standard', axes: [0, 0], buttons: [] };
		fake.connect(pad);
		expect(gamepads.held(2)).toBe(false);
		pad.buttons = [{ pressed: false }, { pressed: false }, { pressed: true }];
		expect(gamepads.held(2)).toBe(true);
		expect(gamepads.held(0)).toBe(false);
	});

	it('stops reading once the gamepad disconnects', () => {
		const fake = fakeWindow();
		const gamepads = watchGamepads(fake.window);
		fake.connect({ connected: true, mapping: 'standard', axes: [1, 0] });
		fake.pads[0] = null;
		fake.window.dispatchEvent(new Event('gamepaddisconnected'));
		const before = fake.reads();
		expect(gamepads.stick()).toEqual({ x: 0, y: 0 });
		expect(fake.reads()).toBe(before);
	});
});

describe('buttonHeld', () => {
	const pad = (held: number[], mapping = 'standard') => ({
		mapping,
		buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: held.includes(i) })),
	});

	it('reads a button held on any gamepad in the standard mapping', () => {
		expect(buttonHeld([pad([]), pad([2])], 2)).toBe(true);
		expect(buttonHeld([pad([0, 1, 3])], 2)).toBe(false);
	});

	it('leaves out a gamepad the browser has no mapping for, and one with fewer buttons', () => {
		expect(buttonHeld([pad([2], '')], 2)).toBe(false);
		expect(buttonHeld([{ mapping: 'standard', buttons: [{ pressed: true }] }], 2)).toBe(false);
	});
});
