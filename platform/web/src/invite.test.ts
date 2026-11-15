import { describe, expect, it } from 'vitest';
import { createWebInvite } from './invite';
import type { Sharing } from './sheet';

const ROOM = {
	code: 'ABCD',
	link: 'https://partydita.test/?room=ABCD&lang=es',
	message: 'Join my room: ABCD',
};
/** What a copy puts on the clipboard: the room's line, and its link on a line of its own. */
const COPIED = `${ROOM.message}\n${ROOM.link}`;

/** A browser error, as the share sheet and the clipboard reject with. */
function browserError(name: string): Error {
	const error = new Error(name);
	error.name = name;
	return error;
}

/**
 * A navigator whose share() settles as `share` does and whose writeText() as `writeText` does,
 * each recording what it was given. Either is missing when left out, as in a browser without it.
 */
function navigatorWith({
	share,
	canShare,
	writeText,
}: {
	share?: () => Promise<void>;
	canShare?: (data: ShareData) => boolean;
	writeText?: () => Promise<void>;
}) {
	const shared: ShareData[] = [];
	const copied: string[] = [];
	const sharing: Sharing = {
		...(share && {
			share: (data: ShareData) => {
				shared.push(data);
				return share();
			},
		}),
		...(canShare && { canShare }),
		...(writeText && {
			clipboard: {
				writeText: (text: string) => {
					copied.push(text);
					return writeText();
				},
			},
		}),
	};
	let reads = 0;
	// The page's own copy, for the link alone, which records what it was given.
	const linked: string[] = [];
	const invite = createWebInvite(
		() => {
			reads += 1;
			return sharing;
		},
		{
			copy: (text) => {
				linked.push(text);
				return Promise.resolve(true);
			},
		},
	);
	return { invite, shared, copied, linked, reads: () => reads };
}

const done = () => Promise.resolve();

describe('the web invite', () => {
	it('reads nothing of the browser until it’s used', () => {
		const { reads } = navigatorWith({ share: done, writeText: done });
		expect(reads()).toBe(0);
	});

	it('shares the room’s line and its link through the share sheet, where the browser has one', async () => {
		const { invite, shared, copied } = navigatorWith({ share: done, writeText: done });
		await expect(invite.toRoom(ROOM)).resolves.toBe('shared');
		expect(shared).toEqual([{ text: ROOM.message, url: ROOM.link }]);
		expect(copied).toEqual([]);
	});

	it('copies the room’s line and its link where the browser has no share sheet', async () => {
		const { invite, copied } = navigatorWith({ writeText: done });
		await expect(invite.toRoom(ROOM)).resolves.toBe('copied');
		expect(copied).toEqual([COPIED]);
	});

	it('copies them where the share sheet can’t share them', async () => {
		const { invite, shared, copied } = navigatorWith({
			share: done,
			canShare: () => false,
			writeText: done,
		});
		await expect(invite.toRoom(ROOM)).resolves.toBe('copied');
		expect(shared).toEqual([]);
		expect(copied).toEqual([COPIED]);
	});

	it('copies them where the browser refuses the share sheet', async () => {
		const { invite, copied } = navigatorWith({
			share: () => Promise.reject(browserError('NotAllowedError')),
			writeText: done,
		});
		await expect(invite.toRoom(ROOM)).resolves.toBe('copied');
		expect(copied).toEqual([COPIED]);
	});

	it('says cancelled, and copies nothing, when the player closes the share sheet', async () => {
		const { invite, copied } = navigatorWith({
			share: () => Promise.reject(browserError('AbortError')),
			writeText: done,
		});
		await expect(invite.toRoom(ROOM)).resolves.toBe('cancelled');
		expect(copied).toEqual([]);
	});

	it('fails, without rejecting, when the browser refuses to copy', async () => {
		const { invite } = navigatorWith({
			writeText: () => Promise.reject(browserError('NotAllowedError')),
		});
		await expect(invite.toRoom(ROOM)).resolves.toBe('failed');
	});

	it('fails, without rejecting, when the share sheet and the copy are both refused', async () => {
		const { invite } = navigatorWith({
			share: () => Promise.reject(browserError('NotAllowedError')),
			writeText: () => Promise.reject(browserError('NotAllowedError')),
		});
		await expect(invite.toRoom(ROOM)).resolves.toBe('failed');
	});

	it('fails, without rejecting, where the browser has neither', async () => {
		const { invite } = navigatorWith({});
		await expect(invite.toRoom(ROOM)).resolves.toBe('failed');
	});

	it('fails, without rejecting, when the share sheet or the clipboard throws at once', async () => {
		const throws = () => {
			throw new TypeError('Illegal invocation');
		};
		const { invite } = navigatorWith({ share: throws, writeText: throws });
		await expect(invite.toRoom(ROOM)).resolves.toBe('failed');
	});

	// The share sheet and the clipboard send the room's link, so it's there to copy alone too.
	it('copies the room’s link alone with the page’s copy, through neither the sheet nor the invite’s copy', async () => {
		const { invite, shared, copied, linked, reads } = navigatorWith({
			share: done,
			writeText: done,
		});
		if (!invite.linkCopy.available) throw new Error('the web’s link copy should be available');
		await expect(invite.linkCopy.copy(ROOM.link)).resolves.toBe(true);
		expect(linked).toEqual([ROOM.link]);
		expect(shared).toEqual([]);
		expect(copied).toEqual([]);
		expect(reads()).toBe(0);
	});
});
