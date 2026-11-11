// Sharing an image from a browser: the system's share sheet where it takes image files, and
// otherwise a download of the image from memory.
import type { Capability, ImageShare, ImageShareOutcome, ImageToShare } from '@partydita/core';
import { isAbort, type Sharing } from './sheet';

/** The parts of the page that sharing an image uses, so that tests can stand in for them. */
export interface ImagePage {
	readonly navigator: Pick<Sharing, 'share' | 'canShare'>;
	readonly document: {
		readonly body: Pick<HTMLElement, 'appendChild'> | null;
		createElement(tagName: 'a'): HTMLAnchorElement;
	};
	readonly URL: Pick<typeof URL, 'createObjectURL' | 'revokeObjectURL'>;
	setTimeout(handler: () => void, timeout: number): unknown;
}

const PNG = 'image/png';

// How long a downloaded image's link stays in memory: long enough for any download to have started
// from it.
const DOWNLOAD_LINK_MS = 60_000;

/**
 * Sharing an image on the page that `page` returns. Whether the share sheet takes image files is
 * read as it's created, for the button's words, and the rest only once it's used.
 */
export function createWebImageShare(page: () => ImagePage): Capability<ImageShare> {
	return {
		available: true,
		label: sheetTakesImages(page) ? 'share.share' : 'share.downloadImage',
		async share(image) {
			const sheet = sheetFor(page, image);
			if (sheet) {
				try {
					await sheet();
					return 'shared';
				} catch (error) {
					// Closing the sheet is the player's answer, so nothing is downloaded behind their back.
					if (isAbort(error)) return 'cancelled';
					// A sheet the browser refuses, as in a frame not allowed to share, or after a press it
					// doesn't count, leaves the download.
				}
			}
			return download(page, image);
		},
	};
}

/** Whether the share sheet takes an image file: a browser without `canShare` can't say. */
function sheetTakesImages(page: () => ImagePage): boolean {
	try {
		const { navigator } = page();
		if (!navigator.share || !navigator.canShare) return false;
		return navigator.canShare({ files: [new File([], 'partydita.png', { type: PNG })] });
	} catch {
		return false;
	}
}

/**
 * The share sheet's call for `image`, with its line of text where the sheet takes one beside a file,
 * or undefined where the sheet doesn't take the image.
 */
function sheetFor(
	page: () => ImagePage,
	{ png, name, text }: ImageToShare,
): (() => Promise<void>) | undefined {
	try {
		const { navigator } = page();
		const share = navigator.share?.bind(navigator);
		if (!share || !navigator.canShare) return undefined;
		const files = [new File([png], name, { type: PNG })];
		const withText: ShareData = { files, text };
		// Some sheets take a file but no text beside it: the image goes alone there.
		const data: ShareData = navigator.canShare(withText) ? withText : { files };
		if (!navigator.canShare(data)) return undefined;
		return () => share(data);
	} catch {
		return undefined;
	}
}

/** Saves `image` as a download, from a link to it in memory: no request leaves the page. */
function download(page: () => ImagePage, { png, name }: ImageToShare): ImageShareOutcome {
	let free = () => {};
	try {
		const browser = page();
		const { document, URL } = browser;
		const { body } = document;
		if (!body) return 'failed';
		const url = URL.createObjectURL(png);
		free = () => URL.revokeObjectURL(url);
		const link = document.createElement('a');
		link.href = url;
		link.download = name;
		link.hidden = true;
		body.appendChild(link);
		link.click();
		link.remove();
		browser.setTimeout(free, DOWNLOAD_LINK_MS);
		return 'downloaded';
	} catch {
		try {
			free();
		} catch {
			// Nothing more to free.
		}
		return 'failed';
	}
}
