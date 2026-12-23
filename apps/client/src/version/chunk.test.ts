// A chunk a place shows, as the place draws it: fetched once asked for, kept once it came, and where
// it didn't, why, once the version watch answers; fetched again after the connection failed, and
// never again once a newer build took it away.
import { describe, expect, it, vi } from 'vitest';
import { createChunk } from './chunk.svelte';

const MODULE = { default: 'the screen' };

/** Lets the promises that settled run on. */
const settled = () => new Promise((resolve) => setTimeout(resolve));

/** A chunk whose fetches and version checks the test answers, one at a time. */
function chunk() {
	const fetches: { come: () => void; fail: () => void }[] = [];
	const checks: ((newer: boolean) => void)[] = [];
	const load = vi.fn(
		() =>
			new Promise<typeof MODULE>((resolve, reject) =>
				fetches.push({
					come: () => resolve(MODULE),
					fail: () => reject(new TypeError('Failed to fetch dynamically imported module')),
				}),
			),
	);
	const checkNow = vi.fn(() => new Promise<boolean>((resolve) => checks.push(resolve)));
	return { place: createChunk(load, { checkNow }), load, fetches, checkNow, checks };
}

describe('a chunk a place shows', () => {
	it('is fetched only once asked for, and once while on its way', async () => {
		const { place, load, fetches, checkNow } = chunk();
		expect(load).not.toHaveBeenCalled();
		place.fetch();
		place.fetch();
		expect(load).toHaveBeenCalledOnce();
		expect(place.module).toBeUndefined();
		expect(place.failed).toBeUndefined();
		fetches[0]!.come();
		await settled();
		expect(place.module).toBe(MODULE);
		expect(place.failed).toBeUndefined();
		expect(checkNow).not.toHaveBeenCalled();
		place.fetch();
		expect(load).toHaveBeenCalledOnce();
	});

	it('says a newer build took it away, once the version watch answers, and is never fetched again', async () => {
		const { place, load, fetches, checks } = chunk();
		place.fetch();
		fetches[0]!.fail();
		await settled();
		// Still on its way, as the place shows it, until the check answers.
		expect(place.failed).toBeUndefined();
		checks[0]!(true);
		await settled();
		expect(place.failed).toBe('outdated');
		expect(place.module).toBeUndefined();
		// As the place opens again, or a "Try again" is pressed: what says so stays.
		place.fetch();
		expect(load).toHaveBeenCalledOnce();
		expect(place.failed).toBe('outdated');
	});

	it('says it couldn’t connect where no newer build is out, and comes as it’s fetched again', async () => {
		const { place, load, fetches, checks } = chunk();
		place.fetch();
		fetches[0]!.fail();
		await settled();
		checks[0]!(false);
		await settled();
		expect(place.failed).toBe('offline');
		place.fetch();
		expect(load).toHaveBeenCalledTimes(2);
		expect(place.failed).toBeUndefined();
		fetches[1]!.come();
		await settled();
		expect(place.module).toBe(MODULE);
		expect(place.failed).toBeUndefined();
	});

	it('settles its fetch once it came, the same one for an ask on its way, and at once once it’s there', async () => {
		const { place, fetches } = chunk();
		let came = false;
		const first = place.fetch().then(() => (came = true));
		const again = place.fetch();
		await settled();
		expect(came).toBe(false);
		fetches[0]!.come();
		await Promise.all([first, again]);
		expect(came).toBe(true);
		expect(place.module).toBe(MODULE);
		await expect(place.fetch()).resolves.toBeUndefined();
	});

	it('settles its fetch where it didn’t come, without rejecting, once the version watch answers', async () => {
		const { place, fetches, checks } = chunk();
		let done = false;
		const fetching = place.fetch().then(() => (done = true));
		fetches[0]!.fail();
		await settled();
		expect(done).toBe(false);
		checks[0]!(false);
		await fetching;
		expect(place.failed).toBe('offline');
	});
});
