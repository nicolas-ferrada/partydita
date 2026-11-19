import { describe, expect, it, vi } from 'vitest';
import { CHECK_INTERVAL_MS, createVersionWatch, type Timers } from './watch';

const OWN = 1_762_500_000_000;
const MINUTE = CHECK_INTERVAL_MS;

/**
 * A clock whose timers run only when the test moves the time on. `skip` moves it on without running
 * them, as for a page whose timers the browser held back.
 */
function fakeClock() {
	let now = 0;
	let last = 0;
	const due = new Map<number, { at: number; run: () => void }>();
	const timers: Timers = {
		setTimeout(run, ms) {
			due.set(++last, { at: now + ms, run });
			return last;
		},
		clearTimeout(id) {
			due.delete(id);
		},
	};
	return {
		timers,
		now: () => now,
		pending: () => due.size,
		skip(ms: number) {
			now += ms;
		},
		advance(ms: number) {
			now += ms;
			for (const [id, timer] of [...due]) {
				if (timer.at > now) continue;
				due.delete(id);
				timer.run();
			}
		},
	};
}

/** Lets a check's fetch settle. */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * A watch over a page that shows, whose version file holds `deployed`, with what it tells a
 * subscriber.
 */
function setUp() {
	const clock = fakeClock();
	const page = Object.assign(new EventTarget(), {
		visibilityState: 'visible' as DocumentVisibilityState,
	});
	const file = { deployed: { build: OWN } as unknown };
	const fetchFile = vi.fn(() => Promise.resolve(file.deployed));
	const watch = createVersionWatch({
		build: OWN,
		fetchFile,
		document: page,
		timers: clock.timers,
		now: clock.now,
	});
	const told: boolean[] = [];
	watch.subscribe((newer) => told.push(newer));
	return {
		clock,
		file,
		fetchFile,
		watch,
		told,
		show(visible: boolean) {
			page.visibilityState = visible ? 'visible' : 'hidden';
			page.dispatchEvent(new Event('visibilitychange'));
		},
	};
}

describe('createVersionWatch', () => {
	it('checks a minute after the page loads, and about once a minute after that', async () => {
		const { clock, fetchFile } = setUp();
		clock.advance(MINUTE - 1);
		expect(fetchFile).not.toHaveBeenCalled();
		clock.advance(1);
		expect(fetchFile).toHaveBeenCalledOnce();
		await flush();
		clock.advance(MINUTE - 1);
		expect(fetchFile).toHaveBeenCalledOnce();
		clock.advance(1);
		expect(fetchFile).toHaveBeenCalledTimes(2);
	});

	it('says a newer version is out for a higher build number, and stops checking', async () => {
		const { clock, file, fetchFile, watch, told } = setUp();
		file.deployed = { build: OWN + 1 };
		clock.advance(MINUTE);
		await flush();
		expect(watch.newer).toBe(true);
		expect(told).toEqual([false, true]);
		clock.advance(10 * MINUTE);
		expect(fetchFile).toHaveBeenCalledOnce();
		expect(clock.pending()).toBe(0);
	});

	it('says nothing for the same or a lower number, a missing or off-shape file, or a failed fetch', async () => {
		const { clock, file, fetchFile, watch, told } = setUp();
		const answers = [{ build: OWN }, { build: OWN - 1 }, undefined, { build: `${OWN + 1}` }, []];
		for (const answer of answers) {
			file.deployed = answer;
			clock.advance(MINUTE);
			await flush();
		}
		fetchFile.mockRejectedValueOnce(new TypeError('Failed to fetch'));
		clock.advance(MINUTE);
		await flush();
		expect(fetchFile).toHaveBeenCalledTimes(answers.length + 1);
		expect(watch.newer).toBe(false);
		expect(told).toEqual([false]);
		// And it goes on checking.
		expect(clock.pending()).toBe(1);
	});

	it('checks nothing while the page is hidden', () => {
		const { clock, fetchFile, show } = setUp();
		clock.advance(MINUTE / 2);
		show(false);
		expect(clock.pending()).toBe(0);
		clock.advance(10 * MINUTE);
		expect(fetchFile).not.toHaveBeenCalled();
	});

	it('checks at once when the page comes back to the foreground, once a minute has passed', () => {
		const { clock, fetchFile, show } = setUp();
		show(false);
		clock.advance(5 * MINUTE);
		show(true);
		expect(fetchFile).toHaveBeenCalledOnce();
	});

	it('waits out the minute when the page comes back sooner', () => {
		const { clock, fetchFile, show } = setUp();
		clock.advance(MINUTE / 2);
		show(false);
		clock.advance(MINUTE / 4);
		show(true);
		expect(fetchFile).not.toHaveBeenCalled();
		clock.advance(MINUTE / 4 - 1);
		expect(fetchFile).not.toHaveBeenCalled();
		clock.advance(1);
		expect(fetchFile).toHaveBeenCalledOnce();
	});

	it('never checks more often than once a minute, however often it comes back or is asked', async () => {
		const { clock, fetchFile, watch, show } = setUp();
		clock.advance(MINUTE);
		await flush();
		for (let i = 0; i < 10; i++) {
			clock.advance(MINUTE / 20);
			show(false);
			show(true);
			watch.check();
		}
		expect(fetchFile).toHaveBeenCalledOnce();
	});

	it('checks when asked, once a check is due, even if its timer hasn’t run yet', () => {
		const { clock, fetchFile, watch } = setUp();
		clock.skip(MINUTE - 1);
		watch.check();
		expect(fetchFile).not.toHaveBeenCalled();
		clock.skip(1);
		watch.check();
		expect(fetchFile).toHaveBeenCalledOnce();
		// Its timer, late, doesn't check again.
		clock.advance(0);
		expect(fetchFile).toHaveBeenCalledOnce();
	});

	it('checks nothing when asked while the page is hidden', () => {
		const { clock, fetchFile, watch, show } = setUp();
		show(false);
		clock.advance(2 * MINUTE);
		watch.check();
		expect(fetchFile).not.toHaveBeenCalled();
	});

	it('has one check on its way at a time', async () => {
		const { clock, fetchFile, watch, show } = setUp();
		let answer: (json: unknown) => void = () => {};
		fetchFile.mockReturnValueOnce(
			new Promise((resolve) => {
				answer = resolve;
			}),
		);
		clock.advance(MINUTE);
		clock.advance(5 * MINUTE);
		watch.check();
		show(true);
		expect(fetchFile).toHaveBeenCalledOnce();
		answer({ build: OWN });
		await flush();
		// The last one started over a minute ago, so the next one is due at once.
		clock.advance(0);
		expect(fetchFile).toHaveBeenCalledTimes(2);
	});

	it('leaves the next check for the page to show, when it hid during one', async () => {
		const { clock, fetchFile, show } = setUp();
		let answer: (json: unknown) => void = () => {};
		fetchFile.mockReturnValueOnce(
			new Promise((resolve) => {
				answer = resolve;
			}),
		);
		clock.advance(MINUTE);
		show(false);
		answer({ build: OWN });
		await flush();
		expect(clock.pending()).toBe(0);
		clock.advance(MINUTE);
		show(true);
		expect(fetchFile).toHaveBeenCalledTimes(2);
	});

	it('checks now when told to, however recent the last check, and a minute after it next', async () => {
		const { clock, file, fetchFile, watch, told } = setUp();
		watch.checkNow();
		expect(fetchFile).toHaveBeenCalledOnce();
		await flush();
		watch.checkNow();
		expect(fetchFile).toHaveBeenCalledTimes(2);
		file.deployed = { build: OWN + 1 };
		await flush();
		clock.advance(MINUTE - 1);
		expect(fetchFile).toHaveBeenCalledTimes(2);
		clock.advance(1);
		expect(fetchFile).toHaveBeenCalledTimes(3);
		await flush();
		expect(told).toEqual([false, true]);
	});

	it('checks nothing now while a check is on its way, a newer one is out, or the page is hidden', async () => {
		const { fetchFile, watch, show } = setUp();
		let answer: (json: unknown) => void = () => {};
		fetchFile.mockReturnValueOnce(
			new Promise((resolve) => {
				answer = resolve;
			}),
		);
		watch.checkNow();
		watch.checkNow();
		expect(fetchFile).toHaveBeenCalledOnce();
		answer({ build: OWN });
		await flush();
		show(false);
		watch.checkNow();
		expect(fetchFile).toHaveBeenCalledOnce();
		show(true);
		watch.outdated();
		watch.checkNow();
		expect(fetchFile).toHaveBeenCalledOnce();
	});

	it('gives whether a newer version is out once the check it asked for ends', async () => {
		const { file, watch, told } = setUp();
		await expect(watch.checkNow()).resolves.toBe(false);
		file.deployed = { build: OWN + 1 };
		const asked = watch.checkNow();
		// Not before the subscribers hear it: what waits on the answer finds the watch saying so too.
		expect(told).toEqual([false]);
		await expect(asked).resolves.toBe(true);
		expect(told).toEqual([false, true]);
	});

	it('gives the answer of the check on its way, and once a newer one is out, says so at once', async () => {
		const { fetchFile, watch } = setUp();
		let answer: (json: unknown) => void = () => {};
		fetchFile.mockReturnValueOnce(
			new Promise((resolve) => {
				answer = resolve;
			}),
		);
		const first = watch.checkNow();
		const second = watch.checkNow();
		answer({ build: OWN + 1 });
		await expect(Promise.all([first, second])).resolves.toEqual([true, true]);
		await expect(watch.checkNow()).resolves.toBe(true);
		expect(fetchFile).toHaveBeenCalledOnce();
	});

	it('gives what it knows at once while the page is hidden, and no newer one where the file didn’t come', async () => {
		const hidden = setUp();
		hidden.show(false);
		await expect(hidden.watch.checkNow()).resolves.toBe(false);
		expect(hidden.fetchFile).not.toHaveBeenCalled();
		const offline = setUp();
		offline.fetchFile.mockReturnValueOnce(Promise.reject(new TypeError('offline')));
		await expect(offline.watch.checkNow()).resolves.toBe(false);
	});

	it('says at once that a newer version is out when told the app is out of date', () => {
		const { clock, fetchFile, watch, told } = setUp();
		watch.outdated();
		watch.outdated();
		expect(watch.newer).toBe(true);
		expect(told).toEqual([false, true]);
		clock.advance(10 * MINUTE);
		expect(fetchFile).not.toHaveBeenCalled();
	});

	it('stops telling a subscriber that unsubscribed', () => {
		const { watch } = setUp();
		const told: boolean[] = [];
		const unsubscribe = watch.subscribe((newer) => told.push(newer));
		unsubscribe();
		watch.outdated();
		expect(told).toEqual([false]);
	});
});
