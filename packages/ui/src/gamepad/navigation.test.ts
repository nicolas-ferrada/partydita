import { describe, expect, it, vi } from 'vitest';
import {
	createGamepadNavigation,
	PAD_PRESS,
	PAD_RELEASE,
	type GamepadNavigationOptions,
} from './navigation';
import type { Rect } from './spatial';

// Where the links the tests press lead.
const ADDRESS = 'https://example.com/terms?lang=en';

// The buttons in the standard mapping that the tests press.
const A = 0;
const B = 1;
const LB = 4;
const RB = 5;
const UP = 12;
const RIGHT = 15;

interface FakePad {
	readonly mapping: string;
	readonly connected: boolean;
	readonly buttons: { pressed: boolean }[];
}

function fakePad(): FakePad {
	return {
		mapping: 'standard',
		connected: true,
		buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
	};
}

/** A page with no DOM: what the navigation reads of a window, with handles to drive it. */
function fakePage() {
	const listeners = new Map<string, Set<(event?: Event) => void>>();
	const on = (type: string, listener: (event?: Event) => void) => {
		const set = listeners.get(type) ?? new Set();
		set.add(listener);
		listeners.set(type, set);
	};
	const off = (type: string, listener: (event?: Event) => void) =>
		void listeners.get(type)?.delete(listener);
	const frames = new Map<number, (now: number) => void>();
	let lastFrame = 0;
	const marks = new Set<string>();
	const body = {};
	const controls: ReturnType<typeof fakeButton>[] = [];

	const document = {
		visibilityState: 'visible',
		body,
		activeElement: body as unknown,
		documentElement: {
			setAttribute: (name: string) => void marks.add(name),
			removeAttribute: (name: string) => void marks.delete(name),
		},
		querySelectorAll: () => controls,
		addEventListener: on,
		removeEventListener: off,
	};
	const pads: (FakePad | null)[] = [null, null, null, null];
	// Whether the browser counts what happens now as the player's own press, as it says.
	const userActivation = { isActive: false };
	const window = {
		document,
		innerWidth: 800,
		innerHeight: 600,
		navigator: { getGamepads: () => pads, userActivation },
		requestAnimationFrame: (callback: (now: number) => void) => {
			frames.set(++lastFrame, callback);
			return lastFrame;
		},
		cancelAnimationFrame: (id: number) => void frames.delete(id),
		addEventListener: on,
		removeEventListener: off,
		// Its controls are laid out in place, in nothing that scrolls.
		getComputedStyle: () => ({ overflowX: 'visible', overflowY: 'visible', position: 'static' }),
	};

	function fakeButton(rect: Rect) {
		const button = {
			tabIndex: 0,
			matches: () => false,
			closest: () => null,
			getClientRects: () => [rect],
			getBoundingClientRect: () => rect,
			focus: () => void (document.activeElement = button),
			click: vi.fn(),
			/** The presses offered to it, and which it takes, as a control listening for them. */
			offered: [] as string[],
			takes: ((): boolean => false) as (button: string) => boolean,
			/** The releases it was told of, of presses it took. */
			released: [] as string[],
			dispatchEvent(event: Event): boolean {
				if (event.type === PAD_RELEASE) {
					button.released.push((event as CustomEvent<string>).detail);
					return true;
				}
				if (event.type !== PAD_PRESS) return true;
				const { detail } = event as CustomEvent<string>;
				button.offered.push(detail);
				if (event.cancelable && button.takes(detail)) event.preventDefault();
				return !event.defaultPrevented;
			},
		};
		return button;
	}

	/**
	 * A link to `ADDRESS` that opens in a new tab: its click goes to its own handler, which takes it
	 * where `ownHandlerTakes`, then to the window's listeners, and opens it unless one cancelled it.
	 */
	function fakeLink(rect: Rect, { ownHandlerTakes = false } = {}) {
		const link = Object.assign(fakeButton(rect), {
			localName: 'a',
			href: ADDRESS,
			hasAttribute: (name: string) => name === 'href' || name === 'target',
			getAttribute: (name: string) => (name === 'target' ? '_blank' : null),
			opened: [] as string[],
		});
		link.click = vi.fn(() => {
			let prevented = ownHandlerTakes;
			const event = {
				type: 'click',
				target: link,
				get defaultPrevented() {
					return prevented;
				},
				preventDefault: () => void (prevented = true),
			} as unknown as Event;
			listeners.get('click')?.forEach((listener) => listener(event));
			if (!prevented) link.opened.push(link.href);
		});
		controls.push(link);
		return link;
	}

	return {
		window: window as unknown as Window,
		document,
		pads,
		userActivation,
		frames,
		marks,
		listenerCount: () => [...listeners.values()].reduce((sum, set) => sum + set.size, 0),
		dispatch: (type: string) => listeners.get(type)?.forEach((listener) => listener()),
		/** Runs the frames asked for so far, as the browser does on its next one. */
		runFrame(now: number) {
			const due = [...frames.values()];
			frames.clear();
			for (const callback of due) callback(now);
		},
		addButton(rect: Rect) {
			const button = fakeButton(rect);
			controls.push(button);
			return button;
		},
		addLink: fakeLink,
	};
}

type FakePage = ReturnType<typeof fakePage>;

function start(page: FakePage, options: Omit<GamepadNavigationOptions, 'window'> = {}) {
	return createGamepadNavigation({ window: page.window, ...options });
}

function connect(page: FakePage): FakePad {
	const pad = fakePad();
	page.pads[0] = pad;
	page.dispatch('gamepadconnected');
	return pad;
}

/** Holds a button for a frame, then lets it go for the next one. */
function tap(page: FakePage, pad: FakePad, button: number, now: number) {
	pad.buttons[button]!.pressed = true;
	page.runFrame(now);
	pad.buttons[button]!.pressed = false;
	page.runFrame(now + 16);
}

describe('createGamepadNavigation', () => {
	it('asks for no frame while no gamepad is connected', () => {
		const page = fakePage();
		start(page);
		page.dispatch('visibilitychange');
		expect(page.frames.size).toBe(0);
	});

	it('polls on every frame once a gamepad connects, until the last one goes', () => {
		const page = fakePage();
		start(page);
		connect(page);
		expect(page.frames.size).toBe(1);
		page.runFrame(0);
		expect(page.frames.size).toBe(1);
		page.pads[0] = null;
		page.dispatch('gamepaddisconnected');
		expect(page.frames.size).toBe(0);
	});

	it('stops by itself on a frame that finds no gamepad', () => {
		const page = fakePage();
		start(page);
		connect(page);
		page.pads[0] = null;
		page.runFrame(0);
		expect(page.frames.size).toBe(0);
	});

	it('stops while the page is hidden, and goes on when it shows again', () => {
		const page = fakePage();
		start(page);
		connect(page);
		page.document.visibilityState = 'hidden';
		page.dispatch('visibilitychange');
		expect(page.frames.size).toBe(0);
		page.document.visibilityState = 'visible';
		page.dispatch('visibilitychange');
		expect(page.frames.size).toBe(1);
	});

	it('counts a press held across a pause, since it may have been let go and pressed again', () => {
		const page = fakePage();
		const onAction = vi.fn();
		start(page, { onAction });
		const pad = connect(page);
		pad.buttons[A]!.pressed = true;
		page.runFrame(0);
		page.document.visibilityState = 'hidden';
		page.dispatch('visibilitychange');
		page.document.visibilityState = 'visible';
		page.dispatch('visibilitychange');
		page.runFrame(500);
		expect(onAction).toHaveBeenCalledTimes(2);
	});

	it('starts with a gamepad that was connected before it', () => {
		const page = fakePage();
		page.pads[0] = fakePad();
		start(page);
		expect(page.frames.size).toBe(1);
	});

	it('moves the focus with the d-pad, and presses the focused control with A once', () => {
		const page = fakePage();
		const onAction = vi.fn();
		start(page, { onAction });
		const first = page.addButton({ left: 300, top: 280, right: 390, bottom: 320 });
		const second = page.addButton({ left: 400, top: 280, right: 490, bottom: 320 });
		const pad = connect(page);
		tap(page, pad, RIGHT, 0);
		expect(page.document.activeElement).toBe(first);
		tap(page, pad, RIGHT, 100);
		expect(page.document.activeElement).toBe(second);
		pad.buttons[A]!.pressed = true;
		page.runFrame(200);
		page.runFrame(216);
		expect(second.click).toHaveBeenCalledOnce();
		expect(first.click).not.toHaveBeenCalled();
		expect(onAction).not.toHaveBeenCalled();
	});

	it('leaves A to the screen while no control has the focus, and B goes back', () => {
		const page = fakePage();
		const onAction = vi.fn();
		const onBack = vi.fn();
		start(page, { onAction, onBack });
		const pad = connect(page);
		tap(page, pad, A, 0);
		expect(onAction).toHaveBeenCalledOnce();
		tap(page, pad, B, 100);
		expect(onBack).toHaveBeenCalledOnce();
	});

	it('offers each press to the focused control first, a held direction’s repeats too', () => {
		const page = fakePage();
		start(page);
		const control = page.addButton({ left: 300, top: 280, right: 390, bottom: 320 });
		control.focus();
		const pad = connect(page);
		tap(page, pad, A, 0);
		tap(page, pad, B, 100);
		pad.buttons[UP]!.pressed = true;
		page.runFrame(200);
		page.runFrame(200 + 400);
		pad.buttons[UP]!.pressed = false;
		page.runFrame(700);
		expect(control.offered).toEqual(['a', 'b', 'up', 'up']);
		expect(control.click).toHaveBeenCalledOnce();
	});

	it('leaves the d-pad, A and B to a focused control that takes them: no focus moves, nothing is pressed, nothing goes back', () => {
		const page = fakePage();
		const onAction = vi.fn();
		const onBack = vi.fn();
		start(page, { onAction, onBack });
		const moving = page.addButton({ left: 300, top: 280, right: 390, bottom: 320 });
		page.addButton({ left: 400, top: 280, right: 490, bottom: 320 });
		page.addButton({ left: 300, top: 180, right: 390, bottom: 220 });
		moving.takes = () => true;
		moving.focus();
		const pad = connect(page);
		tap(page, pad, RIGHT, 0);
		tap(page, pad, UP, 100);
		tap(page, pad, A, 200);
		tap(page, pad, B, 300);
		expect(moving.offered).toEqual(['right', 'up', 'a', 'b']);
		expect(page.document.activeElement).toBe(moving);
		expect(moving.click).not.toHaveBeenCalled();
		expect(onBack).not.toHaveBeenCalled();
		expect(onAction).not.toHaveBeenCalled();
	});

	it('tells the control that took A when A comes up, once, so that it can hold for as long', () => {
		const page = fakePage();
		start(page);
		const holding = page.addButton({ left: 300, top: 280, right: 390, bottom: 320 });
		holding.takes = (button) => button === 'a';
		holding.focus();
		const pad = connect(page);
		pad.buttons[A]!.pressed = true;
		page.runFrame(0);
		page.runFrame(500);
		expect(holding.offered).toEqual(['a']);
		expect(holding.released).toEqual([]);
		pad.buttons[A]!.pressed = false;
		page.runFrame(516);
		page.runFrame(532);
		expect(holding.released).toEqual(['a']);
	});

	it('tells it as the polling stops while A is still down, since its release would never come', () => {
		const page = fakePage();
		start(page);
		const holding = page.addButton({ left: 300, top: 280, right: 390, bottom: 320 });
		holding.takes = (button) => button === 'a';
		holding.focus();
		const pad = connect(page);
		pad.buttons[A]!.pressed = true;
		page.runFrame(0);
		page.document.visibilityState = 'hidden';
		page.dispatch('visibilitychange');
		expect(holding.released).toEqual(['a']);
	});

	it('tells no release of a press the control left, nor of another button it took', () => {
		const page = fakePage();
		start(page);
		const control = page.addButton({ left: 300, top: 280, right: 390, bottom: 320 });
		control.takes = (button) => button === 'b';
		control.focus();
		const pad = connect(page);
		tap(page, pad, A, 0);
		tap(page, pad, B, 100);
		expect(control.click).toHaveBeenCalledOnce();
		expect(control.released).toEqual([]);
	});

	it('offers the shoulder buttons to the focused control, and does nothing of its own with them', () => {
		const page = fakePage();
		const onAction = vi.fn();
		const onBack = vi.fn();
		start(page, { onAction, onBack });
		const control = page.addButton({ left: 300, top: 280, right: 390, bottom: 320 });
		page.addButton({ left: 400, top: 280, right: 490, bottom: 320 });
		control.focus();
		const pad = connect(page);
		tap(page, pad, LB, 0);
		tap(page, pad, RB, 100);
		expect(control.offered).toEqual(['lb', 'rb']);
		expect(page.document.activeElement).toBe(control);
		expect(control.click).not.toHaveBeenCalled();
		expect(onBack).not.toHaveBeenCalled();
		expect(onAction).not.toHaveBeenCalled();
	});

	it('acts as ever on a press the focused control leaves', () => {
		const page = fakePage();
		const onBack = vi.fn();
		start(page, { onBack });
		const control = page.addButton({ left: 300, top: 280, right: 390, bottom: 320 });
		const next = page.addButton({ left: 400, top: 280, right: 490, bottom: 320 });
		control.takes = (button) => button === 'up';
		control.focus();
		const pad = connect(page);
		tap(page, pad, B, 0);
		expect(onBack).toHaveBeenCalledOnce();
		tap(page, pad, RIGHT, 100);
		expect(page.document.activeElement).toBe(next);
	});

	it('hands A on a link that opens a new tab to `onBlockedLink`, where the browser doesn’t count the press as the player’s own, and opens nothing', () => {
		const page = fakePage();
		const onBlockedLink = vi.fn();
		start(page, { onBlockedLink });
		const link = page.addLink({ left: 300, top: 280, right: 390, bottom: 320 });
		link.focus();
		const pad = connect(page);
		tap(page, pad, A, 0);
		expect(link.click).toHaveBeenCalledOnce();
		expect(link.opened).toEqual([]);
		expect(onBlockedLink).toHaveBeenCalledExactlyOnceWith(ADDRESS);
	});

	it('lets A open the link where the browser counts the press as the player’s own', () => {
		const page = fakePage();
		const onBlockedLink = vi.fn();
		start(page, { onBlockedLink });
		const link = page.addLink({ left: 300, top: 280, right: 390, bottom: 320 });
		link.focus();
		page.userActivation.isActive = true;
		const pad = connect(page);
		tap(page, pad, A, 0);
		expect(link.opened).toEqual([ADDRESS]);
		expect(onBlockedLink).not.toHaveBeenCalled();
	});

	it('leaves A on such a link to a handler of its own that takes the click, as one opening it through the platform', () => {
		const page = fakePage();
		const onBlockedLink = vi.fn();
		start(page, { onBlockedLink });
		const link = page.addLink(
			{ left: 300, top: 280, right: 390, bottom: 320 },
			{ ownHandlerTakes: true },
		);
		link.focus();
		const pad = connect(page);
		tap(page, pad, A, 0);
		expect(link.click).toHaveBeenCalledOnce();
		expect(link.opened).toEqual([]);
		expect(onBlockedLink).not.toHaveBeenCalled();
	});

	it('clicks such a link as any control without `onBlockedLink`', () => {
		const page = fakePage();
		start(page);
		const link = page.addLink({ left: 300, top: 280, right: 390, bottom: 320 });
		link.focus();
		const pad = connect(page);
		tap(page, pad, A, 0);
		expect(link.opened).toEqual([ADDRESS]);
	});

	it('does nothing for A or B with nothing to do', () => {
		const page = fakePage();
		start(page);
		const pad = connect(page);
		expect(() => {
			tap(page, pad, A, 0);
			tap(page, pad, B, 100);
		}).not.toThrow();
	});

	it('keeps polling after a press that throws', () => {
		const page = fakePage();
		start(page, {
			onBack: () => {
				throw new Error('back failed');
			},
		});
		const pad = connect(page);
		pad.buttons[B]!.pressed = true;
		expect(() => page.runFrame(0)).toThrow('back failed');
		expect(page.frames.size).toBe(1);
	});

	it('marks the page while the gamepad is in use, until a pointer goes down', () => {
		const page = fakePage();
		start(page);
		const pad = connect(page);
		expect(page.marks.has('data-gamepad')).toBe(false);
		tap(page, pad, RIGHT, 0);
		expect(page.marks.has('data-gamepad')).toBe(true);
		page.dispatch('pointerdown');
		expect(page.marks.has('data-gamepad')).toBe(false);
	});

	it('stops polling and listening once disposed', () => {
		const page = fakePage();
		const navigation = start(page);
		const pad = connect(page);
		tap(page, pad, RIGHT, 0);
		navigation.dispose();
		expect(page.frames.size).toBe(0);
		expect(page.listenerCount()).toBe(0);
		expect(page.marks.size).toBe(0);
	});
});
