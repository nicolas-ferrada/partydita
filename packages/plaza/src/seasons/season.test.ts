import { describe, expect, it, vi } from 'vitest';
import type { Obstacle } from '../nav/grid';
import type { Tier } from '../quality/tiers';
import type { Dress } from './dress';
import { groundOf } from './ground';
import { createSeason, LOOK_EVERY } from './season';
import { SEASONS, type SeasonPiece } from './seasons';

const DEC_20 = new Date(2026, 11, 20, 18).getTime();
const NOV_15 = new Date(2026, 10, 15, 18).getTime();
const NEW_YEARS_EVE = new Date(2026, 11, 31, 22).getTime();
const JAN_7 = new Date(2027, 0, 7, 0, 1).getTime();

/** A dress that remembers what it's asked. */
function fakeDress() {
	const shown: (readonly SeasonPiece[])[] = [];
	const tiers: Tier[] = [];
	const dress: Dress & { disposed: boolean } = {
		disposed: false,
		show: (pieces) => void shown.push(pieces),
		setTier: (tier) => void tiers.push(tier),
		step: vi.fn(),
		settled: () => Promise.resolve(),
		dispose() {
			this.disposed = true;
		},
	};
	return { dress, shown, tiers };
}

function seasonAt(start: number) {
	let time = start;
	const { dress, shown, tiers } = fakeDress();
	let resolve: (made: Dress) => void = () => {};
	const load = vi.fn(
		() =>
			new Promise<Dress>((done) => {
				resolve = done;
			}),
	);
	const grounds: (readonly Obstacle[])[] = [];
	const settle = vi.fn();
	const season = createSeason({
		now: () => time,
		setGround: (ground) => void grounds.push(ground),
		load,
		settle,
	});
	return {
		season,
		dress,
		shown,
		tiers,
		load,
		grounds,
		settle,
		loaded: async () => {
			resolve(dress);
			await Promise.resolve();
			await Promise.resolve();
		},
		setTime: (next: number) => {
			time = next;
		},
	};
}

/** Lets the promises already settled run what they chain. */
async function flush(): Promise<void> {
	for (let i = 0; i < 5; i++) await Promise.resolve();
}

const kinds = (pieces: readonly SeasonPiece[] | undefined): string[] =>
	pieces?.map(({ piece }) => piece.kind) ?? [];

describe('createSeason', () => {
	it('takes the ground of the pieces the day asks for from the start', () => {
		const holidays = SEASONS[0]?.pieces ?? [];
		expect(seasonAt(DEC_20).season.ground()).toEqual(
			groundOf(holidays.filter((piece) => piece.during === undefined)),
		);
		expect(seasonAt(NOV_15).season.ground()).toEqual([]);
	});

	it('loads nothing before it starts, nor on a day without a season', () => {
		const december = seasonAt(DEC_20);
		december.season.step(LOOK_EVERY, LOOK_EVERY);
		expect(december.load).not.toHaveBeenCalled();
		const november = seasonAt(NOV_15);
		november.season.start();
		expect(november.load).not.toHaveBeenCalled();
	});

	it('loads the pieces once it starts, and puts on those the day asks for, at the tier', async () => {
		const { season, load, loaded, shown, tiers, settle } = seasonAt(DEC_20);
		season.setTier('low');
		season.start();
		season.start();
		expect(load).toHaveBeenCalledTimes(1);
		await loaded();
		expect(tiers).toEqual(['low']);
		expect(kinds(shown.at(-1))).toEqual(['tree', 'gifts', 'lights', 'lights']);
		expect(settle).toHaveBeenCalled();
		season.setTier('high');
		expect(tiers).toEqual(['low', 'high']);
	});

	it('looks at the clock again every so often, and dresses for what it says', async () => {
		const { season, loaded, shown, grounds, setTime } = seasonAt(DEC_20);
		season.start();
		await loaded();
		setTime(NEW_YEARS_EVE);
		season.step(LOOK_EVERY / 2, 1);
		expect(shown).toHaveLength(1);
		season.step(LOOK_EVERY / 2, 2);
		expect(kinds(shown.at(-1))).toContain('fireworks');
		// The fireworks take no ground, so the ground stays.
		expect(grounds).toHaveLength(1);
		setTime(JAN_7);
		season.step(LOOK_EVERY, 3);
		expect(shown.at(-1)).toEqual([]);
		expect(grounds.at(-1)).toEqual([]);
	});

	it('says nothing again while the dressing stays the same', async () => {
		const { season, loaded, shown, grounds } = seasonAt(DEC_20);
		season.start();
		await loaded();
		season.step(LOOK_EVERY, 1);
		season.step(LOOK_EVERY, 2);
		expect(shown).toHaveLength(1);
		expect(grounds).toHaveLength(0);
	});

	it('loads once the season comes, when the plaza started without one', async () => {
		const { season, load, loaded, shown, grounds, setTime } = seasonAt(NOV_15);
		season.start();
		setTime(DEC_20);
		season.step(LOOK_EVERY, 1);
		expect(load).toHaveBeenCalledTimes(1);
		expect(grounds.at(-1)?.length).toBe(2);
		await loaded();
		expect(kinds(shown.at(-1))).toContain('tree');
	});

	it('moves the pieces on each frame', async () => {
		const { season, loaded, dress } = seasonAt(DEC_20);
		season.start();
		await loaded();
		season.step(0.016, 1.5);
		expect(dress.step).toHaveBeenCalledWith(0.016, 1.5);
	});

	it('lets the pieces go when the plaza goes, even those that load afterwards', async () => {
		const first = seasonAt(DEC_20);
		first.season.start();
		await first.loaded();
		first.season.dispose();
		expect(first.dress.disposed).toBe(true);

		const late = seasonAt(DEC_20);
		late.season.start();
		late.season.dispose();
		await late.loaded();
		expect(late.dress.disposed).toBe(true);
		expect(late.shown).toHaveLength(0);
	});

	it('is ready once the pieces it shows as it starts are built, and not before', async () => {
		let built = (): void => {};
		const { dress } = fakeDress();
		const building: Dress = {
			...dress,
			settled: () =>
				new Promise<void>((done) => {
					built = done;
				}),
		};
		const season = createSeason({
			now: () => DEC_20,
			setGround: () => {},
			load: () => Promise.resolve(building),
			settle: () => {},
		});
		let ready = false;
		season.start();
		void season.ready().then(() => {
			ready = true;
		});
		await flush();
		expect(ready).toBe(false);
		built();
		await flush();
		expect(ready).toBe(true);
	});

	it('is ready at once before it starts, on a day without a season, and once its pieces fail', async () => {
		await expect(seasonAt(DEC_20).season.ready()).resolves.toBeUndefined();
		const november = seasonAt(NOV_15);
		november.season.start();
		await expect(november.season.ready()).resolves.toBeUndefined();
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const failing = createSeason({
			now: () => DEC_20,
			setGround: () => {},
			load: () => Promise.reject(new Error('offline')),
			settle: () => {},
		});
		failing.start();
		await expect(failing.ready()).resolves.toBeUndefined();
		warn.mockRestore();
	});

	it('clears the ground and stops trying when the pieces fail to load', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const grounds: (readonly Obstacle[])[] = [];
		const load = vi.fn(() => Promise.reject(new Error('offline')));
		let time = DEC_20;
		const season = createSeason({
			now: () => time,
			setGround: (ground) => void grounds.push(ground),
			load,
			settle: () => {},
		});
		season.start();
		await Promise.resolve();
		await Promise.resolve();
		expect(grounds).toEqual([[]]);
		expect(season.ground()).toEqual([]);
		time = NEW_YEARS_EVE;
		season.step(LOOK_EVERY, 1);
		expect(load).toHaveBeenCalledTimes(1);
		expect(grounds).toHaveLength(1);
		warn.mockRestore();
	});
});
