import type { Plaza } from '@partydita/plaza';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPlaza, type PlazaLoader, type PlazaState } from './plaza';

const host = {} as HTMLElement;

function fakePlaza(): Plaza & { disposed: number } {
	return {
		disposed: 0,
		stats: () => ({ framesDrawn: 0, fps: 0, refreshRate: 60 }),
		start() {},
		stop() {},
		sitAt() {},
		standUp() {},
		watchNearTable: () => () => {},
		onTableTap: () => () => {},
		onLost: () => () => {},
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

afterEach(() => {
	vi.restoreAllMocks();
});

describe('loadPlaza', () => {
	it('creates the plaza only once the first screen is painted', async () => {
		const paint = later<void>();
		const create = vi.fn(() => Promise.resolve(fakePlaza()));
		loadPlaza(host, { afterPaint: () => paint.promise, create }, () => {});
		await flush();
		expect(create).not.toHaveBeenCalled();
		paint.resolve();
		await flush();
		expect(create).toHaveBeenCalledWith(host);
	});

	it('reports the plaza once it has drawn', async () => {
		const plaza = fakePlaza();
		const states: PlazaState[] = [];
		loadPlaza(
			host,
			{ afterPaint: () => Promise.resolve(), create: () => Promise.resolve(plaza) },
			(state) => states.push(state),
		);
		await flush();
		expect(states).toEqual([{ kind: 'drawn', plaza }]);
	});

	it('reports a failure, without throwing, when the plaza cannot start', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const states: PlazaState[] = [];
		const loader: PlazaLoader = {
			afterPaint: () => Promise.resolve(),
			create: () => Promise.reject(new Error('no WebGL2')),
		};
		loadPlaza(host, loader, (state) => states.push(state));
		await flush();
		expect(states).toEqual([{ kind: 'failed' }]);
	});

	it('disposes of the plaza when stopped', async () => {
		const plaza = fakePlaza();
		const stop = loadPlaza(
			host,
			{ afterPaint: () => Promise.resolve(), create: () => Promise.resolve(plaza) },
			() => {},
		);
		await flush();
		stop();
		stop();
		expect(plaza.disposed).toBe(1);
	});

	it('disposes of a plaza that arrives after it was stopped, and reports nothing', async () => {
		const plaza = fakePlaza();
		const created = later<Plaza>();
		const states: PlazaState[] = [];
		const stop = loadPlaza(
			host,
			{ afterPaint: () => Promise.resolve(), create: () => created.promise },
			(state) => states.push(state),
		);
		await flush();
		stop();
		created.resolve(plaza);
		await flush();
		expect(plaza.disposed).toBe(1);
		expect(states).toEqual([]);
	});

	it('never creates the plaza when stopped before the first screen is painted', async () => {
		const paint = later<void>();
		const create = vi.fn(() => Promise.resolve(fakePlaza()));
		const stop = loadPlaza(host, { afterPaint: () => paint.promise, create }, () => {});
		stop();
		paint.resolve();
		await flush();
		expect(create).not.toHaveBeenCalled();
	});

	it('reports nothing for a failure after it was stopped', async () => {
		const created = later<Plaza>();
		const states: PlazaState[] = [];
		const stop = loadPlaza(
			host,
			{ afterPaint: () => Promise.resolve(), create: () => created.promise },
			(state) => states.push(state),
		);
		await flush();
		stop();
		created.reject(new Error('context lost'));
		await flush();
		expect(states).toEqual([]);
	});
});
