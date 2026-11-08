// Inviting friends from a browser: the system's share sheet where the browser has one, and
// otherwise the room's link copied to the clipboard.
import type { Invite, InviteOutcome } from '@partydita/core';

/** The part of the browser's navigator an invite uses, so that tests can stand in for it. */
export interface Sharing {
	readonly share?: (data: ShareData) => Promise<void>;
	readonly canShare?: (data: ShareData) => boolean;
	readonly clipboard?: Pick<Clipboard, 'writeText'>;
}

/** The invite on the navigator that `navigator` returns, read only once it's used. */
export function createWebInvite(navigator: () => Sharing): Invite {
	return {
		async toRoom({ link }) {
			const sharing = navigator();
			return (await share(sharing, link)) ?? copy(sharing, link);
		},
	};
}

/** Shares the link through the share sheet, or says undefined where the browser has none. */
async function share(sharing: Sharing, link: string): Promise<InviteOutcome | undefined> {
	const data: ShareData = { url: link };
	try {
		if (!sharing.share || sharing.canShare?.(data) === false) return undefined;
		await sharing.share(data);
		return 'shared';
	} catch (error) {
		// Closing the sheet is the player's answer, so nothing is copied behind their back.
		if (isAbort(error)) return 'cancelled';
		// A browser that has the sheet may still refuse it, as in a frame not allowed to share. The
		// link is copied instead.
		return undefined;
	}
}

/** Copies the link to the clipboard. */
async function copy(sharing: Sharing, link: string): Promise<InviteOutcome> {
	try {
		// A page outside a secure context, as over plain http on a local network, has none.
		if (!sharing.clipboard) return 'failed';
		await sharing.clipboard.writeText(link);
		return 'copied';
	} catch {
		// The browser refused it, as without a press to copy on: the caller shows the code instead.
		return 'failed';
	}
}

/** Whether the share sheet failed because the player closed it: browsers reject with `AbortError`. */
function isAbort(error: unknown): boolean {
	return (
		typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError'
	);
}
