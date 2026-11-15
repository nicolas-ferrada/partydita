import { describe, expect, it, vi } from 'vitest';
import type { Dressing, Mood } from './dressing';
import { PLAIN } from './dressing';
import { createDresser, type Built, type DressingTier } from './dresser';

const DUSK: Mood = { light: 0.5, night: 0.8 };
const WHOLE: DressingTier = { dressing: 'whole', outlines: true };
const FEW: DressingTier = { dressing: 'few', outlines: false };

interface FakeBuilt extends Built {
	readonly id: string;
}

/** A promise settled by hand. */
function deferred<T>() {
	let resolve: (value: T) => void = () => {};
	let reject: (error: unknown) => void = () => {};
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

/** Lets every settled promise run on. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A dresser over fakes, its dressings loaded when the test says. */
function setUp({ reducedMotion = false, slowBuilds = false } = {}) {
	const loads = new Map<string, ReturnType<typeof deferred<Dressing>>>();
	const builds = new Map<string, () => void>();
	const shown: string[] = [];
	const dropped: string[] = [];
	const fits: [string, DressingTier][] = [];
	const plain: boolean[] = [];
	const moods: Mood[] = [];
	const ticks: string[] = [];
	const warn = vi.fn();
	const dresser = createDresser<string, FakeBuilt>({
		load: (id) => {
			const load = deferred<Dressing>();
			loads.set(id, load);
			return load.promise;
		},
		build: (dressing) => {
			const id = String((dressing as unknown as { id: string }).id);
			const built: FakeBuilt = {
				id,
				mood: dressing.mood ?? PLAIN,
				tickers: [() => ticks.push(id)],
			};
			if (!slowBuilds) return Promise.resolve(built);
			const build = deferred<FakeBuilt>();
			builds.set(id, () => build.resolve(built));
			return build.promise;
		},
		show: (built) => shown.push(built.id),
		drop: (built) => dropped.push(built.id),
		fit: (built, tier) => fits.push([built.id, tier]),
		showPlain: (on) => plain.push(on),
		setMood: (mood) => moods.push(mood),
		tier: WHOLE,
		reducedMotion,
		warn,
	});
	/** Settles the load of `id` with a dressing of that name, in `mood`. */
	const arrive = async (id: string, mood?: Mood) => {
		const dressing = { id, props: [], ...(mood ? { mood } : {}) } as unknown as Dressing;
		loads.get(id)?.resolve(dressing);
		await settle();
	};
	/** Settles the build of `id`, with slow builds. */
	const built = async (id: string) => {
		builds.get(id)?.();
		await settle();
	};
	return { dresser, loads, shown, dropped, fits, plain, moods, ticks, warn, arrive, built };
}

describe('createDresser', () => {
	it('puts a dressing on once it has loaded and is built, in place of the plain table', async () => {
		const { dresser, shown, plain, fits, arrive } = setUp();
		dresser.dress('dusk');
		expect(shown).toEqual([]);
		await arrive('dusk', DUSK);
		expect(shown).toEqual(['dusk']);
		expect(plain).toEqual([false]);
		expect(fits).toEqual([['dusk', WHOLE]]);
	});

	it('takes it off for the plain table, and frees it', async () => {
		const { dresser, dropped, plain, arrive } = setUp();
		dresser.dress('dusk');
		await arrive('dusk');
		dresser.dress(null);
		expect(dropped).toEqual(['dusk']);
		expect(plain).toEqual([false, true]);
	});

	it('keeps the one on until the next is ready, then swaps them', async () => {
		const { dresser, shown, dropped, plain, arrive } = setUp();
		dresser.dress('dusk');
		await arrive('dusk');
		dresser.dress('felt');
		await settle();
		expect(dropped).toEqual([]);
		await arrive('felt');
		expect(shown).toEqual(['dusk', 'felt']);
		expect(dropped).toEqual(['dusk']);
		expect(plain).toEqual([false, false]);
	});

	it('drops unseen a dressing that comes after another was asked for', async () => {
		const { dresser, shown, dropped, loads, arrive } = setUp();
		dresser.dress('dusk');
		dresser.dress('felt');
		await arrive('felt');
		await arrive('dusk');
		expect(shown).toEqual(['felt']);
		// Never built: its load came too late to be.
		expect(dropped).toEqual([]);
		expect(loads.has('dusk')).toBe(true);
	});

	it('frees a dressing whose build ends after another was asked for, never showing it', async () => {
		const { dresser, shown, dropped, arrive, built } = setUp({ slowBuilds: true });
		dresser.dress('dusk');
		await arrive('dusk');
		dresser.dress('felt');
		await built('dusk');
		expect(dropped).toEqual(['dusk']);
		await arrive('felt');
		await built('felt');
		expect(shown).toEqual(['felt']);
	});

	it('drops a dressing built after the table went back to plain', async () => {
		const { dresser, shown, arrive } = setUp();
		dresser.dress('dusk');
		dresser.dress(null);
		await arrive('dusk');
		expect(shown).toEqual([]);
	});

	it('asks for nothing again for the dressing it has, or is putting on', async () => {
		const { dresser, loads, shown, arrive } = setUp();
		dresser.dress('dusk');
		const first = loads.get('dusk');
		dresser.dress('dusk');
		expect(loads.get('dusk')).toBe(first);
		await arrive('dusk');
		dresser.dress('dusk');
		expect(shown).toEqual(['dusk']);
	});

	it("goes back to the plain table when a dressing can't load, and the same ask tries again", async () => {
		const { dresser, loads, plain, warn, shown, arrive } = setUp();
		dresser.dress('felt');
		await arrive('felt');
		dresser.dress('dusk');
		loads.get('dusk')?.reject(new Error('offline'));
		await settle();
		expect(warn).toHaveBeenCalledTimes(1);
		expect(plain.at(-1)).toBe(true);
		dresser.dress('dusk');
		await arrive('dusk');
		expect(shown).toEqual(['felt', 'dusk']);
	});

	it("eases the mood to the dressing's and back, and plays what moves in it", async () => {
		const { dresser, moods, ticks, arrive } = setUp();
		dresser.dress('dusk');
		await arrive('dusk', DUSK);
		dresser.step(1 / 30, 0);
		expect(ticks).toEqual(['dusk']);
		const first = moods.at(-1);
		expect(first?.light).toBeLessThan(1);
		expect(first?.light).toBeGreaterThan(DUSK.light);
		for (let i = 0; i < 60; i++) dresser.step(1 / 30, 0);
		expect(moods.at(-1)).toEqual(DUSK);
		const count = moods.length;
		dresser.step(1 / 30, 0);
		// Once there, it no longer touches the light.
		expect(moods.length).toBe(count);
		dresser.dress(null);
		for (let i = 0; i < 60; i++) dresser.step(1 / 30, 0);
		expect(moods.at(-1)).toEqual(PLAIN);
		expect(ticks).toHaveLength(62);
	});

	it('changes the mood at once with less motion', async () => {
		const { dresser, moods, arrive } = setUp({ reducedMotion: true });
		dresser.dress('dusk');
		await arrive('dusk', DUSK);
		dresser.step(1 / 30, 0);
		expect(moods).toEqual([DUSK]);
	});

	it('draws what it has on as each tier says, and the next one as the last tier said', async () => {
		const { dresser, fits, arrive } = setUp();
		dresser.fit(FEW);
		dresser.dress('dusk');
		await arrive('dusk');
		dresser.fit(WHOLE);
		expect(fits).toEqual([
			['dusk', FEW],
			['dusk', WHOLE],
		]);
	});

	it('frees what it has on as it goes, and whatever is built after', async () => {
		const { dresser, dropped, shown, arrive } = setUp();
		dresser.dress('dusk');
		await arrive('dusk');
		dresser.dress('felt');
		dresser.dispose();
		expect(dropped).toEqual(['dusk']);
		await arrive('felt');
		expect(shown).toEqual(['dusk']);
		dresser.dress('papers');
		expect(dropped).toEqual(['dusk']);
	});
});
