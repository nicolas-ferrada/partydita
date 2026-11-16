// A drag on the plaza as a stick that floats where the press went down: the way from there to the
// finger on screen, still within a tap's stray, and all the way from the stick's reach out.
import { STILL, type ScreenDirection } from './screen';
import { pastDeadZone } from './stick';
import { TAP } from './tap';

/** How far from where it went down a drag steers all the way, in CSS pixels. */
export const DRAG_REACH = 50;

/**
 * Whether a drag by a pointer of `pointerType`, as its pointer event names it, steers as the stick:
 * a finger's and a pen's do, as does one the browser can't name; a mouse's doesn't, since a mouse
 * presses where to walk and is followed while held, and on a computer the keys and a controller
 * steer. It goes by the pointer, never by the platform or the layout, so a touch laptop's finger
 * keeps the stick, and its mouse clicks.
 */
export const dragSteers = (pointerType: string): boolean => pointerType !== 'mouse';

/** A point on the page in CSS pixels, as a pointer event gives it (clientX, clientY): y down. */
export interface PagePoint {
	readonly x: number;
	readonly y: number;
}

/** Whether a press that went down at `from` and is now at `to` has strayed past a tap: a drag. */
export const isDrag = (from: PagePoint, to: PagePoint): boolean =>
	Math.hypot(to.x - from.x, to.y - from.y) > TAP.slop;

/**
 * The way a drag from `from` to `to` steers on screen, up the page being up, as the keys and the
 * stick point: still within a tap's stray, and from nothing there to all the way at DRAG_REACH,
 * never further.
 */
export function dragDirection(from: PagePoint, to: PagePoint): ScreenDirection {
	if (!isDrag(from, to)) return STILL;
	return pastDeadZone(
		(to.x - from.x) / DRAG_REACH,
		-(to.y - from.y) / DRAG_REACH,
		TAP.slop / DRAG_REACH,
	);
}

/**
 * Where the stick's knob shows, from where the drag went down: under the finger, and on the
 * stick's rim while the finger is further.
 */
export function knobAt(from: PagePoint, to: PagePoint): PagePoint {
	const x = to.x - from.x;
	const y = to.y - from.y;
	const distance = Math.hypot(x, y);
	const scale = distance > DRAG_REACH ? DRAG_REACH / distance : 1;
	return { x: x * scale, y: y * scale };
}
