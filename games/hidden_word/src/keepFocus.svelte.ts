// The focus as the controls of a part of the screen change, as the keys' foot does as the word is
// risked or the turn moves on: a control that had the focus and goes away gives it to the nearest
// control that's left there, rather than to the page, so that the keyboard and a gamepad carry on
// from about where they were.
import { nearestTo } from './nearest';

/**
 * Follows `shape`, what decides which controls `root` shows, for the component that calls it: where
 * the focus was in `root` before it changes, and on the nearest control left there after, where the
 * focus went nowhere.
 */
export function keepFocus(root: () => HTMLElement | undefined, shape: () => unknown): void {
	let lost: DOMRect | null = null;
	// Before the change takes its control away.
	$effect.pre(() => {
		shape();
		const at = root();
		const active = at?.ownerDocument.activeElement;
		lost =
			at && active instanceof HTMLElement && at.contains(active)
				? active.getBoundingClientRect()
				: null;
	});
	// Once it's drawn.
	$effect(() => {
		shape();
		const at = root();
		if (at === undefined || lost === null) return;
		const { activeElement, body } = at.ownerDocument;
		if (activeElement !== null && activeElement !== body) return;
		// Never one that only holds its place, out of reach.
		const controls = [...at.querySelectorAll<HTMLElement>('button')].filter(
			(control) =>
				!control.matches(':disabled') &&
				control.closest('[inert]') === null &&
				control.getClientRects().length > 0,
		);
		const nearest = nearestTo(
			lost,
			controls.map((control) => control.getBoundingClientRect()),
		);
		controls[nearest]?.focus();
	});
}
