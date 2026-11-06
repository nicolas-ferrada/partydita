// Lets a gamepad drive the controls on screen: the d-pad moves the focus, A presses, B goes back.
import { focusedControl, moveFocus } from './focus';
import { heldButtons, type PadButton } from './mapping';
import { createPressTracker } from './presses';

// Browsers show the focus ring after the keyboard moves the focus, but they don't count a gamepad as
// an input that shows it. So the page's root carries this attribute while the gamepad is the input
// in use, and a focused control shows its ring under it. A pointer going down takes it off, since a
// click or a tap shows no ring. Components' styles name it as html[data-gamepad].
const GAMEPAD_MARK = 'data-gamepad';

export interface GamepadNavigationOptions {
	/** The page's window: its gamepads, its focus and its frames. */
	readonly window: Window;
	/** B: going back from the screen that shows. Without it, B does nothing. */
	readonly onBack?: () => void;
	/** A while no control has the focus: the screen's own action. Without it, A does nothing then. */
	readonly onAction?: () => void;
}

export interface GamepadNavigation {
	/** Stops reading the gamepads, and takes off the listeners and the page's mark. */
	dispose(): void;
}

/**
 * Reads the gamepads in the standard mapping on every frame while one is connected and the page
 * shows, and never otherwise.
 */
export function createGamepadNavigation({
	window,
	onBack,
	onAction,
}: GamepadNavigationOptions): GamepadNavigation {
	const { document } = window;
	const root = document.documentElement;
	let track = createPressTracker();
	let frame: number | undefined;
	let disposed = false;

	function connectedPads(): Gamepad[] {
		try {
			return Array.from(window.navigator.getGamepads()).filter(
				(pad): pad is Gamepad => pad !== null && pad.connected,
			);
		} catch {
			// A page outside a secure context has no getGamepads, and a permissions policy can forbid it.
			return [];
		}
	}

	function press(button: PadButton): void {
		root.setAttribute(GAMEPAD_MARK, '');
		if (button === 'b') onBack?.();
		else if (button === 'a') {
			const control = focusedControl(document);
			if (control === undefined) onAction?.();
			else control.click();
		} else moveFocus(window, button);
	}

	function poll(now: number): void {
		const pads = connectedPads();
		// The next frame is asked for before the presses run, so that one that throws doesn't stop
		// the polling for good.
		frame = pads.length > 0 ? window.requestAnimationFrame(poll) : undefined;
		for (const button of track(heldButtons(pads), now)) press(button);
	}

	/** Polls while a gamepad is connected and the page shows, and stops otherwise. */
	function update(): void {
		const run = !disposed && document.visibilityState === 'visible' && connectedPads().length > 0;
		if (run && frame === undefined) frame = window.requestAnimationFrame(poll);
		if (!run && frame !== undefined) {
			window.cancelAnimationFrame(frame);
			frame = undefined;
			// A button held when it stops may be let go and pressed again before it goes on, and that
			// press must count.
			track = createPressTracker();
		}
	}

	function unmark(): void {
		root.removeAttribute(GAMEPAD_MARK);
	}

	window.addEventListener('gamepadconnected', update);
	window.addEventListener('gamepaddisconnected', update);
	document.addEventListener('visibilitychange', update);
	window.addEventListener('pointerdown', unmark, true);
	// A gamepad may be connected already, if this starts after the page's first press on one.
	update();

	return {
		dispose() {
			disposed = true;
			update();
			window.removeEventListener('gamepadconnected', update);
			window.removeEventListener('gamepaddisconnected', update);
			document.removeEventListener('visibilitychange', update);
			window.removeEventListener('pointerdown', unmark, true);
			unmark();
		},
	};
}
