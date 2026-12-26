// Where the phone's keyboard covers the page: the visible part of it (the visual viewport, where the
// browser has one) can be shorter than the page's own, and a field near its foot would be typed in
// blind. A game's field follows the visible part instead, with whatever the game pins to it, as the
// button that sends it, so that they stay in sight. Where the visible part is too short for the
// screen as it stands, as on a phone turned sideways with its keyboard open, the screen is cramped
// while the player types: the game's frame and the app around it make room, each watching it here,
// and the app makes some while the player types at all.
// Its own module, with nothing else of game-kit, so that the app watches it without loading any of
// game-kit's components into the entry.
import { zoomOf } from '@partydita/ui/zoom';

/** The page's height and the visible part of it, in CSS pixels. */
export interface Viewports {
	/** The page's own viewport, which fixed elements are placed in. */
	readonly layoutHeight: number;
	/** How far down the page the visible part starts. */
	readonly visibleTop: number;
	readonly visibleHeight: number;
}

/** How much of the page's foot the keyboard covers, in whole CSS pixels: 0 with none. */
export function keyboardCover({ layoutHeight, visibleTop, visibleHeight }: Viewports): number {
	return Math.max(0, Math.round(layoutHeight - visibleTop - visibleHeight));
}

/**
 * The visible height under which a game's screen is cramped while the player types, in CSS pixels:
 * there, the strip's band, the header, a field with the line under it and the bar that sends it no
 * longer fit, about 340 px. A phone turned sideways leaves 150 to 250 over its keyboard, and one held
 * upright, from 380 on a 360×640 screen.
 */
export const CRAMPED_UNDER = 360;

/** Whether the screen is cramped: the player types where the visible part is under `CRAMPED_UNDER`. */
export function isCramped(typing: boolean, visibleHeight: number): boolean {
	return typing && visibleHeight < CRAMPED_UNDER;
}

/**
 * The visible height under which a game's screen is tight while the player types, in CSS pixels:
 * there, the header, a round's banner over it, a field and the bar that sends it, about 330 px, fit
 * only without the strip's band. A phone held upright leaves from 300 to 480 over its keyboard.
 */
export const TIGHT_UNDER = 480;

/** Whether the screen is tight: the player types where the visible part is under `TIGHT_UNDER`. */
export function isTight(typing: boolean, visibleHeight: number): boolean {
	return typing && visibleHeight < TIGHT_UNDER;
}

/** What has the focus, as much of it as says whether the device's keyboard types in it. */
export interface Focused {
	readonly tagName: string;
	readonly type?: string;
	readonly readOnly?: boolean;
	readonly isContentEditable?: boolean;
}

// The kinds of input the device's keyboard opens for.
const TYPED = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'number']);

/** Whether the focus in `element` has the player typing: a field the device's keyboard writes in. */
export function typesIn(element: Focused | null): boolean {
	if (element === null) return false;
	if (element.isContentEditable === true) return true;
	if (element.readOnly === true) return false;
	const tag = element.tagName.toUpperCase();
	return tag === 'TEXTAREA' || (tag === 'INPUT' && TYPED.has(element.type ?? 'text'));
}

/** What the visible part of the page says of a node. */
export interface Visible {
	/** The focus is in the node. */
	readonly focused: boolean;
	/** How much of the page's foot the keyboard covers while the focus is in the node: 0 otherwise. */
	readonly cover: number;
	/** The focus is in a field in the node that the device's keyboard writes in (`typesIn`). */
	readonly typing: boolean;
	/** The player types in a field in the node, and the screen is cramped (`isCramped`). */
	readonly cramped: boolean;
	/** The player types in a field in the node, and the screen is tight (`isTight`). */
	readonly tight: boolean;
	/** How far down the page the visible part starts, in CSS pixels. */
	readonly top: number;
}

/**
 * Tells `onSee` what the visible part of the page says of `node`, as it starts and again as that can
 * change: as the focus goes in or out of it, the keyboard opens or closes, or the browser moves the
 * visible part. Returns the function that stops it.
 */
export function watchVisible(node: HTMLElement, onSee: (visible: Visible) => void): () => void {
	const { ownerDocument: document } = node;
	const window = document.defaultView;
	const visible = window?.visualViewport ?? null;
	// Where the browser has no visual viewport, the page itself shrinks with the keyboard, if at all.
	const resizes: EventTarget | null = visible ?? window;
	let frame: number | undefined;

	const see = (): void => {
		frame = undefined;
		const active = document.activeElement;
		const focused = active !== null && node.contains(active);
		// The viewports are the screen's, which the page's zoom on a big screen makes more than the
		// node's own pixels, as a big tablet's.
		const zoom = zoomOf(node);
		const layoutHeight = document.documentElement.clientHeight / zoom;
		const visibleTop = (visible?.offsetTop ?? 0) / zoom;
		const visibleHeight = visible ? visible.height / zoom : layoutHeight;
		const typing = focused && typesIn(active);
		onSee({
			focused,
			cover: focused && visible ? keyboardCover({ layoutHeight, visibleTop, visibleHeight }) : 0,
			typing,
			cramped: isCramped(typing, visibleHeight),
			tight: isTight(typing, visibleHeight),
			top: visibleTop,
		});
	};
	// Once per frame at most: the visible part moves on every frame while the keyboard slides.
	const soon = (): void => {
		if (window && frame === undefined) frame = window.requestAnimationFrame(see);
	};

	node.addEventListener('focusin', soon);
	node.addEventListener('focusout', soon);
	resizes?.addEventListener('resize', soon);
	visible?.addEventListener('scroll', soon);
	soon();
	return () => {
		if (window && frame !== undefined) window.cancelAnimationFrame(frame);
		node.removeEventListener('focusin', soon);
		node.removeEventListener('focusout', soon);
		resizes?.removeEventListener('resize', soon);
		visible?.removeEventListener('scroll', soon);
	};
}

export interface FollowOptions {
	/**
	 * Scroll into view only the control that has the focus, rather than the whole node, as one field
	 * of many over a bar that the keyboard lifts.
	 */
	readonly focused?: boolean;
}

/**
 * Keeps `node` in sight while the focus is in it: as the keyboard opens, or the visible part moves,
 * it marks the node with `data-keyboard` and sets `--keyboard` to how much the keyboard covers, for
 * its style to sit above it, marks it with `data-cramped` while the screen is cramped, and scrolls it
 * into view, or only what has the focus. Returns the function that stops it.
 */
export function followKeyboard(
	node: HTMLElement,
	{ focused: only = false }: FollowOptions = {},
): () => void {
	const { ownerDocument: document } = node;
	const window = document.defaultView;
	let frame: number | undefined;
	// A frame after the marks are set, once whatever else watches the same change, as the game's frame
	// and the app around it, has laid the page out for it too, so that the scroll lays it out with all.
	const scroll = (): void => {
		frame = undefined;
		const active = document.activeElement;
		if (active === null || !node.contains(active)) return;
		(only ? active : node).scrollIntoView({ block: 'nearest' });
	};
	const stop = watchVisible(node, ({ focused, cover, cramped }) => {
		node.style.setProperty('--keyboard', `${cover}px`);
		node.toggleAttribute('data-keyboard', cover > 0);
		node.toggleAttribute('data-cramped', cramped);
		if (focused && window && frame === undefined) frame = window.requestAnimationFrame(scroll);
	});
	return () => {
		stop();
		if (window && frame !== undefined) window.cancelAnimationFrame(frame);
	};
}
