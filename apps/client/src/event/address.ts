// What an event's page is, from its address and what this tab and this phone keep: the event's code,
// the host's key where their link brought it, what the host's screen is for, and a guest's token.
import { eventCodeIn, eventPath } from '@partydita/protocol';

/** What a host's screen is for: the one everyone looks at, or the one that moves the event on. */
export type HostScreen = 'big' | 'control';

/** The part of the browser's storage it uses, which may be missing or refuse. */
export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface EventMemory {
	/** The host's key, for as long as the tab lives, or null for a guest. */
	hostKey(): string | null;
	/** Forgets the host's key and what the screen is for: the tab is a guest's from then on. */
	leaveHost(): void;
	screen(): HostScreen | null;
	setScreen(screen: HostScreen | null): void;
	/** A guest's token on this phone, which outlives the tab. */
	token(): string | null;
	setToken(token: string | null): void;
}

/** The page's window, as much of it as its address and its memory take. */
export interface EventWindow {
	readonly location: Pick<Location, 'pathname' | 'hash' | 'origin'>;
	readonly history: Pick<History, 'replaceState'>;
	readonly sessionStorage: Store;
	readonly localStorage: Store;
}

/** The code in the page's address, or null. */
export const codeOf = ({ location }: Pick<EventWindow, 'location'>): string | null =>
	eventCodeIn(location.pathname);

/** The link a guest opens, as the QR code carries it. */
export const guestLink = (origin: string, code: string): string => origin + eventPath(code);

/** A link as people read it and type it, with no scheme. */
export const readable = (link: string): string => link.replace(/^https?:\/\//, '');

/** Storage that may not be there, as with cookies blocked: then the page works and forgets. */
function safe(store: () => Store): Store {
	const kept = new Map<string, string>();
	const attempt = <T>(run: (real: Store) => T, otherwise: () => T): T => {
		try {
			return run(store());
		} catch {
			return otherwise();
		}
	};
	return {
		getItem: (key) =>
			attempt(
				(real) => real.getItem(key),
				() => null,
			) ??
			kept.get(key) ??
			null,
		setItem(key, value) {
			kept.set(key, value);
			attempt(
				(real) => real.setItem(key, value),
				() => undefined,
			);
		},
		removeItem(key) {
			kept.delete(key);
			attempt(
				(real) => real.removeItem(key),
				() => undefined,
			);
		},
	};
}

/**
 * The memory of the event `code`. A host's link brings their key after its `#`: the tab keeps it, and
 * it leaves the address at once, since a big screen shows its address bar to everyone.
 */
export function eventMemory(page: EventWindow, code: string): EventMemory {
	const tab = safe(() => page.sessionStorage);
	const phone = safe(() => page.localStorage);
	const KEY = `partydita.event.${code}.host`;
	const SCREEN = `partydita.event.${code}.screen`;
	const TOKEN = `partydita.event.${code}.guest`;
	const brought = new URLSearchParams(page.location.hash.slice(1)).get('k');
	if (brought) {
		tab.setItem(KEY, brought);
		tab.removeItem(SCREEN);
		page.history.replaceState(null, '', eventPath(code));
	}
	const write = (store: Store, key: string, value: string | null): void =>
		value === null ? store.removeItem(key) : store.setItem(key, value);
	return {
		hostKey: () => tab.getItem(KEY),
		leaveHost() {
			tab.removeItem(KEY);
			tab.removeItem(SCREEN);
		},
		screen() {
			const kept = tab.getItem(SCREEN);
			return kept === 'big' || kept === 'control' ? kept : null;
		},
		setScreen: (screen) => write(tab, SCREEN, screen),
		token: () => phone.getItem(TOKEN),
		setToken: (token) => write(phone, TOKEN, token),
	};
}
