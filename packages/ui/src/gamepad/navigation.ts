// Lets a gamepad drive the controls on screen: the d-pad moves the focus, A presses, B goes back,
// and the shoulder buttons are a screen's own, as one with tabs goes through them.
// The control with the focus may take a press as its own first, as a key goes to it before the
// page, so that one that moves something with the arrows, as the secret card while it moves, moves
// it with the d-pad too. A control that takes A is told when A comes up, so that it can hold for
// as long as A is down, as a key held on it does. A on a link to a new tab that the browser wouldn't open from the press goes
// to the screen instead. On a part of the screen that scrolls and takes the focus itself, the d-pad
// scrolls it before it moves the focus on (scrollReach.ts).
import { focusedControl, moveFocus } from './focus';
import { heldButtons, type PadButton } from './mapping';
import { mayOpenTab, opensTab, pressBlockedLink } from './newTab';
import { scrollFocused } from '../scrollReach';
import { createPressTracker } from './presses';

export type { PadButton } from './mapping';

/**
 * The event the control with the focus gets for each press of a gamepad's, held directions'
 * repeats included, before the page acts on it, with the button in its `detail`. A control that
 * takes the press cancels it (`preventDefault`), and the page does nothing more with it: the d-pad
 * moves no focus, A presses nothing and B goes nowhere. It doesn't bubble.
 */
export const PAD_PRESS = 'padpress';

/**
 * The event the control that took A's press (`PAD_PRESS`) gets once A comes up, with the button in
 * its `detail`, or once the gamepads stop being read while A is down, since its release would never
 * come then. Only A's, and only for a press the control took. It doesn't bubble.
 */
export const PAD_RELEASE = 'padrelease';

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
	/**
	 * A on a link that opens a new tab, where the browser doesn't count the press as the player's
	 * own and so wouldn't open it: the link's address, for the screen to offer another way. A handler
	 * of the link's own that takes the click, as one opening it through the platform, keeps it.
	 * Without it, A clicks the link as any control.
	 */
	readonly onBlockedLink?: (address: string) => void;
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
	onBlockedLink,
}: GamepadNavigationOptions): GamepadNavigation {
	const { document } = window;
	const root = document.documentElement;
	let track = createPressTracker();
	// The control that took A's press, while A is down.
	let holding: HTMLElement | undefined;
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
		const control = focusedControl(document);
		const offered = new CustomEvent<PadButton>(PAD_PRESS, { detail: button, cancelable: true });
		if (control !== undefined && !control.dispatchEvent(offered)) {
			if (button === 'a') holding = control;
			return;
		}
		if (button === 'b') onBack?.();
		else if (button === 'a') {
			if (control === undefined) onAction?.();
			else if (onBlockedLink && opensTab(control) && !mayOpenTab(window)) {
				pressBlockedLink(window, control, onBlockedLink);
			} else control.click();
		} else if (button === 'lb' || button === 'rb') {
			// Nothing of their own: a screen with tabs takes them, as its focused control's.
		} else if (!scrollFocused(window, button)) moveFocus(window, button);
	}

	/** Tells the control that took A's press that A is up. */
	function releaseA(): void {
		const control = holding;
		holding = undefined;
		control?.dispatchEvent(new CustomEvent<PadButton>(PAD_RELEASE, { detail: 'a' }));
	}

	function poll(now: number): void {
		const pads = connectedPads();
		// The next frame is asked for before the presses run, so that one that throws doesn't stop
		// the polling for good.
		frame = pads.length > 0 ? window.requestAnimationFrame(poll) : undefined;
		const held = heldButtons(pads);
		if (!held.has('a')) releaseA();
		for (const button of track(held, now)) press(button);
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
			releaseA();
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
