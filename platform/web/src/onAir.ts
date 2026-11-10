// Whether a page that OBS shows is on air, as OBS tells its browser source's page through
// `window.obsstudio`: while OBS streams or records.
import { UNAVAILABLE, type Capability, type OnAir } from '@partydita/core';

/** The part of `window.obsstudio` the report reads: `getStatus()`, which answers through a callback. */
interface ObsStudio {
	readonly getStatus?: unknown;
}

/** The page, as OBS's browser source gives it `obsstudio` and dispatches its events on it. */
export type ObsPage = EventTarget & { readonly obsstudio?: object | null };

type GetStatus = (this: ObsStudio, answer: (status: unknown) => void) => void;

/** What OBS's outputs that put the page on air are doing. */
interface Outputs {
	readonly streaming: boolean;
	readonly recording: boolean;
}

/**
 * The events that start and stop each output, as OBS dispatches them on the window. OBS's others,
 * as an output starting but not yet started, a scene changing or the replay buffer, change nothing.
 */
const EVENTS: Readonly<Record<string, Partial<Outputs>>> = {
	obsStreamingStarted: { streaming: true },
	obsStreamingStopped: { streaming: false },
	obsRecordingStarted: { recording: true },
	obsRecordingStopped: { recording: false },
};

/**
 * The outputs in what `getStatus()` answers, or undefined for anything else. OBS answers null where
 * the source's page permissions don't let it read OBS's status.
 */
function outputsOf(status: unknown): Outputs | undefined {
	if (typeof status !== 'object' || status === null) return undefined;
	const { streaming, recording } = status as Record<string, unknown>;
	return typeof streaming === 'boolean' && typeof recording === 'boolean'
		? { streaming, recording }
		: undefined;
}

/**
 * Where OBS shows the page, whether it's on air: from `getStatus()`, asked once the page first
 * subscribes, and then from OBS's events. A paused recording still records. Events that come
 * before the status answers change nothing: OBS sends both in order, so the status already counts
 * them. Where the status can't be read, it never says anything, events included, since the
 * streamer didn't let the page read OBS. Unavailable in a browser that OBS doesn't show, and in an
 * OBS whose `obsstudio` has no `getStatus()`.
 */
export function obsOnAir(page: ObsPage | undefined): Capability<OnAir> {
	const studio: ObsStudio | null | undefined = page?.obsstudio;
	const getStatus = studio?.getStatus;
	if (page === undefined || !studio || typeof getStatus !== 'function') return UNAVAILABLE;
	const runs = new Set<(on: boolean) => void>();
	let outputs: Outputs | undefined;
	let asked = false;

	const onAirNow = (): boolean => outputs !== undefined && (outputs.streaming || outputs.recording);

	const take = (next: Outputs): void => {
		const known = outputs !== undefined;
		const was = onAirNow();
		outputs = next;
		if (known && onAirNow() === was) return;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(onAirNow());
	};

	const ask = (): void => {
		asked = true;
		for (const [type, change] of Object.entries(EVENTS)) {
			page.addEventListener(type, () => {
				if (outputs !== undefined) take({ ...outputs, ...change });
			});
		}
		try {
			// Called on `obsstudio`, as OBS's own examples call it.
			(getStatus as GetStatus).call(studio, (status) => {
				const read = outputsOf(status);
				if (read !== undefined) take(read);
			});
		} catch {
			// Nothing to do: the page never knows, and says nothing, as without the permission.
		}
	};

	return {
		available: true,
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (on: boolean): void => run(on);
			runs.add(entry);
			if (!asked) ask();
			else if (outputs !== undefined) entry(onAirNow());
			return () => {
				runs.delete(entry);
			};
		},
	};
}
