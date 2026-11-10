import { UNAVAILABLE, type Platform } from '@partydita/core';
import { describe, expect, it, vi } from 'vitest';
import { copyLink } from './copyLink';

const LINK = 'https://partydita.com/?layer-name=Partydita#obs=stream-screen-test-key&lang=en';

/** A platform's clipboard whose copies settle as `copy` says, recording each. */
function clipboardThat(copy: (text: string) => Promise<boolean>) {
	const spy = vi.fn(copy);
	const clipboard: Platform['clipboard'] = { available: true, copy: spy };
	return { clipboard, spy };
}

describe('copyLink', () => {
	it('copies the link through the platform, and says it did', async () => {
		const { clipboard, spy } = clipboardThat(() => Promise.resolve(true));
		await expect(copyLink(clipboard, LINK)).resolves.toBe('copied');
		expect(spy).toHaveBeenCalledWith(LINK);
	});

	it('starts the copy before anything is awaited, while the press still counts', () => {
		const { clipboard, spy } = clipboardThat(() => new Promise(() => {}));
		void copyLink(clipboard, LINK);
		expect(spy).toHaveBeenCalledTimes(1);
	});

	it('leaves the link to copy by hand where the copy fails', async () => {
		const { clipboard } = clipboardThat(() => Promise.resolve(false));
		await expect(copyLink(clipboard, LINK)).resolves.toBe('byHand');
	});

	it('leaves the link to copy by hand on a platform without a clipboard', async () => {
		await expect(copyLink(UNAVAILABLE, LINK)).resolves.toBe('byHand');
	});
});
