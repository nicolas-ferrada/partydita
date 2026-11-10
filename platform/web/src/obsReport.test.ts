import { describe, expect, it } from 'vitest';
import { obsReport } from './obsReport';

type StatusCallback = (status: unknown) => void;

/**
 * A page that OBS shows: `answer` answers each `getStatus()` with what OBS would, and `fire` sends
 * one of OBS's events, as OBS dispatches them on the window.
 */
function obsPage() {
	const page = new EventTarget();
	const asked: StatusCallback[] = [];
	return {
		page,
		asked,
		getStatus: (callback: StatusCallback) => void asked.push(callback),
		answer(status: unknown) {
			for (const callback of asked.splice(0)) callback(status);
		},
		fire(type: string) {
			page.dispatchEvent(new Event(type));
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

/** A report on `obs`, and everything one subscriber is told. */
function heard(obs: ReturnType<typeof obsPage>): boolean[] {
	const told: boolean[] = [];
	obsReport(obs.page, obs.getStatus).subscribe((on) => told.push(on));
	return told;
}

describe('obsReport', () => {
	it('asks OBS for its status at once, and says what it says once it answers, and nothing before', () => {
		const obs = obsPage();
		const told = heard(obs);
		expect(obs.asked).toHaveLength(1);
		expect(told).toEqual([]);
		obs.answer(status({ recording: true }));
		expect(told).toEqual([true]);
	});

	it('says off when OBS neither streams nor records', () => {
		const obs = obsPage();
		const told = heard(obs);
		obs.answer(status({ streaming: false, recording: false }));
		expect(told).toEqual([false]);
	});

	it('is on air while OBS streams or records, and off once it does neither', () => {
		const obs = obsPage();
		const told = heard(obs);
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
		const told = heard(obs);
		obs.answer(status({ streaming: true, recording: true }));
		obs.fire('obsStreamingStopped');
		obs.fire('obsRecordingStopped');
		expect(told).toEqual([true, false]);
	});

	it('stays on air while a recording is paused', () => {
		const obs = obsPage();
		const told = heard(obs);
		obs.answer({ ...status({ recording: true }), recordingPaused: true });
		obs.fire('obsRecordingPaused');
		expect(told).toEqual([true]);
	});

	it('ignores events before the status answers, which already counts them', () => {
		const obs = obsPage();
		const told = heard(obs);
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
			const told = heard(obs);
			obs.answer(answer);
			obs.fire('obsRecordingStarted');
			obs.fire('obsStreamingStopped');
			expect(told).toEqual([]);
		},
	);

	it('never says anything when asking for the status throws', () => {
		const page = new EventTarget();
		const told: boolean[] = [];
		const report = obsReport(page, () => {
			throw new Error('no status');
		});
		report.subscribe((on) => told.push(on));
		page.dispatchEvent(new Event('obsRecordingStarted'));
		expect(told).toEqual([]);
	});

	it('tells a later subscriber where it stands at once', () => {
		const obs = obsPage();
		const report = obsReport(obs.page, obs.getStatus);
		const first: boolean[] = [];
		report.subscribe((on) => first.push(on));
		obs.answer(status({ streaming: true }));
		const second: boolean[] = [];
		report.subscribe((on) => second.push(on));
		expect(first).toEqual([true]);
		expect(second).toEqual([true]);
	});

	it('stops telling a subscriber that unsubscribed', () => {
		const obs = obsPage();
		const told: boolean[] = [];
		const stop = obsReport(obs.page, obs.getStatus).subscribe((on) => told.push(on));
		obs.answer(status());
		stop();
		obs.fire('obsStreamingStarted');
		expect(told).toEqual([false]);
	});

	it('ignores OBS’s other events', () => {
		const obs = obsPage();
		const told = heard(obs);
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
