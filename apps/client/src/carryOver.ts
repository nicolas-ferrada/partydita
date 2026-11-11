// The previous client's data carried over into this client's settings, the volume's and streamer
// mode's among them, which core doesn't know.
import { carryOver, type ErasableStore } from '@partydita/core';
import { VOLUME_GAINS, VOLUME_KEY } from './sound/volume';
import { STREAMER_MODE_KEY, STREAMER_MODE_ON } from './streamerMode';

/** Carries it over from the store that `open` returns, once per device: see core's `carryOver`. */
export function carryPreviousOver(open: () => ErasableStore | null | undefined): void {
	carryOver(open, {
		volume: { key: VOLUME_KEY, levels: VOLUME_GAINS },
		streamerMode: { key: STREAMER_MODE_KEY, on: STREAMER_MODE_ON },
	});
}
