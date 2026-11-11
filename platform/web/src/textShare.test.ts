import type { TextShare } from '@partydita/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Sharing } from './sheet';
import { createWebTextShare } from './textShare';

const TEXT = 'Partydita · 4/5\nhttps://partydita.test/today/14';

/** A browser error, as the share sheet rejects with. */
function browserError(name: string): Error {
	const error = new Error(name);
	error.name = name;
	return error;
}

/**
 * The text share on a navigator whose share() settles as `share` does, recording what it was
 * given, and whose canShare() answers as `canShare` does. Either is missing when left out.
 */
function sharingWith({
	share,
	canShare,
}: {
	share?: () => Promise<void>;
	canShare?: (data: ShareData) => boolean;
}) {
	const shared: ShareData[] = [];
	const navigator: Pick<Sharing, 'share' | 'canShare'> = {
		...(share && {
			share: (data: ShareData) => {
				shared.push(data);
				return share();
			},
		}),
		...(canShare && { canShare }),
	};
	return { capability: createWebTextShare(() => navigator), shared };
}

function available(capability: ReturnType<typeof createWebTextShare>): TextShare {
	if (!capability.available) throw new Error('the web text share should be available');
	return capability;
}

const done = () => Promise.resolve();

describe('sharing a text on the web', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('is unavailable where the browser has no share sheet, so that the caller offers copying', () => {
		expect(sharingWith({}).capability).toEqual({ available: false });
	});

	it('is unavailable where the navigator can’t be read', () => {
		const capability = createWebTextShare(() => {
			throw new ReferenceError('window is not defined');
		});
		expect(capability).toEqual({ available: false });
	});

	it('says “Share”, and that it failed in its own words', () => {
		const share = available(sharingWith({ share: done }).capability);
		expect(share.label).toBe('share.share');
		expect(share.failure).toBe('share.failed');
	});

	it('shares the text through the share sheet', async () => {
		const { capability, shared } = sharingWith({ share: done, canShare: () => true });
		await expect(available(capability).share(TEXT)).resolves.toBe('shared');
		expect(shared).toEqual([{ text: TEXT }]);
	});

	it('opens the share sheet within the press, before anything is awaited', () => {
		const { capability, shared } = sharingWith({ share: done });
		void available(capability).share(TEXT);
		expect(shared).toEqual([{ text: TEXT }]);
	});

	it('says cancelled when the player closes the share sheet', async () => {
		const { capability } = sharingWith({
			share: () => Promise.reject(browserError('AbortError')),
		});
		await expect(available(capability).share(TEXT)).resolves.toBe('cancelled');
	});

	it('fails, without rejecting, when the browser refuses the share sheet', async () => {
		const { capability } = sharingWith({
			share: () => Promise.reject(browserError('NotAllowedError')),
		});
		await expect(available(capability).share(TEXT)).resolves.toBe('failed');
	});

	it('fails, without opening it, where the share sheet can’t share the text', async () => {
		const { capability, shared } = sharingWith({ share: done, canShare: () => false });
		await expect(available(capability).share(TEXT)).resolves.toBe('failed');
		expect(shared).toEqual([]);
	});

	it('fails, without rejecting, when the share sheet throws at once', async () => {
		const throws = () => {
			throw new TypeError('Illegal invocation');
		};
		const { capability } = sharingWith({ share: throws });
		await expect(available(capability).share(TEXT)).resolves.toBe('failed');
	});

	it('logs nothing, whether it shares or not', async () => {
		const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
			vi.spyOn(console, method).mockImplementation(() => {}),
		);
		for (const share of [
			done,
			() => Promise.reject(browserError('AbortError')),
			() => Promise.reject(browserError('NotAllowedError')),
		])
			await available(sharingWith({ share }).capability).share(TEXT);
		for (const log of logs) expect(log).not.toHaveBeenCalled();
	});
});
