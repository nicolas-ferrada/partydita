// Whether OBS streams or records, as OBS tells the page it shows through `window.obsstudio`: a
// chunk of its own, which only the stream page loads.
import type { OnAir } from '@partydita/core';

/** `obsstudio.getStatus`, which answers through a callback. */
export type GetStatus = (answer: (status: unknown) => void) => void;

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
 * Whether the page OBS shows is on air: from `getStatus()`, asked at once, and then from OBS's
 * events on `page`. A paused recording still records. Events that come before the status answers
 * change nothing: OBS sends both in order, so the status already counts them. Where the status
 * can't be read, it never says anything, events included, since the streamer didn't let the page
 * read OBS.
 */
export function obsReport(page: EventTarget, getStatus: GetStatus): OnAir {
	const runs = new Set<(on: boolean) => void>();
	let outputs: Outputs | undefined;

	const onAirNow = (): boolean => outputs !== undefined && (outputs.streaming || outputs.recording);

	const take = (next: Outputs): void => {
		const known = outputs !== undefined;
		const was = onAirNow();
		outputs = next;
		if (known && onAirNow() === was) return;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(onAirNow());
	};

	for (const [type, change] of Object.entries(EVENTS)) {
		page.addEventListener(type, () => {
			if (outputs !== undefined) take({ ...outputs, ...change });
		});
	}
	try {
		getStatus((status) => {
			const read = outputsOf(status);
			if (read !== undefined) take(read);
		});
	} catch {
		// Nothing to do: the page never knows, and says nothing, as without the permission.
	}

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (on: boolean): void => run(on);
			runs.add(entry);
			if (outputs !== undefined) entry(onAirNow());
			return () => {
				runs.delete(entry);
			};
		},
	};
}
