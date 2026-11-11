import type { ImageShare, ImageToShare } from '@partydita/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWebImageShare, type ImagePage } from './imageShare';

const IMAGE: ImageToShare = {
	png: new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' }),
	name: 'partydita.png',
	text: 'Play free at partydita.test',
};

/** A browser error, as the share sheet rejects with. */
function browserError(name: string): Error {
	const error = new Error(name);
	error.name = name;
	return error;
}

/** A link as the page creates one, recording what's done to it. */
interface FakeLink {
	href: string;
	download: string;
	hidden: boolean;
	click(): void;
	remove(): void;
}

/**
 * A page whose share() settles as `share` does and whose canShare() answers as `canShare` does,
 * each missing when left out, as in a browser without them. It records what the sheet was given,
 * each download with the link's address and file name, the links made from memory and freed, and
 * the timers set. `createObjectURL` throws where `noLinks` is set.
 */
function pageWith({
	share,
	canShare,
	noLinks = false,
}: {
	share?: () => Promise<void>;
	canShare?: (data: ShareData) => boolean;
	noLinks?: boolean;
}) {
	const shared: ShareData[] = [];
	const downloads: { href: string; download: string }[] = [];
	const made: Blob[] = [];
	const freed: string[] = [];
	const timers: { run: () => void; ms: number }[] = [];
	const inBody: FakeLink[] = [];
	const page = {
		navigator: {
			...(share && {
				share: (data: ShareData) => {
					shared.push(data);
					return share();
				},
			}),
			...(canShare && { canShare }),
		},
		document: {
			body: {
				appendChild: (link: FakeLink) => {
					inBody.push(link);
					return link;
				},
			},
			createElement: () => {
				const link: FakeLink = {
					href: '',
					download: '',
					hidden: false,
					click: () => {
						if (inBody.includes(link)) downloads.push({ href: link.href, download: link.download });
					},
					remove: () => {
						inBody.splice(inBody.indexOf(link), 1);
					},
				};
				return link;
			},
		},
		URL: {
			createObjectURL: (blob: Blob) => {
				if (noLinks) throw new TypeError('Failed to execute createObjectURL');
				made.push(blob);
				return `blob:https://partydita.test/${made.length}`;
			},
			revokeObjectURL: (url: string) => {
				freed.push(url);
			},
		},
		setTimeout: (run: () => void, ms: number) => {
			timers.push({ run, ms });
			return timers.length;
		},
	} as unknown as ImagePage;
	const capability = createWebImageShare(() => page);
	return { capability, shared, downloads, made, freed, timers, inBody };
}

function available(capability: ReturnType<typeof createWebImageShare>): ImageShare {
	if (!capability.available) throw new Error('the web image share should be available');
	return capability;
}

const done = () => Promise.resolve();
/** A sheet that takes image files, with or without text. */
const takesFiles = (data: ShareData) => data.files !== undefined;

describe('sharing an image on the web', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('says “Share” where the share sheet takes image files', () => {
		const share = available(pageWith({ share: done, canShare: takesFiles }).capability);
		expect(share.label).toBe('share.share');
	});

	it('says “Download image” where the share sheet takes no image files, or there’s none', () => {
		for (const page of [
			pageWith({}),
			pageWith({ share: done }),
			pageWith({ share: done, canShare: () => false }),
			pageWith({
				share: done,
				canShare: () => {
					throw new TypeError('Illegal invocation');
				},
			}),
		])
			expect(available(page.capability).label).toBe('share.downloadImage');
	});

	it('is available, and downloads, where the page can’t be read as it’s created', () => {
		const capability = createWebImageShare(() => {
			throw new ReferenceError('window is not defined');
		});
		expect(available(capability).label).toBe('share.downloadImage');
	});

	it('shares the PNG with its line of text through the share sheet', async () => {
		const { capability, shared, downloads } = pageWith({ share: done, canShare: takesFiles });
		await expect(available(capability).share(IMAGE)).resolves.toBe('shared');
		expect(shared).toHaveLength(1);
		const [data] = shared;
		expect(data?.text).toBe(IMAGE.text);
		const [file] = data?.files ?? [];
		expect(file).toBeInstanceOf(File);
		expect(file?.name).toBe(IMAGE.name);
		expect(file?.type).toBe('image/png');
		expect(file?.size).toBe(IMAGE.png.size);
		expect(downloads).toEqual([]);
	});

	it('shares the PNG alone where the sheet takes no text beside a file', async () => {
		const { capability, shared } = pageWith({
			share: done,
			canShare: (data) => data.files !== undefined && data.text === undefined,
		});
		await expect(available(capability).share(IMAGE)).resolves.toBe('shared');
		expect(shared.map((data) => Object.keys(data))).toEqual([['files']]);
	});

	it('opens the share sheet within the press, before anything is awaited', () => {
		const { capability, shared } = pageWith({ share: done, canShare: takesFiles });
		void available(capability).share(IMAGE);
		expect(shared).toHaveLength(1);
	});

	it('says cancelled, and downloads nothing, when the player closes the share sheet', async () => {
		const { capability, downloads } = pageWith({
			share: () => Promise.reject(browserError('AbortError')),
			canShare: takesFiles,
		});
		await expect(available(capability).share(IMAGE)).resolves.toBe('cancelled');
		expect(downloads).toEqual([]);
	});

	it('downloads the image from memory, within the press, where no sheet takes it', () => {
		const { capability, shared, downloads, made, inBody } = pageWith({
			share: done,
			canShare: () => false,
		});
		void available(capability).share(IMAGE);
		expect(shared).toEqual([]);
		expect(made).toEqual([IMAGE.png]);
		expect(downloads).toEqual([{ href: 'blob:https://partydita.test/1', download: IMAGE.name }]);
		expect(inBody).toEqual([]);
	});

	it('says downloaded, and frees the image’s link only once the download has started', async () => {
		const { capability, freed, timers } = pageWith({});
		await expect(available(capability).share(IMAGE)).resolves.toBe('downloaded');
		expect(freed).toEqual([]);
		expect(timers).toHaveLength(1);
		expect(timers[0]?.ms).toBeGreaterThanOrEqual(10_000);
		timers[0]?.run();
		expect(freed).toEqual(['blob:https://partydita.test/1']);
	});

	it('downloads the image where the browser refuses the share sheet', async () => {
		const { capability, downloads } = pageWith({
			share: () => Promise.reject(browserError('NotAllowedError')),
			canShare: takesFiles,
		});
		await expect(available(capability).share(IMAGE)).resolves.toBe('downloaded');
		expect(downloads).toHaveLength(1);
	});

	it('fails, without rejecting, when the sheet is refused and the download can’t be made', async () => {
		const { capability } = pageWith({
			share: () => Promise.reject(browserError('NotAllowedError')),
			canShare: takesFiles,
			noLinks: true,
		});
		await expect(available(capability).share(IMAGE)).resolves.toBe('failed');
	});

	it('fails, without rejecting, when the share sheet throws at once and nothing downloads', async () => {
		const throws = () => {
			throw new TypeError('Illegal invocation');
		};
		const { capability } = pageWith({ share: throws, canShare: takesFiles, noLinks: true });
		await expect(available(capability).share(IMAGE)).resolves.toBe('failed');
	});

	it('fails, without rejecting, where the page can’t be read', async () => {
		const capability = createWebImageShare(() => {
			throw new ReferenceError('window is not defined');
		});
		await expect(available(capability).share(IMAGE)).resolves.toBe('failed');
	});

	it('logs nothing, whether it shares, downloads or fails', async () => {
		const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
			vi.spyOn(console, method).mockImplementation(() => {}),
		);
		for (const page of [
			pageWith({ share: done, canShare: takesFiles }),
			pageWith({ share: () => Promise.reject(browserError('AbortError')), canShare: takesFiles }),
			pageWith({}),
			pageWith({ noLinks: true }),
		])
			await available(page.capability).share(IMAGE);
		for (const log of logs) expect(log).not.toHaveBeenCalled();
	});
});
