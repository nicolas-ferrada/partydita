// Watches for a newer build of the app than the page's own, and says once one is out: from the
// deployed build's version file, checked about once a minute while the page shows, or at once when
// the server's API says this app is out of date.
import { isNewer } from '@partydita/core';

/** How long after a check the next one is due: about a minute. Checks never come more often. */
export const CHECK_INTERVAL_MS = 60_000;

/** The browser's timers, which tests stand in for. */
export interface Timers {
	setTimeout(run: () => void, ms: number): number;
	clearTimeout(id: number): void;
}

export interface VersionWatchOptions {
	/** The page's own build number. */
	readonly build: number;
	/** Fetches the deployed build's version file, and gives its JSON. */
	readonly fetchFile: () => Promise<unknown>;
	/** The page, which says whether it shows. */
	readonly document: EventTarget & { readonly visibilityState: DocumentVisibilityState };
	readonly timers: Timers;
	/** A clock in milliseconds that never goes back, such as `performance.now()`. */
	readonly now: () => number;
}

export interface VersionWatch {
	/** A store's subscribe: calls `run` with whether a newer version is out, now and once it is. */
	subscribe(run: (newer: boolean) => void): () => void;
	readonly newer: boolean;
	/**
	 * Checks for a newer build now if a check is due: the page shows, and the last one started at
	 * least `CHECK_INTERVAL_MS` ago. Otherwise the next one comes on its own once it's due. For the
	 * moments a newer build may have come out, such as the room reconnecting or a game ending.
	 */
	check(): void;
	/**
	 * Checks for a newer build now, however recent the last check, unless one is on its way, a
	 * newer one is out already or the page is hidden: for what says this page is older than the
	 * server, as a room naming a game this version doesn't have, or than the files the host serves,
	 * as a chunk of the app's code that didn't come. Gives whether a newer version is out once
	 * that check, or the one on its way, ends, after the subscribers heard it; and with none, at once.
	 */
	checkNow(): Promise<boolean>;
	/** Says at once that a newer version is out, as when the server's API says this app is out of date. */
	outdated(): void;
}

/**
 * Starts watching. The first check comes a minute after the page loads, since it has just loaded
 * the newest build there was. A page that comes back to the foreground checks at once if a check
 * is due, and a hidden page checks nothing. Once a newer version is out, it stops.
 */
export function createVersionWatch({
	build,
	fetchFile,
	document,
	timers,
	now,
}: VersionWatchOptions): VersionWatch {
	let newer = false;
	// The check on its way, which gives whether a newer version is out as it ends.
	let checking: Promise<boolean> | undefined;
	let lastCheck = now();
	let timer: number | undefined;
	const runs = new Set<(newer: boolean) => void>();

	// Whether a check could run: there's still something to find, none is on its way, whose end
	// sets the next one, and the page shows.
	const watching = (): boolean =>
		!newer && checking === undefined && document.visibilityState === 'visible';

	const disarm = (): void => {
		if (timer === undefined) return;
		timers.clearTimeout(timer);
		timer = undefined;
	};

	/** Sets the next check for when it's due, while it could run. */
	const arm = (): void => {
		disarm();
		if (!watching()) return;
		timer = timers.setTimeout(
			() => {
				timer = undefined;
				check();
			},
			Math.max(0, lastCheck + CHECK_INTERVAL_MS - now()),
		);
	};

	const found = (): void => {
		if (newer) return;
		newer = true;
		disarm();
		document.removeEventListener('visibilitychange', onVisibilityChange);
		for (const run of [...runs]) run(newer);
	};

	const check = (): void => {
		if (!watching()) return;
		if (now() - lastCheck < CHECK_INTERVAL_MS) {
			arm();
			return;
		}
		fetchNow();
	};

	/** Fetches the file now, and sets the next check once it's read. */
	const fetchNow = (): Promise<boolean> => {
		lastCheck = now();
		disarm();
		checking = fetchFile()
			.then((json) => isNewer(build, json))
			// A file that couldn't be fetched or read says nothing about a newer build.
			.catch(() => false)
			.then((higher) => {
				checking = undefined;
				if (higher) found();
				else arm();
				return newer;
			});
		return checking;
	};

	const onVisibilityChange = (): void => {
		if (document.visibilityState === 'visible') check();
		else disarm();
	};

	document.addEventListener('visibilitychange', onVisibilityChange);
	arm();

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: boolean): void => run(value);
			runs.add(entry);
			entry(newer);
			return () => {
				runs.delete(entry);
			};
		},
		get newer() {
			return newer;
		},
		check,
		checkNow() {
			if (watching()) return fetchNow();
			return checking ?? Promise.resolve(newer);
		},
		outdated: found,
	};
}
