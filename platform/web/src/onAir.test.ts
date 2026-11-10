import { describe, expect, it } from 'vitest';
import { obsOnAir, type ObsPage } from './onAir';

type StatusCallback = (status: unknown) => void;

/**
 * A page that OBS shows, as its browser source gives it `window.obsstudio`: `answer` answers each
 * `getStatus()` with what OBS would, and `fire` sends one of OBS's events, as OBS dispatches them
 * on the window.
 */
function obsPage() {
	const target = new EventTarget();
	const asked: StatusCallback[] = [];
	const page: ObsPage = Object.assign(target, {
		obsstudio: {
			getStatus(callback: StatusCallback) {
				asked.push(callback);
			},
		},
	});
	return {
		page,
		asked,
		answer(status: unknown) {
			for (const callback of asked.splice(0)) callback(status);
		},
		fire(type: string) {
			target.dispatchEvent(new Event(type));
		},
	};
}

/** What OBS's `getStatus()` answers, every output off unless named. */
const status = (on: { streaming?: boolean; recording?: boolean } = {}) => ({
	recording: false,
	recordingPaused: false,
	streaming: false,
	replaybuffer: false,
	virtualcam: false,
	...on,
});

/** Subscribes, keeping everything it's told. */
function heard(onAir: ReturnType<typeof obsOnAir>): boolean[] {
	if (!onAir.available) throw new Error('unavailable');
	const told: boolean[] = [];
	onAir.subscribe((on) => told.push(on));
	return told;
}

describe("OBS's on-air report", () => {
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

	it('asks nothing of OBS until the page subscribes', () => {
		const obs = obsPage();
		obsOnAir(obs.page);
		expect(obs.asked).toHaveLength(0);
	});

	it('says what the status says once OBS answers, and nothing before', () => {
		const obs = obsPage();
		const told = heard(obsOnAir(obs.page));
		expect(obs.asked).toHaveLength(1);
		expect(told).toEqual([]);
		obs.answer(status({ recording: true }));
		expect(told).toEqual([true]);
	});

	it('says off when OBS neither streams nor records', () => {
		const obs = obsPage();
		const told = heard(obsOnAir(obs.page));
		obs.answer(status({ streaming: false, recording: false }));
		expect(told).toEqual([false]);
	});

	it('is on air while OBS streams or records, and off once it does neither', () => {
		const obs = obsPage();
		const told = heard(obsOnAir(obs.page));
		obs.answer(status());
		obs.fire('obsRecordingStarted');
		obs.fire('obsStreamingStarted');
		obs.fire('obsRecordingStopped');
		obs.fire('obsStreamingStopped');
		obs.fire('obsStreamingStarted');
		expect(told).toEqual([false, true, false, true]);
	});

	it('takes a status that streams and records, and stops only with both', () => {
		const obs = obsPage();
		const told = heard(obsOnAir(obs.page));
		obs.answer(status({ streaming: true, recording: true }));
		obs.fire('obsStreamingStopped');
		obs.fire('obsRecordingStopped');
		expect(told).toEqual([true, false]);
	});

	it('stays on air while a recording is paused', () => {
		const obs = obsPage();
		const told = heard(obsOnAir(obs.page));
		obs.answer({ ...status({ recording: true }), recordingPaused: true });
		obs.fire('obsRecordingPaused');
		expect(told).toEqual([true]);
	});

	it('ignores events before the status answers, which already counts them', () => {
		const obs = obsPage();
		const told = heard(obsOnAir(obs.page));
		obs.fire('obsRecordingStarted');
		expect(told).toEqual([]);
		obs.answer(status({ recording: true }));
		expect(told).toEqual([true]);
	});

	// OBS answers null where the source's page permissions don't let it read OBS's status.
	it.each([null, undefined, 'streaming', { streaming: 'yes', recording: false }])(
		'never says anything, events included, when the status answers %j',
		(answer) => {
			const obs = obsPage();
			const told = heard(obsOnAir(obs.page));
			obs.answer(answer);
			obs.fire('obsRecordingStarted');
			obs.fire('obsStreamingStopped');
			expect(told).toEqual([]);
		},
	);

	it('never says anything when asking for the status throws', () => {
		const page = Object.assign(new EventTarget(), {
			obsstudio: {
				getStatus() {
					throw new Error('no status');
				},
			},
		});
		const onAir = obsOnAir(page);
		const told = heard(onAir);
		page.dispatchEvent(new Event('obsRecordingStarted'));
		expect(told).toEqual([]);
	});

	it('asks OBS once, and tells a later subscriber where it stands at once', () => {
		const obs = obsPage();
		const onAir = obsOnAir(obs.page);
		const first = heard(onAir);
		obs.answer(status({ streaming: true }));
		const second = heard(onAir);
		expect(obs.asked).toHaveLength(0);
		expect(first).toEqual([true]);
		expect(second).toEqual([true]);
	});

	it('stops telling a subscriber that unsubscribed', () => {
		const obs = obsPage();
		const onAir = obsOnAir(obs.page);
		if (!onAir.available) throw new Error('unavailable');
		const told: boolean[] = [];
		const stop = onAir.subscribe((on) => told.push(on));
		obs.answer(status());
		stop();
		obs.fire('obsStreamingStarted');
		expect(told).toEqual([false]);
	});

	it('ignores OBS’s other events', () => {
		const obs = obsPage();
		const told = heard(obsOnAir(obs.page));
		obs.answer(status());
		for (const type of [
			'obsStreamingStarting',
			'obsRecordingStarting',
			'obsReplaybufferStarted',
			'obsVirtualcamStarted',
			'obsSceneChanged',
			'obsSourceVisibleChanged',
		]) {
			obs.fire(type);
		}
		expect(told).toEqual([false]);
	});
});
