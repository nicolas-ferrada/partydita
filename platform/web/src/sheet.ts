// The browser's share sheet and clipboard, as the invite, the shares and copying use them.

/** The part of the browser's navigator that sharing and copying use, so that tests can stand in for it. */
export interface Sharing {
	readonly share?: (data: ShareData) => Promise<void>;
	readonly canShare?: (data: ShareData) => boolean;
	readonly clipboard?: Pick<Clipboard, 'writeText'>;
}

/** Whether the share sheet failed because the player closed it: browsers reject with `AbortError`. */
export function isAbort(error: unknown): boolean {
	return (
		typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError'
	);
}
