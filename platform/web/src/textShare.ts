// Sharing a text from a browser: the system's share sheet where the browser has one, and else
// nothing, so that the caller offers copying it instead.
import { UNAVAILABLE, type Capability, type TextShare } from '@partydita/core';
import { isAbort, type Sharing } from './sheet';

/**
 * Sharing on the navigator that `navigator` returns, read as it's created: unavailable where the
 * browser has no share sheet, or the navigator can't be read.
 */
export function createWebTextShare(
	navigator: () => Pick<Sharing, 'share' | 'canShare'>,
): Capability<TextShare> {
	let sharing: Pick<Sharing, 'share' | 'canShare'>;
	try {
		sharing = navigator();
	} catch {
		return UNAVAILABLE;
	}
	if (typeof sharing.share !== 'function') return UNAVAILABLE;
	return {
		available: true,
		label: 'share.share',
		failure: 'share.failed',
		async share(text) {
			const data: ShareData = { text };
			try {
				if (!sharing.share || sharing.canShare?.(data) === false) return 'failed';
				await sharing.share(data);
				return 'shared';
			} catch (error) {
				// A sheet the browser refuses, as in a frame not allowed to share or after a press it
				// doesn't count, fails: the caller offers copying instead.
				return isAbort(error) ? 'cancelled' : 'failed';
			}
		},
	};
}
