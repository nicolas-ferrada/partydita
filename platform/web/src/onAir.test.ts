import { describe, expect, it, vi } from 'vitest';
import { obsOnAir, type ObsPage } from './onAir';

type StatusCallback = (status: unknown) => void;

/**
 * A page that OBS shows, as its browser source gives it `window.obsstudio`: `answer` answers each
 * `getStatus()`, and `fire` sends one of OBS's events on it. Each call to `getStatus()` is kept with
 * what it was called on.
 */
function obsPage() {
	const target = new EventTarget();
	const asked: { readonly on: unknown; readonly callback: StatusCallback }[] = [];
	const obsstudio = {
		getStatus(this: unknown, callback: StatusCallback) {
			asked.push({ on: this, callback });
		},
	};
	const page: ObsPage = Object.assign(target, { obsstudio });
	return {
		page,
		obsstudio,
		asked,
		answer(status: unknown) {
			for (const { callback } of asked.splice(0)) callback(status);
		},
		fire(type: string) {
			target.dispatchEvent(new Event(type));
		},
	};
}

const RECORDING = { recording: true, recordingPaused: false, streaming: false };

/** Lets pending work run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Waits for the report's chunk to load, which asks OBS for its status as it does. */
const loaded = (obs: ReturnType<typeof obsPage>) =>
	vi.waitFor(() => expect(obs.asked).toHaveLength(1));

describe('obsOnAir', () => {
	it('is unavailable without a page, as where tests run', () => {
		expect(obsOnAir(undefined)).toEqual({ available: false });
	});

	it('is unavailable in a browser that OBS doesn’t show', () => {
		expect(obsOnAir(new EventTarget())).toEqual({ available: false });
	});

	it('is unavailable where OBS gives the page no way to read its status', () => {
		const page = Object.assign(new EventTarget(), { obsstudio: { pluginVersion: '2.24.0' } });
		expect(obsOnAir(page)).toEqual({ available: false });
	});

	it('asks nothing of OBS until the page subscribes', async () => {
		const obs = obsPage();
		obsOnAir(obs.page);
		await settle();
		expect(obs.asked).toHaveLength(0);
	});

	it('loads the report as the page subscribes, which asks OBS on obsstudio and tells what it says', async () => {
		const obs = obsPage();
		const onAir = obsOnAir(obs.page);
		if (!onAir.available) throw new Error('unavailable');
		const told: boolean[] = [];
		onAir.subscribe((on) => told.push(on));
		await loaded(obs);
		expect(obs.asked.map(({ on }) => on)).toEqual([obs.obsstudio]);
		obs.answer(RECORDING);
		obs.fire('obsRecordingStopped');
		expect(told).toEqual([true, false]);
	});

	it('asks OBS once for every subscriber', async () => {
		const obs = obsPage();
		const onAir = obsOnAir(obs.page);
		if (!onAir.available) throw new Error('unavailable');
		const first: boolean[] = [];
		const second: boolean[] = [];
		onAir.subscribe((on) => first.push(on));
		onAir.subscribe((on) => second.push(on));
		await loaded(obs);
		expect(obs.asked).toHaveLength(1);
		obs.answer(RECORDING);
		expect(first).toEqual([true]);
		expect(second).toEqual([true]);
	});

	it('tells nothing to a subscriber that unsubscribed before the report loaded', async () => {
		const obs = obsPage();
		const onAir = obsOnAir(obs.page);
		if (!onAir.available) throw new Error('unavailable');
		const told: boolean[] = [];
		const stop = onAir.subscribe((on) => told.push(on));
		stop();
		await loaded(obs);
		obs.answer(RECORDING);
		expect(told).toEqual([]);
	});

	it('stops telling a subscriber that unsubscribed after', async () => {
		const obs = obsPage();
		const onAir = obsOnAir(obs.page);
		if (!onAir.available) throw new Error('unavailable');
		const told: boolean[] = [];
		const stop = onAir.subscribe((on) => told.push(on));
		await loaded(obs);
		obs.answer(RECORDING);
		stop();
		obs.fire('obsRecordingStopped');
		expect(told).toEqual([true]);
	});
});
