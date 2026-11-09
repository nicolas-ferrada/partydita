// Moves the focus among the page's controls the way a d-pad does.
import { firstInDirection, nearestInDirection, type Direction, type Rect } from './spatial';

// The elements that can take the focus from the keyboard's Tab. Their tabIndex then rules out the
// ones taken out of the Tab order, such as a canvas focused only by a click.
export const CONTROLS =
	'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]';

/**
 * The controls a d-pad can reach: those the keyboard's Tab reaches that take up some of the page.
 */
export function reachableControls(document: Document): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>(CONTROLS)).filter(
		(element) =>
			element.tabIndex >= 0 &&
			!element.matches(':disabled') &&
			element.closest('[inert]') === null &&
			hasArea(element.getBoundingClientRect()),
	);
}

// One that isn't displayed, as in a screen kept on the page but hidden, has an empty box at the
// page's top left corner, which a press from the screen's edge would reach first. One laid out with
// an empty box shows nothing to press either.
function hasArea(box: Rect): boolean {
	return box.right > box.left && box.bottom > box.top;
}

/**
 * The control that has the focus, or undefined when none has it: the focus is on the page itself,
 * or on something a d-pad can't reach.
 */
export function focusedControl(document: Document): HTMLElement | undefined {
	const active = document.activeElement;
	if (active === null || active === document.body) return undefined;
	return reachableControls(document).find((control) => control === active);
}

/**
 * Moves the focus to the nearest control in the direction, or, when no control has it, to the
 * first one coming in from the screen's edge. With none that way, the focus stays.
 */
export function moveFocus(window: Window, direction: Direction): void {
	const controls = reachableControls(window.document);
	const current = controls.find((control) => control === window.document.activeElement);
	const others = controls.filter((control) => control !== current);
	const rects = others.map((control) => control.getBoundingClientRect());
	const next =
		current === undefined
			? firstInDirection(viewport(window), rects, direction)
			: nearestInDirection(current.getBoundingClientRect(), rects, direction);
	// Asks for the ring that the keyboard's focus shows. Browsers without the option skip it, and
	// the page's gamepad mark shows the ring there.
	if (next !== undefined) others[next]?.focus({ focusVisible: true });
}

function viewport(window: Window): Rect {
	return { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
}
