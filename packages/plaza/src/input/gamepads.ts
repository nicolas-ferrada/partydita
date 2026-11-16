// The window's gamepads, read for their left stick and their buttons whenever the plaza draws a
// frame, and only while one is connected.
import { STILL, type ScreenDirection } from './screen';
import { leftStick } from './stick';

export interface Gamepads {
	/** The way the left stick tilted furthest points now, or still. */
	stick(): ScreenDirection;
	/** Whether the button at `index` in the standard mapping is held on any gamepad now. */
	held(index: number): boolean;
	/** Stops listening for gamepads. */
	dispose(): void;
}

/** What this reads of a gamepad's buttons. A Gamepad is one. */
export interface PadButtons {
	readonly mapping: string;
	readonly buttons: readonly { readonly pressed: boolean }[];
}

/**
 * Whether any of `pads` holds the button at `index` in the standard mapping. One the browser
 * doesn't recognize has no mapping, so its buttons could be anything, and it's left out.
 */
export const buttonHeld = (pads: readonly PadButtons[], index: number): boolean =>
	pads.some((pad) => pad.mapping === 'standard' && pad.buttons[index]?.pressed === true);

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
		held: (index) => any && buttonHeld(connected(), index),
		dispose() {
			window.removeEventListener('gamepadconnected', update);
			window.removeEventListener('gamepaddisconnected', update);
		},
	};
}
