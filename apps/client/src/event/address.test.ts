import { describe, expect, it } from 'vitest';
import { codeOf, eventMemory, guestLink, readable, type EventWindow, type Store } from './address';

function store(): Store {
	const kept = new Map<string, string>();
	return {
		getItem: (key) => kept.get(key) ?? null,
		setItem: (key, value) => void kept.set(key, value),
		removeItem: (key) => void kept.delete(key),
	};
}

function page(hash = '', tab = store(), phone = store()) {
	const shown: unknown[] = [];
	const window: EventWindow = {
		location: { pathname: '/e/ABCDE', hash, origin: 'https://example.com' },
		history: { replaceState: (_data, _title, url) => void shown.push(url) },
		sessionStorage: tab,
		localStorage: phone,
	};
	return { window, shown, tab, phone };
}

describe('an event’s address', () => {
	it('names its code, and its guests’ link', () => {
		expect(codeOf(page().window)).toBe('ABCDE');
		const link = guestLink('https://example.com', 'ABCDE');
		expect(link).toBe('https://example.com/e/ABCDE');
		expect(readable(link)).toBe('example.com/e/ABCDE');
	});

	it('keeps the host’s key in the tab, and takes it out of the address at once', () => {
		const first = page('#k=secret');
		expect(eventMemory(first.window, 'ABCDE').hostKey()).toBe('secret');
		expect(first.shown).toEqual(['/e/ABCDE']);
		expect(eventMemory(page('', first.tab).window, 'ABCDE').hostKey()).toBe('secret');
		expect(eventMemory(page('', first.tab).window, 'QWERT').hostKey()).toBeNull();
	});

	it('remembers what the host’s screen is for, until they leave', () => {
		const { window } = page('#k=secret');
		const memory = eventMemory(window, 'ABCDE');
		expect(memory.screen()).toBeNull();
		memory.setScreen('big');
		expect(memory.screen()).toBe('big');
		memory.leaveHost();
		expect(memory.hostKey()).toBeNull();
		expect(memory.screen()).toBeNull();
	});

	it('keeps a guest’s token on the phone', () => {
		const { window, phone } = page();
		eventMemory(window, 'ABCDE').setToken('mine');
		const later = eventMemory(page('', store(), phone).window, 'ABCDE');
		expect(later.token()).toBe('mine');
		expect(later.hostKey()).toBeNull();
		later.setToken(null);
		expect(later.token()).toBeNull();
	});

	it('works where the browser refuses its storage, for as long as the page lives', () => {
		const refuses = (): never => {
			throw new Error('refused');
		};
		const none: Store = { getItem: refuses, setItem: refuses, removeItem: refuses };
		const memory = eventMemory(page('#k=secret', none, none).window, 'ABCDE');
		expect(memory.hostKey()).toBe('secret');
		memory.setToken('mine');
		expect(memory.token()).toBe('mine');
	});
});
