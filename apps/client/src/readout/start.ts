// The test build's readout: its watch, started with the entry so that it sees the page load from
// the start, and what shows it where the app asks once the plaza has drawn, its component a chunk of
// its own, fetched as it first shows.
import type { Plaza } from '@partydita/plaza';
import type { I18n } from '@partydita/ui';
import { mount, unmount } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { afterPaint } from '../paint';
import { watchLoads, type LoadPage } from './loads';

/** Shows the readout in an element, for a plaza that has drawn its first frame. */
export type ShowReadout = (plaza: Plaza) => Attachment<HTMLElement>;

/**
 * Starts watching how `page` loads. Called in the task that mounts the first screen, so that the
 * paint after it is the first screen's. What it gives shows the readout as the plaza has drawn its
 * first frame, and times that frame by the paint after the readout first shows.
 */
export function startReadout(page: LoadPage, i18n: I18n): ShowReadout {
	const loads = watchLoads(page);
	void afterPaint().then(loads.firstScreenDrawn);
	return (plaza) => (element) => {
		void afterPaint().then(loads.plazaDrawn);
		let gone = false;
		let shown: ReturnType<typeof mount> | undefined;
		import('./Readout.svelte').then(
			({ default: Readout }) => {
				if (!gone) shown = mount(Readout, { target: element, props: { plaza, i18n, loads } });
			},
			(error: unknown) => console.warn('The readout could not load:', error),
		);
		return () => {
			gone = true;
			if (shown) void unmount(shown);
		};
	};
}
