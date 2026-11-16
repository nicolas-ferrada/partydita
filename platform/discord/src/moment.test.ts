import type { ImageToShare } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { attachmentUrl, shareMoment, type MomentOptions } from './moment';

const IMAGE: ImageToShare = {
	png: new Blob(['png'], { type: 'image/png' }),
	name: 'partydita-impostor.png',
	text: 'Play free at partydita.com',
};

const MEDIA = 'https://cdn.discordapp.com/ephemeral-attachments/1/2/partydita-impostor.png';

const uploaded = (url: unknown = MEDIA): Response =>
	new Response(JSON.stringify({ attachment: { id: '0', filename: 'x.png', url } }), {
		status: 200,
	});

/**
 * The moment's options, with Discord's API answering each upload as `answer` does and its dialog
 * as `dialog` does, recording each request and each address the dialog is given.
 */
function setup(
	answer: () => Promise<Response> = async () => uploaded(),
	dialog: () => Promise<unknown> = async () => null,
) {
	const requests: { readonly url: string; readonly init: RequestInit }[] = [];
	const dialogs: string[] = [];
	const options: MomentOptions = {
		fetch: async (url, init) => {
			requests.push({ url, init });
			return answer();
		},
		clientId: '1234567890',
		token: 'discord-token',
		openDialog: (mediaUrl) => {
			dialogs.push(mediaUrl);
			return dialog();
		},
	};
	return { options, requests, dialogs };
}

describe('shareMoment', () => {
	it('uploads the PNG as the player’s attachment, then opens Discord’s dialog with it', async () => {
		const { options, requests, dialogs } = setup();
		await expect(shareMoment(IMAGE, options)).resolves.toBe('shared');
		expect(requests).toHaveLength(1);
		const [{ url, init }] = requests as [(typeof requests)[number]];
		expect(url).toBe('https://discord.com/api/applications/1234567890/attachment');
		expect(init.method).toBe('POST');
		expect(init.headers).toEqual({ Authorization: 'Bearer discord-token' });
		const body = init.body;
		if (!(body instanceof FormData)) throw new Error('the upload should be a form');
		expect([...body.keys()]).toEqual(['file']);
		const file = body.get('file');
		if (!(file instanceof Blob)) throw new Error('the form should carry the image');
		expect(file).toMatchObject({ name: IMAGE.name, type: 'image/png' });
		expect(await file.text()).toBe('png');
		expect(dialogs).toEqual([MEDIA]);
	});

	it('fails, without rejecting or opening the dialog, when the upload doesn’t go', async () => {
		const failures: [string, () => Promise<Response>][] = [
			['refused', async () => new Response('{"message":"401: Unauthorized"}', { status: 401 })],
			['too large', async () => new Response('', { status: 413 })],
			['offline', () => Promise.reject(new TypeError('Failed to fetch'))],
			['not JSON', async () => new Response('<html>', { status: 200 })],
			['no address', async () => uploaded(null)],
		];
		for (const [name, answer] of failures) {
			const { options, dialogs } = setup(answer);
			await expect(shareMoment(IMAGE, options), name).resolves.toBe('failed');
			expect(dialogs, name).toEqual([]);
		}
	});

	it('fails, without rejecting, when Discord refuses the dialog', async () => {
		const { options } = setup(undefined, () =>
			Promise.reject({ code: 4000, message: 'Invalid command' }),
		);
		await expect(shareMoment(IMAGE, options)).resolves.toBe('failed');
	});
});

describe('attachmentUrl', () => {
	it('reads the attachment’s address from Discord’s answer', () => {
		expect(attachmentUrl({ attachment: { url: MEDIA } })).toBe(MEDIA);
	});

	it('says undefined for an answer with no secure address', () => {
		for (const answer of [
			null,
			'text',
			{},
			{ attachment: null },
			{ attachment: {} },
			{ attachment: { url: 7 } },
			{ attachment: { url: 'http://cdn.discordapp.com/x.png' } },
			{ attachment: { url: 'javascript:alert(1)' } },
		]) {
			expect(attachmentUrl(answer), JSON.stringify(answer)).toBeUndefined();
		}
	});
});
