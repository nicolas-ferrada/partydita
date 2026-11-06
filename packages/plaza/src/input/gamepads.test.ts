import { describe, expect, it } from 'vitest';
import { watchGamepads } from './gamepads';

interface FakePad {
	connected: boolean;
	mapping: string;
	axes: number[];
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
