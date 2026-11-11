import { describe, expect, it, vi } from 'vitest';
import { mayOpenTab, opensTab, pressBlockedLink } from './newTab';

const ADDRESS = 'https://example.com/terms?lang=en';

/** An element with only what these read of one: its tag's name and its attributes. */
function element(localName: string, attributes: Record<string, string> = {}): HTMLElement {
	return {
		localName,
		hasAttribute: (name: string) => name in attributes,
		getAttribute: (name: string) => attributes[name] ?? null,
	} as unknown as HTMLElement;
}

/**
 * A page's window and a link on it, whose click goes to the window's listeners and then, unless one
 * of them or the link's own handler cancels it, opens the link's address.
 */
function fakeLinkPage({ ownHandlerTakes = false } = {}) {
	const listeners = new Set<(event: Event) => void>();
	const opened: string[] = [];
	const window = {
		addEventListener: (type: string, listener: (event: Event) => void) => {
			if (type === 'click') listeners.add(listener);
		},
		removeEventListener: (type: string, listener: (event: Event) => void) => {
			if (type === 'click') listeners.delete(listener);
		},
	};
	const link = {
		localName: 'a',
		href: ADDRESS,
		hasAttribute: () => true,
		getAttribute: () => '_blank',
		click: vi.fn(() => {
			let prevented = false;
			const event = {
				type: 'click',
				target: link,
				get defaultPrevented() {
					return prevented;
				},
				preventDefault: () => void (prevented = true),
			} as unknown as Event;
			// Its own handler comes first, as the page's are under the window.
			if (ownHandlerTakes) event.preventDefault();
			for (const listener of [...listeners]) listener(event);
			if (!prevented) opened.push(link.href);
		}),
	};
	return {
		window: window as unknown as Window,
		link: link as unknown as HTMLAnchorElement,
		opened,
		listenerCount: () => listeners.size,
	};
}

describe('opensTab', () => {
	it('is true for a link with an address that opens in a new tab', () => {
		expect(opensTab(element('a', { href: '/terms', target: '_blank' }))).toBe(true);
		expect(opensTab(element('a', { href: '/terms', target: '_BLANK' }))).toBe(true);
	});

	it('is false for a link that stays in the page, one with no address, and any other control', () => {
		expect(opensTab(element('a', { href: '/terms' }))).toBe(false);
		expect(opensTab(element('a', { href: '/terms', target: '_self' }))).toBe(false);
		expect(opensTab(element('a', { target: '_blank' }))).toBe(false);
		expect(opensTab(element('button', { target: '_blank' }))).toBe(false);
	});
});

describe('mayOpenTab', () => {
	const windowWith = (navigator: object) => ({ navigator }) as unknown as Window;

	it('follows whether the browser counts the press now as the player’s own', () => {
		expect(mayOpenTab(windowWith({ userActivation: { isActive: true } }))).toBe(true);
		expect(mayOpenTab(windowWith({ userActivation: { isActive: false } }))).toBe(false);
	});

	it('is false where the browser can’t say', () => {
		expect(mayOpenTab(windowWith({}))).toBe(false);
	});
});

describe('pressBlockedLink', () => {
	it('clicks the link, opens nothing, and hands its address on', () => {
		const page = fakeLinkPage();
		const onBlocked = vi.fn();
		pressBlockedLink(page.window, page.link, onBlocked);
		expect(page.link.click).toHaveBeenCalledOnce();
		expect(page.opened).toEqual([]);
		expect(onBlocked).toHaveBeenCalledExactlyOnceWith(ADDRESS);
		expect(page.listenerCount()).toBe(0);
	});

	it('leaves the click to a handler of the link’s own that takes it, as one opening it through the platform', () => {
		const page = fakeLinkPage({ ownHandlerTakes: true });
		const onBlocked = vi.fn();
		pressBlockedLink(page.window, page.link, onBlocked);
		expect(page.link.click).toHaveBeenCalledOnce();
		expect(onBlocked).not.toHaveBeenCalled();
		expect(page.listenerCount()).toBe(0);
	});

	it('stops listening even where the click throws', () => {
		const page = fakeLinkPage();
		vi.mocked(page.link.click).mockImplementation(() => {
			throw new Error('click failed');
		});
		expect(() => pressBlockedLink(page.window, page.link, vi.fn())).toThrow('click failed');
		expect(page.listenerCount()).toBe(0);
	});
});
