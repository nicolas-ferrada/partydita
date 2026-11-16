// Sharing an image to Discord's chat: uploaded as the player's attachment to Discord's API, then
// handed to Discord's own dialog, where the player picks where it goes.
import type { ImageShareOutcome, ImageToShare } from '@partydita/core';

/** Sends a request, as the page's `fetch` does. */
export type DiscordFetch = (url: string, init: RequestInit) => Promise<Response>;

/**
 * Discord's API, which the Activity's frame lets the page call outside Discord's proxy. Discord's
 * own example for its share dialog uploads there, with the player's token.
 */
const DISCORD_API = 'https://discord.com/api';

/** What the moment needs: where to upload, and Discord's dialog. */
export interface MomentOptions {
	readonly fetch: DiscordFetch;
	/** The Discord app's client id, whose attachments the upload goes to. */
	readonly clientId: string;
	/** Discord's token for the player's account, which the upload takes for any scope. */
	readonly token: string;
	/** Opens Discord's dialog for the attachment at `mediaUrl`, and rejects where Discord refuses. */
	readonly openDialog: (mediaUrl: string) => Promise<unknown>;
}

/**
 * Shares `image` to Discord's chat, and settles with how it went, never rejecting: `shared` once
 * Discord's dialog took it, which says itself how it went from there, and `failed` where the upload
 * or the dialog didn't go. Nothing of it is logged: the reason holds nothing to act on.
 */
export async function shareMoment(
	image: ImageToShare,
	{ fetch, clientId, token, openDialog }: MomentOptions,
): Promise<ImageShareOutcome> {
	try {
		const body = new FormData();
		body.append('file', image.png, image.name);
		const response = await fetch(`${DISCORD_API}/applications/${clientId}/attachment`, {
			method: 'POST',
			headers: { Authorization: `Bearer ${token}` },
			body,
		});
		if (!response.ok) return 'failed';
		const mediaUrl = attachmentUrl(await response.json());
		if (mediaUrl === undefined) return 'failed';
		await openDialog(mediaUrl);
		return 'shared';
	} catch {
		return 'failed';
	}
}

/**
 * The address of the attachment Discord's API answers an upload with, on Discord's own CDN, or
 * undefined where the answer has none.
 */
export function attachmentUrl(answer: unknown): string | undefined {
	if (typeof answer !== 'object' || answer === null || !('attachment' in answer)) return undefined;
	const { attachment } = answer;
	if (typeof attachment !== 'object' || attachment === null || !('url' in attachment)) {
		return undefined;
	}
	const { url } = attachment;
	return typeof url === 'string' && url.startsWith('https://') ? url : undefined;
}
