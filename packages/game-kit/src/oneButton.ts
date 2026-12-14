// The one button an action game is played with, over its whole stage (`ActionStage`): a finger or
// the mouse going down and up anywhere on it, or the space bar or Enter while it has the focus, is
// a press and then its release, which says whether it was a tap or a hold; a quick sideways stroke
// of a finger, or an arrow key, is a swipe; and a controller's A is a press and then its release
// too, and its d-pad's left and right swipes. Each input carries the time of the event itself, on the page's clock and on the
// server's by the room's estimate, never the time of the frame that draws it. One press at a time:
// another finger or key meanwhile is nothing. A press that loses its pointer, the focus, the window or the page is released there and
// then, since its own release would never come. Beyond the stage, it listens only for the page
// hiding and the window losing the focus, and to no key.
import type { ServerClock } from '@partydita/core';
import { PAD_PRESS, PAD_RELEASE, type PadButton } from '@partydita/ui';

/** A press this long or longer, in milliseconds, is a hold; a shorter one, a tap. */
export const HOLD_MS = 300;

/** How far sideways a finger or the mouse travels, at least, in CSS pixels, for a swipe. */
export const SWIPE_PX = 40;

/** The longest a swipe takes, in milliseconds, from going down to coming up: slower is a drag. */
export const SWIPE_MS = 500;

export type SwipeDirection = 'left' | 'right';

/** What a press was, as it's released. */
export type Gesture = 'tap' | 'hold' | 'swipe';

/** When an input happened. */
interface Timed {
	/**
	 * On the page's clock, in milliseconds: `performance.now()`'s, which the events' own times and
	 * the frames' share.
	 */
	readonly time: number;
	/** On the server's clock, by the room's estimate, or null before the clock is known. */
	readonly serverTime: number | null;
}

/** An input of the one button. */
export type ButtonInput =
	| (Timed & { readonly kind: 'press' })
	| (Timed & {
			readonly kind: 'release';
			/** How long it was held, in milliseconds. */
			readonly held: number;
			readonly gesture: Gesture;
	  })
	/** A swipe, which a finger's comes right before its release, and an arrow key's alone. */
	| (Timed & { readonly kind: 'swipe'; readonly direction: SwipeDirection });

/**
 * The direction of a stroke that moved `dx` and `dy` CSS pixels in `held` milliseconds, if it's a
 * swipe: quick, far enough, and more sideways than up or down. Null otherwise.
 */
export function swipeOf(held: number, dx: number, dy: number): SwipeDirection | null {
	if (held > SWIPE_MS || Math.abs(dx) < SWIPE_PX || Math.abs(dx) <= Math.abs(dy)) return null;
	return dx < 0 ? 'left' : 'right';
}

/** What a press held `held` milliseconds was, with the swipe it made, if it made one. */
export function gestureOf(held: number, swipe: SwipeDirection | null): Gesture {
	if (swipe !== null) return 'swipe';
	return held < HOLD_MS ? 'tap' : 'hold';
}

/**
 * An event's own time on the page's clock, from its `timeStamp`, with the page's clock at `now`:
 * now itself where it gives none that can be, as an old browser's time since the epoch.
 */
export function eventTime(timeStamp: number, now: number): number {
	return timeStamp > 0 && timeStamp <= now ? timeStamp : now;
}

/**
 * The server's time at `time` on the page's clock, with the page's clock at `now`, by `clock`'s
 * estimate: how long ago it was, before the server's time now. Null before the clock is known.
 */
export function serverTimeOf(time: number, now: number, clock: ServerClock): number | null {
	const server = clock.now();
	return server === null ? null : server - (now - time);
}

export interface OneButtonOptions {
	/** The server's clock, which each input's `serverTime` is read on. */
	readonly clock: ServerClock;
	/** Takes each input, in order. */
	readonly onInput: (input: ButtonInput) => void;
	/** The page's clock, which the events' own times are on. `performance.now()` when left out. */
	readonly now?: () => number;
}

/**
 * The events a controller's buttons come to the stage as, the button's name their detail (`'a'`),
 * which a game's tests send to play it as a controller does: a game can't import them from `ui`.
 */
export { PAD_PRESS, PAD_RELEASE };

// The keys that are the button while the stage has the focus, as a button's are.
const BUTTON_KEYS = new Set([' ', 'Enter']);

const SWIPE_KEYS: Readonly<Record<string, SwipeDirection>> = {
	ArrowLeft: 'left',
	ArrowRight: 'right',
};

// A controller's d-pad, as the arrow keys. Up and down are the app's, to move the focus on.
const SWIPE_PADS: Readonly<Partial<Record<PadButton, SwipeDirection>>> = {
	left: 'left',
	right: 'right',
};

/** What holds the button down: a pointer by its id, a key by its name, or a controller. */
type Holder = number | string;

/** A controller's A, as what holds the button down. */
const PAD = 'pad';

interface Held {
	readonly by: Holder;
	readonly time: number;
	readonly x: number;
	readonly y: number;
}

/**
 * Makes `stage` the one button, reporting each input to `onInput`. Returns the function that stops
 * it, which releases nothing: whoever stops it is done with the button.
 */
export function listenOneButton(
	stage: HTMLElement,
	{ clock, onInput, now = () => performance.now() }: OneButtonOptions,
): () => void {
	const page = stage.ownerDocument;
	const window = page.defaultView;
	let held: Held | null = null;

	const timed = (timeStamp?: number): Timed => {
		const at = now();
		const time = timeStamp === undefined ? at : eventTime(timeStamp, at);
		return { time, serverTime: serverTimeOf(time, at, clock) };
	};

	const press = (by: Holder, when: Timed, x = 0, y = 0): void => {
		held = { by, time: when.time, x, y };
		onInput({ kind: 'press', ...when });
	};

	/** Releases the press, where it moved to `to` if a pointer's came up there. */
	const release = (when: Timed, to?: { readonly x: number; readonly y: number }): void => {
		if (held === null) return;
		const from = held;
		held = null;
		const duration = Math.max(0, when.time - from.time);
		const swipe = to ? swipeOf(duration, to.x - from.x, to.y - from.y) : null;
		if (swipe !== null) onInput({ kind: 'swipe', direction: swipe, ...when });
		onInput({ kind: 'release', held: duration, gesture: gestureOf(duration, swipe), ...when });
	};

	const releaseNow = (): void => release(timed());

	const pointerDown = (event: PointerEvent): void => {
		if (held !== null || event.button !== 0) return;
		press(event.pointerId, timed(event.timeStamp), event.clientX, event.clientY);
		// Its release comes here wherever the pointer goes, off the stage too.
		try {
			stage.setPointerCapture(event.pointerId);
		} catch {
			// A pointer already gone: its cancel comes.
		}
	};

	const pointerUp = (event: PointerEvent): void => {
		if (held?.by !== event.pointerId) return;
		release(timed(event.timeStamp), { x: event.clientX, y: event.clientY });
	};

	// A pointer the browser takes for itself, or that the stage loses, is let go.
	const pointerLost = (event: PointerEvent): void => {
		if (held?.by === event.pointerId) release(timed(event.timeStamp));
	};

	const keyDown = (event: KeyboardEvent): void => {
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		const swipe = SWIPE_KEYS[event.key];
		if (BUTTON_KEYS.has(event.key)) {
			// Neither scrolls the page nor presses anything else.
			event.preventDefault();
			if (!event.repeat && held === null) press(event.key, timed(event.timeStamp));
		} else if (swipe !== undefined) {
			event.preventDefault();
			if (!event.repeat) onInput({ kind: 'swipe', direction: swipe, ...timed(event.timeStamp) });
		}
	};

	const keyUp = (event: KeyboardEvent): void => {
		if (held?.by !== event.key) return;
		event.preventDefault();
		release(timed(event.timeStamp));
	};

	// A key held as the focus leaves the stage never comes up here.
	const blur = (): void => {
		if (typeof held?.by === 'string') releaseNow();
	};

	// A controller's presses, which the app offers the control with the focus: A is a press, held
	// until the app tells its release, and the d-pad's left and right swipes, which it takes for its
	// own, so that the app neither presses nor moves the focus with them. A direction held down swipes
	// again as the app repeats it.
	const padPress = (event: Event): void => {
		const button = (event as CustomEvent<PadButton>).detail;
		const swipe = SWIPE_PADS[button];
		if (button === 'a') {
			event.preventDefault();
			if (held === null) press(PAD, timed());
		} else if (swipe !== undefined) {
			event.preventDefault();
			onInput({ kind: 'swipe', direction: swipe, ...timed() });
		}
	};

	const padRelease = (): void => {
		if (held?.by === PAD) releaseNow();
	};

	// A long press opens no menu over the stage, nor does the mouse's other button.
	const menu = (event: Event): void => event.preventDefault();

	const hidden = (): void => {
		if (page.visibilityState !== 'visible') releaseNow();
	};

	stage.addEventListener('pointerdown', pointerDown);
	stage.addEventListener('pointerup', pointerUp);
	stage.addEventListener('pointercancel', pointerLost);
	stage.addEventListener('lostpointercapture', pointerLost);
	stage.addEventListener('keydown', keyDown);
	stage.addEventListener('keyup', keyUp);
	stage.addEventListener('blur', blur);
	stage.addEventListener(PAD_PRESS, padPress);
	stage.addEventListener(PAD_RELEASE, padRelease);
	stage.addEventListener('contextmenu', menu);
	page.addEventListener('visibilitychange', hidden);
	window?.addEventListener('blur', releaseNow);

	return () => {
		stage.removeEventListener('pointerdown', pointerDown);
		stage.removeEventListener('pointerup', pointerUp);
		stage.removeEventListener('pointercancel', pointerLost);
		stage.removeEventListener('lostpointercapture', pointerLost);
		stage.removeEventListener('keydown', keyDown);
		stage.removeEventListener('keyup', keyUp);
		stage.removeEventListener('blur', blur);
		stage.removeEventListener(PAD_PRESS, padPress);
		stage.removeEventListener(PAD_RELEASE, padRelease);
		stage.removeEventListener('contextmenu', menu);
		page.removeEventListener('visibilitychange', hidden);
		window?.removeEventListener('blur', releaseNow);
	};
}
