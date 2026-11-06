// The window's gamepads, read for their left stick whenever the plaza draws a frame, and only while
// one is connected.
import { STILL, type ScreenDirection } from './screen';
import { leftStick } from './stick';

export interface Gamepads {
	/** The way the left stick tilted furthest points now, or still. */
	stick(): ScreenDirection;
	/** Stops listening for gamepads. */
	dispose(): void;
}

export function watchGamepads(window: Window): Gamepads {
	const connected = (): Gamepad[] => {
		try {
			return Array.from(window.navigator.getGamepads()).filter(
				(pad): pad is Gamepad => pad !== null && pad.connected,
			);
		} catch {
			// A page outside a secure context has no getGamepads, and a permissions policy can forbid it.
			return [];
		}
	};
	// Browsers show a gamepad only after its first press, which this hears as it connects.
	let any = connected().length > 0;
	const update = (): void => {
		any = connected().length > 0;
	};
	window.addEventListener('gamepadconnected', update);
	window.addEventListener('gamepaddisconnected', update);
	return {
		stick: () => (any ? leftStick(connected()) : STILL),
		dispose() {
			window.removeEventListener('gamepadconnected', update);
			window.removeEventListener('gamepaddisconnected', update);
		},
	};
}
