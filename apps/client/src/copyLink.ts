// A link copied for the player to paste elsewhere, through the platform's clipboard, or left for
// them to copy by hand where it can't be.
import type { Platform } from '@partydita/core';

/** How a copy went: the link is on the clipboard, or the player copies it by hand. */
export type CopyOutcome = 'copied' | 'byHand';

/**
 * Copies `link` through the platform, and settles with how it went. It never rejects. A browser
 * copies only right after the player presses something, so it's called straight from the press,
 * and the copy starts before anything is awaited. Where the platform has no clipboard, or the copy
 * fails, the player copies it by hand.
 */
export async function copyLink(
	clipboard: Platform['clipboard'],
	link: string,
): Promise<CopyOutcome> {
	if (!clipboard.available) return 'byHand';
	return (await clipboard.copy(link)) ? 'copied' : 'byHand';
}
