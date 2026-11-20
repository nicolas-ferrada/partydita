import { UNAVAILABLE, type Platform } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { createPlayTip } from './playTip';
import type { View, ViewState } from './views';

/** A device's storage the test reads. */
function memory(kept: Record<string, string> = {}): Platform['storage'] {
	return {
		available: true,
		get: (key) => kept[key],
		set: (key, value) => {
			kept[key] = value;
			return true;
		},
	};
}

/** Views the test moves between the plaza and the table. */
function fakeViews() {
	let state: ViewState = { view: { kind: 'plaza' } };
	const runs = new Set<(state: ViewState) => void>();
	return {
		views: {
			subscribe(run: (state: ViewState) => void) {
				runs.add(run);
				run(state);
				return () => void runs.delete(run);
			},
		},
		go(view: View) {
			state = { view };
			for (const run of [...runs]) run(state);
		},
	};
}

const TABLE: View = { kind: 'table', table: 'games', plazaHidden: false, audience: false };

describe('createPlayTip', () => {
	it('shows until the player first sits, and never again on the device', () => {
		const kept: Record<string, string> = {};
		const { views, go } = fakeViews();
		const tip = createPlayTip(memory(kept), views);
		const seen: boolean[] = [];
		tip.subscribe((shows) => seen.push(shows));
		go({ kind: 'plaza' });
		expect(tip.shows).toBe(true);
		go(TABLE);
		go({ kind: 'plaza' });
		expect(tip.shows).toBe(false);
		expect(seen).toEqual([true, false]);
		// The next page on the device.
		expect(createPlayTip(memory(kept), fakeViews().views).shows).toBe(false);
	});

	it('goes however the player sits, watching from the audience too', () => {
		const { views, go } = fakeViews();
		const tip = createPlayTip(memory(), views);
		go({ ...TABLE, audience: true });
		expect(tip.shows).toBe(false);
	});

	it('shows until the player sits on a device that remembers nothing, for as long as the page', () => {
		const { views, go } = fakeViews();
		const tip = createPlayTip(UNAVAILABLE, views);
		expect(tip.shows).toBe(true);
		go(TABLE);
		expect(tip.shows).toBe(false);
	});

	it('goes for good on the device as the player closes it, as sitting does', () => {
		const kept: Record<string, string> = {};
		const { views, go } = fakeViews();
		const tip = createPlayTip(memory(kept), views);
		const seen: boolean[] = [];
		tip.subscribe((shows) => seen.push(shows));
		tip.close();
		tip.close();
		go(TABLE);
		expect(tip.shows).toBe(false);
		expect(seen).toEqual([true, false]);
		// The next page on the device.
		expect(createPlayTip(memory(kept), fakeViews().views).shows).toBe(false);
	});

	it('goes as the player closes it on a device that remembers nothing, for as long as the page', () => {
		const tip = createPlayTip(UNAVAILABLE, fakeViews().views);
		tip.close();
		expect(tip.shows).toBe(false);
		expect(createPlayTip(UNAVAILABLE, fakeViews().views).shows).toBe(true);
	});
});
