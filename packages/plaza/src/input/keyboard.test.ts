import { describe, expect, it } from 'vitest';
import { watchKeyboard } from './keyboard';

/** A window with what the keyboard listens to: its events, and its document's. */
function fakeWindow() {
	const document = Object.assign(new EventTarget(), { visibilityState: 'visible' });
	const window = Object.assign(new EventTarget(), { document });
	return { window: window as unknown as Window, document };
}

interface KeyInit {
	readonly key?: string;
	readonly ctrlKey?: boolean;
	readonly metaKey?: boolean;
	readonly altKey?: boolean;
	/** What has the focus, which the key goes to. */
	readonly target?: object;
}

/** A key event as the browser sends it, which the test dispatches. */
function key(type: 'keydown' | 'keyup', code: string, init: KeyInit = {}) {
	const { target = { tagName: 'BODY', isContentEditable: false }, ...rest } = init;
	return Object.assign(new Event(type, { cancelable: true }), {
		code,
		key: code,
		ctrlKey: false,
		metaKey: false,
		altKey: false,
		...rest,
		composedPath: () => [target],
	});
}

const field = (tagName: string, isContentEditable = false) => ({ tagName, isContentEditable });

describe('watchKeyboard', () => {
	it('points the way of the walking keys held, until they are let go', () => {
		const { window } = fakeWindow();
		const keyboard = watchKeyboard(window);
		window.dispatchEvent(key('keydown', 'ArrowUp'));
		window.dispatchEvent(key('keydown', 'KeyD'));
		expect(keyboard.direction().x).toBeGreaterThan(0.7);
		expect(keyboard.direction().y).toBeGreaterThan(0.7);
		window.dispatchEvent(key('keyup', 'ArrowUp'));
		expect(keyboard.direction()).toEqual({ x: 1, y: 0 });
		window.dispatchEvent(key('keyup', 'KeyD'));
		expect(keyboard.direction()).toEqual({ x: 0, y: 0 });
	});

	it('takes the walking keys from the page, so it never scrolls, and leaves the rest', () => {
		const { window } = fakeWindow();
		watchKeyboard(window);
		const arrow = key('keydown', 'ArrowDown');
		window.dispatchEvent(arrow);
		expect(arrow.defaultPrevented).toBe(true);
		const other = key('keydown', 'Space');
		window.dispatchEvent(other);
		expect(other.defaultPrevented).toBe(false);
	});

	it("doesn't walk while the player types in a field, picks from a list or edits text", () => {
		const { window } = fakeWindow();
		const keyboard = watchKeyboard(window);
		for (const target of [field('INPUT'), field('TEXTAREA'), field('SELECT'), field('DIV', true)]) {
			const event = key('keydown', 'KeyW', { target });
			window.dispatchEvent(event);
			expect(keyboard.direction()).toEqual({ x: 0, y: 0 });
			expect(event.defaultPrevented).toBe(false);
		}
	});

	it('walks while a button has the focus', () => {
		const { window } = fakeWindow();
		const keyboard = watchKeyboard(window);
		window.dispatchEvent(key('keydown', 'ArrowLeft', { target: field('BUTTON') }));
		expect(keyboard.direction()).toEqual({ x: -1, y: 0 });
	});

	it("leaves the browser's shortcuts, and keys a control has already taken, alone", () => {
		const { window } = fakeWindow();
		const keyboard = watchKeyboard(window);
		window.dispatchEvent(key('keydown', 'ArrowLeft', { altKey: true }));
		window.dispatchEvent(key('keydown', 'KeyS', { ctrlKey: true }));
		const taken = key('keydown', 'ArrowUp');
		taken.preventDefault();
		window.dispatchEvent(taken);
		expect(keyboard.direction()).toEqual({ x: 0, y: 0 });
	});

	it('lets go of every key when the window loses the focus or the page hides', () => {
		const { window, document } = fakeWindow();
		const keyboard = watchKeyboard(window);
		window.dispatchEvent(key('keydown', 'KeyW'));
		window.dispatchEvent(new Event('blur'));
		expect(keyboard.direction()).toEqual({ x: 0, y: 0 });
		window.dispatchEvent(key('keydown', 'KeyW'));
		document.visibilityState = 'hidden';
		document.dispatchEvent(new Event('visibilitychange'));
		expect(keyboard.direction()).toEqual({ x: 0, y: 0 });
	});

	it("lets go of every key with a Mac's Command key, which hides when the others are let go", () => {
		const { window } = fakeWindow();
		const keyboard = watchKeyboard(window);
		window.dispatchEvent(key('keydown', 'KeyW'));
		window.dispatchEvent(key('keyup', 'MetaLeft', { key: 'Meta', metaKey: true }));
		expect(keyboard.direction()).toEqual({ x: 0, y: 0 });
	});

	it("leaves the keys to the page while they don't walk, and walks once they do again", () => {
		const { window } = fakeWindow();
		let walks = false;
		const keyboard = watchKeyboard(window, () => walks);
		const arrow = key('keydown', 'ArrowUp');
		window.dispatchEvent(arrow);
		expect(arrow.defaultPrevented).toBe(false);
		expect(keyboard.direction()).toEqual({ x: 0, y: 0 });
		walks = true;
		window.dispatchEvent(key('keydown', 'ArrowUp'));
		expect(keyboard.direction()).toEqual({ x: 0, y: 1 });
		// A key let go while they don't walk is let go all the same.
		walks = false;
		window.dispatchEvent(key('keyup', 'ArrowUp'));
		expect(keyboard.direction()).toEqual({ x: 0, y: 0 });
	});

	it('stops listening once disposed', () => {
		const { window } = fakeWindow();
		const keyboard = watchKeyboard(window);
		window.dispatchEvent(key('keydown', 'KeyW'));
		keyboard.dispose();
		expect(keyboard.direction()).toEqual({ x: 0, y: 0 });
		window.dispatchEvent(key('keydown', 'KeyA'));
		expect(keyboard.direction()).toEqual({ x: 0, y: 0 });
	});
});
