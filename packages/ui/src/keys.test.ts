import { describe, expect, it, vi } from 'vitest';
import { createKeyActions } from './keys';

/** A page with no DOM: its key listeners, a body, and one button that may have the focus. */
function fakePage() {
	const listeners = new Set<(event: KeyboardEvent) => void>();
	const body = {};
	const button = {
		tabIndex: 0,
		matches: () => false,
		closest: () => null,
		getBoundingClientRect: () => ({ left: 0, top: 0, right: 100, bottom: 40 }),
	};
	const document = {
		body,
		activeElement: body as unknown,
		querySelectorAll: () => [button],
	};
	const window = {
		document,
		addEventListener: (_: string, listener: (event: KeyboardEvent) => void) =>
			void listeners.add(listener),
		removeEventListener: (_: string, listener: (event: KeyboardEvent) => void) =>
			void listeners.delete(listener),
	};
	const press = (key: string, more: Partial<KeyboardEvent> = {}): void => {
		const event = { key, repeat: false, defaultPrevented: false, isComposing: false, ...more };
		for (const listener of listeners) listener(event as KeyboardEvent);
	};
	return {
		window: window as unknown as Window,
		press,
		focusButton: () => void (document.activeElement = button),
		listening: () => listeners.size,
	};
}

function setUp() {
	const page = fakePage();
	const onAction = vi.fn();
	const onBack = vi.fn();
	const keys = createKeyActions({ window: page.window, onAction, onBack });
	return { ...page, onAction, onBack, keys };
}

describe('createKeyActions', () => {
	it('takes Enter with nothing focused as the action', () => {
		const { press, onAction, onBack } = setUp();
		press('Enter');
		expect(onAction).toHaveBeenCalledOnce();
		expect(onBack).not.toHaveBeenCalled();
	});

	it('leaves Enter to the control that has the focus', () => {
		const { press, focusButton, onAction } = setUp();
		focusButton();
		press('Enter');
		expect(onAction).not.toHaveBeenCalled();
	});

	it('takes Escape as back, whatever has the focus', () => {
		const { press, focusButton, onBack } = setUp();
		press('Escape');
		focusButton();
		press('Escape');
		expect(onBack).toHaveBeenCalledTimes(2);
	});

	it('acts once for Enter held down', () => {
		const { press, onAction } = setUp();
		press('Enter');
		press('Enter', { repeat: true });
		press('Enter', { repeat: true });
		expect(onAction).toHaveBeenCalledOnce();
	});

	it('leaves alone a key that is part of a shortcut, a word being composed, or handled', () => {
		const { press, onAction, onBack } = setUp();
		press('Enter', { ctrlKey: true });
		press('Enter', { shiftKey: true });
		press('Enter', { isComposing: true });
		press('Escape', { defaultPrevented: true });
		press('a');
		expect(onAction).not.toHaveBeenCalled();
		expect(onBack).not.toHaveBeenCalled();
	});

	it('stops listening once disposed', () => {
		const { keys, listening } = setUp();
		keys.dispose();
		expect(listening()).toBe(0);
	});
});
