// Reads which of the buttons the app uses are held, from gamepads in the standard mapping.

/**
 * The gamepad buttons the app uses: the d-pad, A to press, B to go back, and the shoulder buttons,
 * the left and the right, which a screen with tabs goes through its tabs with.
 */
export type PadButton = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'lb' | 'rb';

/** What this reads of a gamepad. A Gamepad is one. */
export interface PadState {
	readonly mapping: string;
	readonly buttons: readonly { readonly pressed: boolean }[];
}

// Where each button sits in the standard mapping, which the browser applies to the gamepads it
// recognizes: https://w3c.github.io/gamepad/#remapping. A is the bottom button of the right
// cluster and B the right one, wherever a gamepad's maker prints those letters, and the shoulder
// buttons the front ones over the triggers, LB and RB on an Xbox pad, L1 and R1 on a PlayStation's.
const STANDARD: Readonly<Record<PadButton, number>> = {
	a: 0,
	b: 1,
	lb: 4,
	rb: 5,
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
