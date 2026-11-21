import type { Plaza } from '@partydita/plaza';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPlaza, type PlazaLoader, type PlazaState } from './plaza';

const host = {} as HTMLElement;

/** A plaza that counts its disposals, and whose context the test can lose for good. */
function fakePlaza(): Plaza & { disposed: number; watchers: number; lose(): void } {
	const lost = new Set<() => void>();
	let gone = false;
	return {
		disposed: 0,
		get watchers() {
			return lost.size;
		},
		lose() {
			gone = true;
			for (const listener of [...lost]) listener();
		},
		software: false,
		stats: () => ({ framesDrawn: 0, fps: 0, refreshRate: 60, tier: 'high', pixelRatio: 2 }),
		start() {},
		stop() {},
		sitAt() {},
		setStripShape() {},
		setStripFoot() {},
		setStripTop() {},
		seatsFromLeft: () => [],
		standUp() {},
		frameTable() {},
		changeSeat() {},
		onWalk: () => () => {},
		setPlayer() {},
		setMember() {},
		setOrder() {},
		moveMember() {},
		removeMember() {},
		setCues() {},
		react() {},
		stunt: () => () => {},
		endReactions() {},
		gesture() {},
		say() {},
		closeUp() {},
		watchNearTable: () => () => {},
		onTableTap: () => () => {},
		onLost(listener) {
			if (gone) {
				listener();
				return () => {};
			}
			const entry = (): void => listener();
			lost.add(entry);
			return () => void lost.delete(entry);
		},
		setQuality() {},
		capTier() {},
		onTooSlow: () => () => {},
		setWalking() {},
		setTopInset() {},
		setBottomInset() {},
		setLeftInset() {},
		setInterfaceScale() {},
		lookAtPlayer() {},
		setPinata() {},
		watchNearPinata: () => () => {},
		onPinataTap: () => () => {},
		entrance: () => false,
		dress() {},
		rollBall() {},
		onKick: () => () => {},
		dispose() {
			this.disposed++;
		},
	};
}

/** A promise with its settling functions, to settle when the test says so. */
function later<T>() {
	let resolve!: (value: T) => void;
	let reject!: (error: unknown) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

/** Lets every settled promise run its callbacks. */
const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** A loader on a device that can draw, painted at once, that creates `plaza`. */
function loaderOf(plaza: Plaza | Promise<Plaza>): PlazaLoader {
	return {
		afterPaint: () => Promise.resolve(),
		canDraw: () => true,
		create: () => Promise.resolve(plaza),
	};
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe('loadPlaza', () => {
	it('creates the plaza only once the first screen is painted', async () => {
		const paint = later<void>();
		const canDraw = vi.fn(() => true);
		const create = vi.fn(() => Promise.resolve(fakePlaza()));
		loadPlaza(host, { afterPaint: () => paint.promise, canDraw, create }, 'auto', () => {});
		await flush();
		expect(canDraw).not.toHaveBeenCalled();
		expect(create).not.toHaveBeenCalled();
		paint.resolve();
		await flush();
		expect(create).toHaveBeenCalledWith(host, 'auto');
	});

	it('creates the plaza at the quality asked', async () => {
		const create = vi.fn(() => Promise.resolve(fakePlaza()));
		loadPlaza(
			host,
			{ afterPaint: () => Promise.resolve(), canDraw: () => true, create },
			'low',
			() => {},
		);
		await flush();
		expect(create).toHaveBeenCalledWith(host, 'low');
	});

	it('reports the plaza once it has drawn', async () => {
		const plaza = fakePlaza();
		const states: PlazaState[] = [];
		loadPlaza(host, loaderOf(plaza), 'auto', (state) => states.push(state));
		await flush();
		expect(states).toEqual([{ kind: 'drawn', plaza }]);
	});

	it('shows the 2D plaza, never fetching the 3D one, on a device that can’t draw it', async () => {
		const create = vi.fn(() => Promise.resolve(fakePlaza()));
		const states: PlazaState[] = [];
		loadPlaza(
			host,
			{ afterPaint: () => Promise.resolve(), canDraw: () => false, create },
			'auto',
			(state) => states.push(state),
		);
		await flush();
		expect(states).toEqual([{ kind: '2d' }]);
		expect(create).not.toHaveBeenCalled();
	});

	it('shows the 2D plaza, without throwing, when the plaza cannot start', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const states: PlazaState[] = [];
		const loader: PlazaLoader = {
			afterPaint: () => Promise.resolve(),
			canDraw: () => true,
			create: () => Promise.reject(new Error('the scene failed to build')),
		};
		loadPlaza(host, loader, 'auto', (state) => states.push(state));
		await flush();
		expect(states).toEqual([{ kind: '2d' }]);
	});

	it('shows the 2D plaza when the context is lost for good, and then disposes of the plaza', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const plaza = fakePlaza();
		const seen: string[] = [];
		loadPlaza(host, loaderOf(plaza), 'auto', (state) =>
			seen.push(`${state.kind} with ${plaza.disposed} disposed`),
		);
		await flush();
		plaza.lose();
		expect(seen).toEqual(['drawn with 0 disposed', '2d with 0 disposed']);
		expect(plaza.disposed).toBe(1);
		expect(plaza.watchers).toBe(0);
	});

	it('shows the 2D plaza after a plaza that was lost for good by the time it drew', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const plaza = fakePlaza();
		plaza.lose();
		const states: PlazaState[] = [];
		loadPlaza(host, loaderOf(plaza), 'auto', (state) => states.push(state));
		await flush();
		expect(states).toEqual([{ kind: 'drawn', plaza }, { kind: '2d' }]);
		expect(plaza.disposed).toBe(1);
	});

	it('disposes of the plaza when stopped, and stops watching its context', async () => {
		const plaza = fakePlaza();
		const states: PlazaState[] = [];
		const stop = loadPlaza(host, loaderOf(plaza), 'auto', (state) => states.push(state));
		await flush();
		stop();
		stop();
		expect(plaza.disposed).toBe(1);
		expect(plaza.watchers).toBe(0);
		expect(states).toEqual([{ kind: 'drawn', plaza }]);
	});

	it('disposes of a plaza that arrives after it was stopped, and reports nothing', async () => {
		const plaza = fakePlaza();
		const created = later<Plaza>();
		const states: PlazaState[] = [];
		const stop = loadPlaza(host, loaderOf(created.promise), 'auto', (state) => states.push(state));
		await flush();
		stop();
		created.resolve(plaza);
		await flush();
		expect(plaza.disposed).toBe(1);
		expect(states).toEqual([]);
	});

	it('never asks or creates when stopped before the first screen is painted', async () => {
		const paint = later<void>();
		const canDraw = vi.fn(() => true);
		const create = vi.fn(() => Promise.resolve(fakePlaza()));
		const states: PlazaState[] = [];
		const stop = loadPlaza(
			host,
			{ afterPaint: () => paint.promise, canDraw, create },
			'auto',
			(state) => states.push(state),
		);
		stop();
		paint.resolve();
		await flush();
		expect(canDraw).not.toHaveBeenCalled();
		expect(create).not.toHaveBeenCalled();
		expect(states).toEqual([]);
	});

	it('reports nothing for a failure after it was stopped', async () => {
		const created = later<Plaza>();
		const states: PlazaState[] = [];
		const stop = loadPlaza(host, loaderOf(created.promise), 'auto', (state) => states.push(state));
		await flush();
		stop();
		created.reject(new Error('context lost'));
		await flush();
		expect(states).toEqual([]);
	});
});
