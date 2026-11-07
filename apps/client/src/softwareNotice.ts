// Whether the player dismissed the notice on drawing without the graphics card, remembered on the
// device through the platform's storage, so that it shows only once.
import type { Platform } from '@partydita/core';

const KEY = 'softwareNotice';
const DISMISSED = 'dismissed';

/** Whether the notice was dismissed on this device. Without storage, it never was. */
export function noticeDismissed(storage: Platform['storage']): boolean {
	return storage.available && storage.get(KEY) === DISMISSED;
}

/** Remembers that the notice was dismissed. A device that can't store it forgets it. */
export function dismissNotice(storage: Platform['storage']): void {
	if (storage.available) storage.set(KEY, DISMISSED);
}
