// The Daily Trivia the page was opened for, from the day's public page's "Play", read from the
// address, or from the Daily Trivia's message in a Discord server's channel, as the platform's launch
// says: opened once the player may play, a new guest only after "Accept and play", once, never where
// a room's link came too, and dropped from the address as it's used, so that a reload doesn't open
// it again.
import { describe, expect, it } from 'vitest';
import { createMenu } from '../menu';
import type { AddressPage } from '../roomAddress';
import {
	dailyInAddress,
	dropDailyFromAddress,
	openDailyFromLink,
	openedForDaily,
} from './dailyLink';

/** A page at `address`, which records each address the history is told to show. */
function fakePage(address: string, refuse = false) {
	const url = new URL(address, 'https://partydita.com');
	const shown: string[] = [];
	const page: AddressPage = {
		location: {
			get pathname() {
				return url.pathname;
			},
			get search() {
				return url.search;
			},
			get hash() {
				return url.hash;
			},
		},
		history: {
			state: { kept: true },
			replaceState(state: unknown, _unused: string, next?: string | URL | null) {
				if (refuse) throw new DOMException('Too many calls', 'SecurityError');
				expect(state).toEqual({ kept: true });
				const target = new URL(String(next), url);
				url.pathname = target.pathname;
				url.search = target.search;
				url.hash = target.hash;
				shown.push(`${url.pathname}${url.search}${url.hash}`);
			},
		},
	};
	return { page, shown };
}

/** Whether the player may play, which the test turns. */
function readiness(initial: boolean) {
	let ready = initial;
	const runs = new Set<(ready: boolean) => void>();
	return {
		subscribe(run: (ready: boolean) => void) {
			runs.add(run);
			run(ready);
			return () => void runs.delete(run);
		},
		set(next: boolean) {
			ready = next;
			for (const run of [...runs]) run(ready);
		},
	};
}

describe('dailyInAddress', () => {
	it('reads the day’s page’s "Play", with or without its "?"', () => {
		expect(dailyInAddress('?daily=1')).toBe(true);
		expect(dailyInAddress('daily=1&lang=es')).toBe(true);
		expect(dailyInAddress('?room=KMRT&daily=1')).toBe(true);
	});

	it('reads nothing else as it', () => {
		expect(dailyInAddress('')).toBe(false);
		expect(dailyInAddress('?daily=0')).toBe(false);
		expect(dailyInAddress('?daily=')).toBe(false);
		expect(dailyInAddress('?room=KMRT')).toBe(false);
	});
});

describe('openedForDaily', () => {
	it('reads the platform’s launch for the Daily Trivia, whatever the address says', () => {
		expect(openedForDaily('', 'daily')).toBe(true);
		expect(openedForDaily('?room=KMRT', 'daily')).toBe(true);
	});

	it('reads the address’s "?daily=1" where the platform launched it for nothing', () => {
		expect(openedForDaily('?daily=1', undefined)).toBe(true);
		expect(openedForDaily('', undefined)).toBe(false);
		expect(openedForDaily('?daily=0', undefined)).toBe(false);
	});
});

describe('dropDailyFromAddress', () => {
	it('takes it out in place, keeping the rest of the address', () => {
		const { page, shown } = fakePage('/?lang=es&daily=1#top');
		dropDailyFromAddress(page);
		expect(shown).toEqual(['/?lang=es#top']);
		const alone = fakePage('/?daily=1');
		dropDailyFromAddress(alone.page);
		expect(alone.shown).toEqual(['/']);
	});

	it('leaves an address without it alone', () => {
		const { page, shown } = fakePage('/?room=KMRT');
		dropDailyFromAddress(page);
		expect(shown).toEqual([]);
	});

	it('goes on where the browser refuses it', () => {
		const { page } = fakePage('/?daily=1', true);
		expect(() => dropDailyFromAddress(page)).not.toThrow();
	});
});

describe('openDailyFromLink', () => {
	it('opens the Daily Trivia once the player may play, and drops it from the address then', () => {
		const { page, shown } = fakePage('/?daily=1');
		const ready = readiness(false);
		const screen = createMenu();
		openDailyFromLink({ room: false, launch: undefined, ready, screen, page });
		// A new guest, before "Accept and play".
		expect(screen.open).toBe(false);
		expect(shown).toEqual([]);
		ready.set(true);
		expect(screen.open).toBe(true);
		expect(shown).toEqual(['/']);
	});

	it('opens it at once for a player who may already play', () => {
		const { page } = fakePage('/?daily=1');
		const screen = createMenu();
		openDailyFromLink({ room: false, launch: undefined, ready: readiness(true), screen, page });
		expect(screen.open).toBe(true);
	});

	it('opens it only once', () => {
		const { page } = fakePage('/?daily=1');
		const ready = readiness(true);
		const screen = createMenu();
		openDailyFromLink({ room: false, launch: undefined, ready, screen, page });
		screen.setOpen(false);
		ready.set(false);
		ready.set(true);
		expect(screen.open).toBe(false);
	});

	it('never opens it where a room’s link came too, which wins, and drops it at once', () => {
		const { page, shown } = fakePage('/?room=KMRT&daily=1');
		const ready = readiness(false);
		const screen = createMenu();
		openDailyFromLink({ room: true, launch: undefined, ready, screen, page });
		expect(shown).toEqual(['/?room=KMRT']);
		ready.set(true);
		expect(screen.open).toBe(false);
	});

	it('opens it once the player may play where the platform launched the app for it', () => {
		// Discord's frame, where the platform took its launch out of the address as it read it.
		const { page, shown } = fakePage('/?frame_id=frame&instance_id=instance');
		const ready = readiness(false);
		const screen = createMenu();
		openDailyFromLink({ room: false, launch: 'daily', ready, screen, page });
		// Signing in, or on "Before you play".
		expect(screen.open).toBe(false);
		ready.set(true);
		expect(screen.open).toBe(true);
		// Nothing of the address was the Daily Trivia's.
		expect(shown).toEqual([]);
	});

	it('opens it only once for the platform’s launch, as the player closes it and plays on', () => {
		const { page } = fakePage('/');
		const ready = readiness(true);
		const screen = createMenu();
		openDailyFromLink({ room: false, launch: 'daily', ready, screen, page });
		expect(screen.open).toBe(true);
		screen.setOpen(false);
		// Signed out and in again, or the terms asked again.
		ready.set(false);
		ready.set(true);
		expect(screen.open).toBe(false);
	});

	it('opens it once where both the address and the platform’s launch ask for it', () => {
		const { page, shown } = fakePage('/?daily=1');
		const ready = readiness(true);
		const screen = createMenu();
		let opens = 0;
		screen.subscribe((open) => {
			if (open) opens += 1;
		});
		openDailyFromLink({ room: false, launch: 'daily', ready, screen, page });
		expect(opens).toBe(1);
		expect(shown).toEqual(['/']);
	});

	it('never opens it for the platform’s launch where a room’s link came too, which wins', () => {
		const { page } = fakePage('/?room=KMRT');
		const ready = readiness(false);
		const screen = createMenu();
		openDailyFromLink({ room: true, launch: 'daily', ready, screen, page });
		ready.set(true);
		expect(screen.open).toBe(false);
	});

	it('opens nothing on a page opened without it, as after a reload', () => {
		const { page, shown } = fakePage('/');
		const ready = readiness(false);
		const screen = createMenu();
		openDailyFromLink({ room: false, launch: undefined, ready, screen, page });
		ready.set(true);
		expect(screen.open).toBe(false);
		expect(shown).toEqual([]);
	});
});
