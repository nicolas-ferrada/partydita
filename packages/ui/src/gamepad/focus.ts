// Moves the focus among the page's controls the way a d-pad does.
import { zoomOf } from '../zoom';
import {
	firstInDirection,
	liesInDirection,
	nearestInDirection,
	type Direction,
	type Rect,
} from './spatial';

// The elements that can take the focus from the keyboard's Tab. Their tabIndex then rules out the
// ones taken out of the Tab order, such as a canvas focused only by a click.
export const CONTROLS =
	'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]';

/**
 * The controls a d-pad can reach: those the keyboard's Tab reaches that take up some of the page,
 * or of the part of it given.
 */
export function reachableControls(root: Pick<ParentNode, 'querySelectorAll'>): HTMLElement[] {
	return Array.from(root.querySelectorAll<HTMLElement>(CONTROLS)).filter(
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
 *
 * A part of the page that scrolls, as a dialog's card under fixed choices, keeps what it scrolled
 * out of sight on the screen's coordinates, behind and under what's around it. So:
 * - a control out of sight in a part that scrolls counts only from within that part;
 * - from within such a part, a control in it that way comes first, in sight or out of it, so that
 *   the d-pad goes through the whole part before it leaves it;
 * - where nothing else lies that way, a control out of sight counts as if at the edge of the part
 *   that hides it, so that what a part hides can always be reached.
 *
 * From a control in what sticks to the edge of a part that scrolls, as a lobby's Start bar to its
 * foot, the rest of that part passes under it as it scrolls: where it shows says nothing of where
 * it stands among them, which is its place in the document. So one of those lies down or right of
 * it only if it comes after it there, and up or left only if it comes before. The other way, from
 * the rest of that part, a control in what sticks lies that way only once none between the two in
 * the document does: what the bar hides, under it or past it, comes before it there, so the d-pad
 * goes through that first, each control scrolled into sight as it takes the focus. Where none of
 * that can be reached that way, the bar still can.
 */
export function moveFocus(window: Window, direction: Direction): void {
	const controls = reachableControls(window.document);
	const current = controls.find((control) => control === window.document.activeElement);
	const parts = scrollingParts(window);
	const byOrder = orderAllows(window, controls, current, direction);
	const afterWhatItHides = hidesNothingThatWay(window, controls, current, direction);
	const next =
		nextAmong(
			window,
			controls,
			current,
			parts,
			direction,
			(control, index) => byOrder(control, index) && afterWhatItHides(control, index),
		) ?? nextAmong(window, controls, current, parts, direction, byOrder);
	// Asks for the ring that the keyboard's focus shows. Browsers without the option skip it, and
	// the page's gamepad mark shows the ring there.
	next?.focus({ focusVisible: true });
}

/** Whether the control at `index` of the page's controls, in their order, may take the focus. */
type Allowed = (control: HTMLElement, index: number) => boolean;

/** The control a press in `direction` moves the focus to, among those `allowed`, if any. */
function nextAmong(
	window: Window,
	controls: readonly HTMLElement[],
	current: HTMLElement | undefined,
	parts: ScrollingParts,
	direction: Direction,
	allowed: Allowed,
): HTMLElement | undefined {
	const others = controls
		.filter((control, index) => control !== current && allowed(control, index))
		.map((control) => placed(control, parts));
	const counts = (other: Placed) =>
		other.hiddenIn.every((part) => current !== undefined && part.contains(current));
	const inSight = others.filter(counts);
	const pick = (
		pool: readonly Placed[],
		rect: (other: Placed) => Rect,
	): HTMLElement | undefined => {
		const rects = pool.map(rect);
		const index =
			current === undefined
				? firstInDirection(viewport(window), rects, direction)
				: nearestInDirection(current.getBoundingClientRect(), rects, direction);
		return index === undefined ? undefined : pool[index]?.control;
	};
	// Within each part that scrolls around the focus first, the innermost first, then anywhere in
	// sight, and last what's out of sight.
	const pools = [
		...(current === undefined ? [] : parts.around(current)).map((part) =>
			inSight.filter((other) => part.contains(other.control)),
		),
		inSight,
	];
	let next: HTMLElement | undefined;
	for (const pool of pools) {
		next = pick(pool, (other) => other.rect);
		if (next !== undefined) break;
	}
	return (
		next ??
		pick(
			others.filter((other) => !counts(other)),
			(other) => other.hiddenIn.reduce(clampInto, other.rect),
		)
	);
}

/**
 * Whether the control at `index` of `controls`, in the document's order, may lie in `direction` from
 * `current` by its place there: always, unless `current` sticks to the edge of a part that scrolls
 * and the control passes under it as that part scrolls.
 */
function orderAllows(
	window: Window,
	controls: readonly HTMLElement[],
	current: HTMLElement | undefined,
	direction: Direction,
): Allowed {
	if (current === undefined) return () => true;
	const stuck = stuckOf(window, current);
	if (stuck === undefined) return () => true;
	const at = controls.indexOf(current);
	const forward = direction === 'down' || direction === 'right';
	return (control, index) =>
		stuck.sticks.contains(control) ||
		!(stuck.under?.contains(control) ?? true) ||
		index > at === forward;
}

/**
 * Whether the control at `index` of `controls` may lie in `direction` from `current` once what it
 * sticks in hides nothing that way: always, unless it sticks to the edge of the part that scrolls
 * `current` under it, and a control between the two in the document, which passes under it, lies
 * that way from `current`.
 */
function hidesNothingThatWay(
	window: Window,
	controls: readonly HTMLElement[],
	current: HTMLElement | undefined,
	direction: Direction,
): Allowed {
	if (current === undefined) return () => true;
	const at = controls.indexOf(current);
	const from = current.getBoundingClientRect();
	return (control, index) => {
		const stuck = stuckOf(window, control);
		if (stuck === undefined || stuck.sticks.contains(current)) return true;
		if (!(stuck.under?.contains(current) ?? true)) return true;
		return !controls
			.slice(Math.min(at, index) + 1, Math.max(at, index))
			.some(
				(between) =>
					!stuck.sticks.contains(between) &&
					liesInDirection(from, between.getBoundingClientRect(), direction),
			);
	};
}

/** What sticks around a control, and the part that scrolls the rest under it. */
interface Stuck {
	/** The control, or the nearest element around it, that sticks (`position: sticky`). */
	readonly sticks: Element;
	/** The part it sticks to the edge of, or undefined where that's the page itself. */
	readonly under: Element | undefined;
}

// The overflows that make a part the one that what sticks in it sticks to the edges of, whether it
// scrolls or only clips what overflows it.
const HOLDS_STICKY = /^(auto|scroll|overlay|hidden)$/;

/** What sticks around `control`, if anything does. */
function stuckOf(window: Window, control: Element): Stuck | undefined {
	let sticks: Element | undefined;
	for (let at: Element | null = control; at; at = at.parentElement) {
		const style = window.getComputedStyle(at);
		if (sticks === undefined) {
			if (style.position === 'sticky') sticks = at;
		} else if (HOLDS_STICKY.test(style.overflowX) || HOLDS_STICKY.test(style.overflowY)) {
			return { sticks, under: at };
		}
	}
	return sticks && { sticks, under: undefined };
}

/** A control where it is, and the parts that scroll it out of sight, innermost first. */
interface Placed {
	readonly control: HTMLElement;
	readonly rect: Rect;
	readonly hiddenIn: readonly ScrollingPart[];
}

/** A part of the page that scrolls what overflows it, and what of it shows. */
interface ScrollingPart {
	contains(other: Node): boolean;
	readonly shown: Rect;
}

// A part that a control peeks into by less than this shows nothing of it.
const PEEK_PX = 1;

function placed(control: HTMLElement, parts: ScrollingParts): Placed {
	const rect = control.getBoundingClientRect();
	return {
		control,
		rect,
		hiddenIn: parts.around(control).filter(({ shown }) => !overlaps(rect, shown)),
	};
}

function overlaps(a: Rect, b: Rect): boolean {
	return (
		a.left < b.right - PEEK_PX &&
		b.left < a.right - PEEK_PX &&
		a.top < b.bottom - PEEK_PX &&
		b.top < a.bottom - PEEK_PX
	);
}

/** `rect` moved into what `part` shows, flat against its edge where it lies past it. */
function clampInto(rect: Rect, part: ScrollingPart): Rect {
	const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);
	const { shown } = part;
	return {
		left: clamp(rect.left, shown.left, shown.right),
		top: clamp(rect.top, shown.top, shown.bottom),
		right: clamp(rect.right, shown.left, shown.right),
		bottom: clamp(rect.bottom, shown.top, shown.bottom),
	};
}

interface ScrollingParts {
	/** The parts that scroll around `element`, innermost first. */
	around(element: Element): readonly ScrollingPart[];
}

// The overflows that make a part scroll what overflows it, rather than show it or cut it.
const SCROLLS = /^(auto|scroll|overlay)$/;

/** The page's parts that scroll, each read once for a press. */
function scrollingParts(window: Window): ScrollingParts {
	const known = new Map<Element, ScrollingPart | null>();
	const partOf = (element: Element): ScrollingPart | null => {
		let part = known.get(element);
		if (part === undefined) {
			const style = window.getComputedStyle(element);
			part =
				SCROLLS.test(style.overflowX) || SCROLLS.test(style.overflowY)
					? { contains: (other) => element.contains(other), shown: shownOf(element) }
					: null;
			known.set(element, part);
		}
		return part;
	};
	return {
		around(element) {
			const parts: ScrollingPart[] = [];
			for (let at = element.parentElement; at; at = at.parentElement) {
				const part = partOf(at);
				if (part) parts.push(part);
			}
			return parts;
		},
	};
}

/**
 * What a part shows: inside its borders, and short of its scrollbars, on the screen, as its box is:
 * its borders and its inner size are in its own pixels, which its zoom grows.
 */
function shownOf(element: Element): Rect {
	const box = element.getBoundingClientRect();
	const zoom = zoomOf(element);
	const left = box.left + element.clientLeft * zoom;
	const top = box.top + element.clientTop * zoom;
	return {
		left,
		top,
		right: left + element.clientWidth * zoom,
		bottom: top + element.clientHeight * zoom,
	};
}

function viewport(window: Window): Rect {
	return { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
}
