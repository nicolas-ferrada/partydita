import { describe, expect, it } from 'vitest';
import { markKeyboard } from './keyboardMark';

/** A page with no DOM: its listeners by type, and the marks its root carries. */
function fakePage() {
	const listeners = new Map<string, Set<(event: Event) => void>>();
	const marks = new Set<string>();
	const window = {
		document: {
			documentElement: {
				setAttribute: (name: string) => void marks.add(name),
				removeAttribute: (name: string) => void marks.delete(name),
			},
		},
		addEventListener: (type: string, listener: (event: Event) => void) => {
			const set = listeners.get(type) ?? new Set();
			set.add(listener);
			listeners.set(type, set);
		},
		removeEventListener: (type: string, listener: (event: Event) => void) =>
			void listeners.get(type)?.delete(listener),
	};
	const fire = (type: string, event: Partial<KeyboardEvent> = {}): void => {
		for (const listener of listeners.get(type) ?? []) listener(event as Event);
	};
	const key = (name: string, more: Partial<KeyboardEvent> = {}): void =>
		fire('keydown', { key: name, ctrlKey: false, metaKey: false, altKey: false, ...more });
	return {
		window: window as unknown as Window,
		marks,
		key,
		point: () => fire('pointerdown'),
		listening: () => [...listeners.values()].reduce((count, set) => count + set.size, 0),
	};
}

describe('markKeyboard', () => {
	it('marks the root from a key that drives the page, until a pointer goes down', () => {
		const page = fakePage();
		markKeyboard(page.window);
		expect(page.marks.has('data-keys')).toBe(false);
		page.key('Tab');
		expect(page.marks.has('data-keys')).toBe(true);
		page.point();
		expect(page.marks.has('data-keys')).toBe(false);
		page.key('k', { shiftKey: true });
		expect(page.marks.has('data-keys')).toBe(true);
	});

	it('leaves it off for a modifier alone and a shortcut', () => {
		const page = fakePage();
		markKeyboard(page.window);
		for (const modifier of ['Shift', 'Control', 'Alt', 'Meta']) page.key(modifier);
		page.key('Tab', { altKey: true });
		page.key('r', { ctrlKey: true });
		page.key('Tab', { metaKey: true });
		expect(page.marks.has('data-keys')).toBe(false);
	});

	it('stops listening, and takes its mark off, once it ends', () => {
		const page = fakePage();
		const stop = markKeyboard(page.window);
		page.key('Enter');
		stop();
		expect(page.marks.has('data-keys')).toBe(false);
		expect(page.listening()).toBe(0);
		page.key('Enter');
		expect(page.marks.has('data-keys')).toBe(false);
	});
});
