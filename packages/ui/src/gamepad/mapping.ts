// Reads which of the buttons the app uses are held, from gamepads in the standard mapping.

/** The gamepad buttons the app uses: the d-pad, A to press, and B to go back. */
export type PadButton = 'up' | 'down' | 'left' | 'right' | 'a' | 'b';

/** What this reads of a gamepad. A Gamepad is one. */
export interface PadState {
	readonly mapping: string;
	readonly buttons: readonly { readonly pressed: boolean }[];
}

// Where each button sits in the standard mapping, which the browser applies to the gamepads it
// recognizes: https://w3c.github.io/gamepad/#remapping. A is the bottom button of the right
// cluster and B the right one, wherever a gamepad's maker prints those letters.
const STANDARD: Readonly<Record<PadButton, number>> = {
	a: 0,
	b: 1,
	up: 12,
	down: 13,
	left: 14,
	right: 15,
};

const BUTTONS = Object.keys(STANDARD) as PadButton[];

/**
 * The buttons held on any of the gamepads. One the browser doesn't recognize has no mapping, so its
 * buttons could be anything, and it's left out.
 */
export function heldButtons(pads: readonly PadState[]): Set<PadButton> {
	const held = new Set<PadButton>();
	for (const pad of pads) {
		if (pad.mapping !== 'standard') continue;
		for (const button of BUTTONS) {
			if (pad.buttons[STANDARD[button]]?.pressed) held.add(button);
		}
	}
	return held;
}
