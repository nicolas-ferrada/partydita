// Whether a page that OBS shows is on air, as OBS tells its browser source's page through
// `window.obsstudio`: while OBS streams or records.
import { UNAVAILABLE, type Capability, type OnAir } from '@partydita/core';
import type { GetStatus } from './obsReport';

/** The page, as OBS's browser source gives it `obsstudio` and dispatches its events on it. */
export type ObsPage = EventTarget & { readonly obsstudio?: object | null };

/**
 * Where OBS shows the page, with `obsstudio.getStatus()`, whether it's on air (`obsReport`), which
 * loads as the page first subscribes: a chunk of its own, since only the stream page does, and the
 * entry, which creates the platform, doesn't carry it. Unavailable in a browser that OBS doesn't
 * show, and in an OBS whose `obsstudio` has no `getStatus()`.
 */
export function obsOnAir(page: ObsPage | undefined): Capability<OnAir> {
	const studio: { readonly getStatus?: unknown } | null | undefined = page?.obsstudio;
	const getStatus = studio?.getStatus;
	if (page === undefined || typeof getStatus !== 'function') return UNAVAILABLE;
	let report: Promise<OnAir> | undefined;
	return {
		available: true,
		subscribe(run) {
			let stop: (() => void) | undefined;
			let stopped = false;
			// Called on `obsstudio`, as OBS's own examples call it.
			report ??= import('./obsReport').then((loaded) =>
				loaded.obsReport(page, (answer) => (getStatus as GetStatus).call(studio, answer)),
			);
			void report.then((onAir) => {
				if (!stopped) stop = onAir.subscribe(run);
			});
			return () => {
				stopped = true;
				stop?.();
			};
		},
	};
}
