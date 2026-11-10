// Copying text on top of a browser's asynchronous clipboard, such as navigator.clipboard.
import { UNAVAILABLE, type Capability } from './capability';
import type { Clipboard } from './platform';
import { reach } from './storage';

/** The part of the asynchronous Clipboard API this uses, so that core needs no DOM. */
export interface TextWriter {
	writeText(text: string): Promise<void>;
}

/**
 * Copying on the clipboard that `open` returns, or unavailable where there's none, as on a page
 * outside a secure context. A copy the browser refuses, as in a frame not allowed to write to the
 * clipboard, or with no press to copy on, settles as not copied.
 */
export function browserClipboard(open: () => TextWriter | null | undefined): Capability<Clipboard> {
	const clipboard = reach(open);
	if (!clipboard) return UNAVAILABLE;
	return {
		available: true,
		// The write starts before anything is awaited, while the press still counts.
		async copy(text) {
			try {
				await clipboard.writeText(text);
				return true;
			} catch {
				return false;
			}
		},
	};
}
