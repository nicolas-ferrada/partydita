// The stick a drag on the plaza floats, drawn while the drag steers: a ring where the press went
// down, as wide as the drag's reach, and a knob under the finger, held within it. Page elements
// over the canvas, in the theme's colors, which let every press through and screen readers skip,
// moved by their transform alone. It fades in and out, and with less motion it shows and hides at
// once: it answers the player's own finger, so it shows either way.
import { DRAG_REACH, knobAt, type PagePoint } from './input/drag';

/** How wide the knob is, in CSS pixels. */
const KNOB = 40;

/** How long it fades in or out, in milliseconds. */
const FADE = 120;

export interface DragRing {
	/** Shows it for a drag from `from` to `to`, on the page, as a pointer event gives them. */
	show(from: PagePoint, to: PagePoint): void;
	/** Hides it, if it shows. */
	hide(): void;
	/** Takes it off the page. */
	dispose(): void;
}

/** The ring, in `host`, which is positioned, over what it holds. */
export function createDragRing(host: HTMLElement, reducedMotion: boolean): DragRing {
	const page = host.ownerDocument;
	const ring = page.createElement('div');
	ring.setAttribute('aria-hidden', 'true');
	Object.assign(ring.style, {
		position: 'absolute',
		left: '0',
		top: '0',
		width: `${2 * DRAG_REACH}px`,
		height: `${2 * DRAG_REACH}px`,
		boxSizing: 'border-box',
		borderRadius: '50%',
		border: '2px solid rgb(var(--ui-text-rgb) / 80%)',
		background: 'rgb(var(--ui-prop-ink-rgb) / 20%)',
		boxShadow: '0 0 0 1px rgb(var(--ui-prop-ink-rgb) / 30%)',
		pointerEvents: 'none',
		visibility: 'hidden',
		opacity: '0',
	});
	const knob = page.createElement('div');
	Object.assign(knob.style, {
		position: 'absolute',
		left: '50%',
		top: '50%',
		width: `${KNOB}px`,
		height: `${KNOB}px`,
		margin: `${-KNOB / 2}px 0 0 ${-KNOB / 2}px`,
		borderRadius: '50%',
		background: 'rgb(var(--ui-text-rgb) / 85%)',
		boxShadow: '0 0 0 1px rgb(var(--ui-prop-ink-rgb) / 30%)',
	});
	ring.append(knob);
	host.append(ring);

	let shown = false;
	// Where the host is on the page, as the drag began.
	let left = 0;
	let top = 0;
	return {
		show(from, to) {
			if (!shown) {
				shown = true;
				const box = host.getBoundingClientRect();
				left = box.left;
				top = box.top;
				ring.style.transition = reducedMotion ? 'none' : `opacity ${FADE}ms`;
				ring.style.visibility = 'visible';
				ring.style.opacity = '1';
			}
			ring.style.transform = `translate(${from.x - left - DRAG_REACH}px, ${from.y - top - DRAG_REACH}px)`;
			const at = knobAt(from, to);
			knob.style.transform = `translate(${at.x}px, ${at.y}px)`;
		},
		hide() {
			if (!shown) return;
			shown = false;
			ring.style.transition = reducedMotion ? 'none' : `opacity ${FADE}ms, visibility 0s ${FADE}ms`;
			ring.style.visibility = 'hidden';
			ring.style.opacity = '0';
		},
		dispose() {
			ring.remove();
		},
	};
}
