// Inviting friends from a browser: the system's share sheet where the browser has one, and
// otherwise the room's line and its link copied to the clipboard. Either sends the room's link,
// which the player may copy alone too.
import type { Invite, InviteOutcome, RoomInvite, TextClipboard } from '@partydita/core';
import { isAbort, type Sharing } from './sheet';

/**
 * The invite on the navigator that `navigator` returns, read only once it's used, and the room's
 * link copied alone with `clipboard`.
 */
export function createWebInvite(navigator: () => Sharing, clipboard: TextClipboard): Invite {
	return {
		async toRoom(room) {
			const sharing = navigator();
			return (await share(sharing, room)) ?? copy(sharing, room);
		},
		linkCopy: { available: true, copy: (link) => clipboard.copy(link) },
	};
}

/**
 * Shares the room's line and its link through the share sheet, or says undefined where the
 * browser has none.
 */
async function share(
	sharing: Sharing,
	{ message, link }: RoomInvite,
): Promise<InviteOutcome | undefined> {
	const data: ShareData = { text: message, url: link };
	try {
		if (!sharing.share || sharing.canShare?.(data) === false) return undefined;
		await sharing.share(data);
		return 'shared';
	} catch (error) {
		// Closing the sheet is the player's answer, so nothing is copied behind their back.
		if (isAbort(error)) return 'cancelled';
		// A browser that has the sheet may still refuse it, as in a frame not allowed to share. The
		// invite is copied instead.
		return undefined;
	}
}

/** Copies the room's line and its link to the clipboard, the link on a line of its own. */
async function copy(sharing: Sharing, { message, link }: RoomInvite): Promise<InviteOutcome> {
	try {
		// A page outside a secure context, as over plain http on a local network, has none.
		if (!sharing.clipboard) return 'failed';
		await sharing.clipboard.writeText(`${message}\n${link}`);
		return 'copied';
	} catch {
		// The browser refused it, as without a press to copy on: the caller shows the code instead.
		return 'failed';
	}
}
