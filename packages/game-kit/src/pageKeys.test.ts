import { describe, expect, it, vi } from 'vitest';
import { pageKeys } from './pageKeys';

/** A page with no DOM: its key listeners, what has the focus, and the game's element on it. */
function fakePage() {
	const listeners = new Set<(event: KeyboardEvent) => void>();
	const body = { tagName: 'BODY', isContentEditable: false };
	const page = {
		body,
		activeElement: body as unknown,
		addEventListener: (type: string, listener: (event: KeyboardEvent) => void) => {
			if (type === 'keydown') listeners.add(listener);
		},
		removeEventListener: (type: string, listener: (event: KeyboardEvent) => void) => {
			if (type === 'keydown') listeners.delete(listener);
		},
	};
	// A layer over the game, as a question or the app's menu, makes what's under it inert.
	let covered = false;
	const focus = vi.fn();
	const at = {
		ownerDocument: page,
		closest: (selector: string) =>
			covered && selector.includes('[inert]') ? { tagName: 'DIV' } : null,
		focus,
	};
	/** A key going down, as the browser hands it to the page; returns whether something took it. */
	const press = (key: string, more: Partial<KeyboardEvent> = {}): boolean => {
		let prevented = false;
		const event = {
			key,
			ctrlKey: false,
			metaKey: false,
			altKey: false,
			shiftKey: false,
			isComposing: false,
			defaultPrevented: false,
			preventDefault: () => void (prevented = true),
			...more,
		};
		for (const listener of [...listeners]) listener(event as unknown as KeyboardEvent);
		return prevented;
	};
	return {
		at: at as unknown as HTMLElement,
		press,
		focus,
		cover: (on: boolean) => void (covered = on),
		focusOn: (element: unknown) => void (page.activeElement = element),
		listening: () => listeners.size,
	};
}

function setUp(take = true) {
	const page = fakePage();
	const onKey = vi.fn<(event: KeyboardEvent, focused: Element | null) => boolean>(() => take);
	const stop = pageKeys(onKey)(page.at);
	return { ...page, onKey, stop };
}

describe('pageKeys', () => {
	it('hands the game a key going down on its page, and takes the page’s own from it', () => {
		const { press, onKey } = setUp();
		expect(press('1')).toBe(true);
		expect(onKey).toHaveBeenCalledOnce();
		expect(onKey.mock.calls[0]?.[0].key).toBe('1');
	});

	it('leaves the key to the page where the game didn’t take it', () => {
		const { press, onKey } = setUp(false);
		expect(press('z')).toBe(false);
		expect(onKey).toHaveBeenCalledOnce();
	});

	it('leaves alone a combination with Ctrl, Cmd or Alt', () => {
		const { press, onKey } = setUp();
		expect(press('1', { ctrlKey: true })).toBe(false);
		expect(press('a', { metaKey: true })).toBe(false);
		expect(press('2', { altKey: true })).toBe(false);
		expect(onKey).not.toHaveBeenCalled();
	});

	it('takes a capital letter, which only Shift makes', () => {
		const { press, onKey } = setUp();
		expect(press('A', { shiftKey: true })).toBe(true);
		expect(onKey).toHaveBeenCalledOnce();
	});

	it('leaves alone a key of a word being composed', () => {
		const { press, onKey } = setUp();
		expect(press('a', { isComposing: true })).toBe(false);
		expect(onKey).not.toHaveBeenCalled();
	});

	it('leaves alone a key something took already', () => {
		const { press, onKey } = setUp();
		press('1', { defaultPrevented: true });
		expect(onKey).not.toHaveBeenCalled();
	});

	it('leaves alone every key a field with the focus types', () => {
		const { press, onKey, focusOn } = setUp();
		for (const field of [
			{ tagName: 'INPUT', isContentEditable: false },
			{ tagName: 'TEXTAREA', isContentEditable: false },
			{ tagName: 'SELECT', isContentEditable: false },
			{ tagName: 'DIV', isContentEditable: true },
		]) {
			focusOn(field);
			expect(press('1'), field.tagName).toBe(false);
		}
		expect(onKey).not.toHaveBeenCalled();
	});

	it('hands on a key while a button has the focus, saying which', () => {
		const { press, onKey, focusOn } = setUp();
		const button = { tagName: 'BUTTON', isContentEditable: false };
		focusOn(button);
		expect(press('2')).toBe(true);
		expect(onKey.mock.calls[0]?.[1]).toBe(button);
	});

	it('leaves alone every key while a layer covers the game, as a question over it', () => {
		const { press, onKey, cover } = setUp();
		cover(true);
		expect(press('1')).toBe(false);
		expect(press('Enter')).toBe(false);
		expect(onKey).not.toHaveBeenCalled();
		cover(false);
		expect(press('1')).toBe(true);
		expect(onKey).toHaveBeenCalledOnce();
	});

	it('never takes the focus', () => {
		const { press, focus } = setUp();
		press('1');
		expect(focus).not.toHaveBeenCalled();
	});

	it('stops listening as the game lets it go', () => {
		const { press, onKey, stop, listening } = setUp();
		expect(listening()).toBe(1);
		stop?.();
		expect(listening()).toBe(0);
		expect(press('1')).toBe(false);
		expect(onKey).not.toHaveBeenCalled();
	});
});
