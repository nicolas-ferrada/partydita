// The offer to bring the Daily Trivia to the channel an Activity runs in, on a fake server and a
// fake device: asked of the server once a page as a result shows, offered only where it answers
// with the link, never outside an Activity, in a DM or a group, or where it can't say; its button,
// which asks for a fresh link and opens it outside the app, and says why a press failed; and its
// close, which the device remembers.
import { UNAVAILABLE, type Platform } from '@partydita/core';
import type { DailyLocale } from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import { CHANNEL_CLOSED_KEY, createDailyChannel, type ChannelOffer } from './dailyChannel';
import { fail, fakeServer, OFFLINE, type Answer, type Sent } from './fixtures';

const INSTANCE = '1209876543';
const LINK = 'https://discord.com/oauth2/authorize?client_id=1&guild_id=2&state=a';
const FRESH = 'https://discord.com/oauth2/authorize?client_id=1&guild_id=2&state=b';
const link = (url = LINK): Answer => ({ ok: { url } });

const OFFERED: ChannelOffer = { kind: 'offered', opening: false, failure: null };
const OPENING: ChannelOffer = { kind: 'offered', opening: true, failure: null };
const NONE: ChannelOffer = { kind: 'none' };

const settled = () => new Promise((done) => setTimeout(done, 0));

/** A device's storage that keeps what it's given. */
function fakeStorage(saved: Readonly<Record<string, string>> = {}) {
	const kept = new Map(Object.entries(saved));
	return {
		available: true as const,
		get: (key: string) => kept.get(key),
		set: vi.fn((key: string, value: string) => {
			kept.set(key, value);
			return true;
		}),
	};
}

function setUp({
	answers = [] as (Answer | 'pending')[],
	instance = (): Promise<string | undefined> => Promise.resolve(INSTANCE),
	storage = fakeStorage() as Platform['storage'],
	links,
	lang = 'en' as DailyLocale,
}: {
	answers?: (Answer | 'pending')[];
	instance?: () => Promise<string | undefined>;
	storage?: Platform['storage'];
	links?: Platform['externalLinks'];
	lang?: DailyLocale;
} = {}) {
	const queue = [...answers];
	const server = fakeServer(() => queue.shift() ?? 'pending');
	const opened: string[] = [];
	const onMaintenance = vi.fn();
	const channel = createDailyChannel({
		instance,
		links: links ?? { available: true, open: (url) => opened.push(url) },
		storage,
		session: { send: server.send },
		lang: () => lang,
		onMaintenance,
	});
	return { channel, server, opened, onMaintenance, queue };
}

const installs = (sent: readonly Sent[]) =>
	sent.filter(({ path }) => path === '/api/daily/install').map(({ body }) => body);

describe('whether to offer it', () => {
	it('offers nothing, and asks the server nothing, until a finished play’s result shows', () => {
		const { channel, server } = setUp({ answers: [link()] });
		expect(channel.state).toEqual(NONE);
		expect(server.sent).toEqual([]);
	});

	it('asks the server once a page as a result shows, and offers it where it answers with the link', async () => {
		const { channel, server, opened } = setUp({ answers: [link()] });
		channel.ask();
		expect(channel.state).toEqual(NONE);
		await settled();
		expect(channel.state).toEqual(OFFERED);
		channel.ask();
		await settled();
		expect(installs(server.sent)).toEqual([{ discordInstanceId: INSTANCE, lang: 'en' }]);
		// Asking opens nothing: only the button does.
		expect(opened).toEqual([]);
	});

	it('asks in the language on screen, which the channel’s message will use', async () => {
		const { channel, server } = setUp({ answers: [link()], lang: 'es' });
		channel.ask();
		await settled();
		expect(installs(server.sent)).toEqual([{ discordInstanceId: INSTANCE, lang: 'es' }]);
	});

	it('asks in Portuguese where that’s the Daily Trivia’s language', async () => {
		const { channel, server } = setUp({ answers: [link()], lang: 'pt' });
		channel.ask();
		await settled();
		expect(installs(server.sent)).toEqual([{ discordInstanceId: INSTANCE, lang: 'pt' }]);
	});

	it('offers nothing outside an Activity, asking the server nothing', async () => {
		const { channel, server } = setUp({
			answers: [link()],
			instance: () => Promise.resolve(undefined),
		});
		channel.ask();
		await settled();
		expect(channel.state).toEqual(NONE);
		expect(server.sent).toEqual([]);
	});

	it('offers nothing where the device can’t open a page outside the app, asking nothing', async () => {
		const { channel, server } = setUp({ answers: [link()], links: UNAVAILABLE });
		channel.ask();
		await settled();
		expect(channel.state).toEqual(NONE);
		expect(server.sent).toEqual([]);
	});

	it('offers nothing where the server says the Activity runs in a DM or a group', async () => {
		const { channel } = setUp({ answers: [fail(409, 'not_in_server')] });
		channel.ask();
		await settled();
		expect(channel.state).toEqual(NONE);
	});

	it('offers nothing where the server can’t say, never a failure or maintenance, and asks no more that page', async () => {
		const cannot: Answer[] = [
			OFFLINE,
			fail(429, 'too_many_rooms'),
			fail(502, 'instance_check_failed'),
			fail(503, 'instance_check_unavailable'),
			fail(503, 'maintenance'),
			fail(403, 'not_in_instance'),
			fail(404, 'no_daily'),
			fail(500, 'internal'),
			{ ok: { url: 'javascript:alert(1)' } },
		];
		for (const answer of cannot) {
			const { channel, server, onMaintenance } = setUp({ answers: [answer, link()] });
			channel.ask();
			await settled();
			channel.ask();
			await settled();
			expect(channel.state, JSON.stringify(answer)).toEqual(NONE);
			expect(installs(server.sent), JSON.stringify(answer)).toHaveLength(1);
			expect(onMaintenance).not.toHaveBeenCalled();
		}
	});
});

describe('its button', () => {
	it('asks the server for a fresh link and opens it outside the app, once a press', async () => {
		const { channel, server, opened } = setUp({ answers: [link(), 'pending'] });
		channel.ask();
		await settled();
		channel.open();
		expect(channel.state).toEqual(OPENING);
		channel.open();
		await settled();
		expect(installs(server.sent)).toEqual([
			{ discordInstanceId: INSTANCE, lang: 'en' },
			{ discordInstanceId: INSTANCE, lang: 'en' },
		]);
		server.pending[0]?.settle(link(FRESH));
		await settled();
		expect(opened).toEqual([FRESH]);
		// Still offered, for another try where the player came back without adding it.
		expect(channel.state).toEqual(OFFERED);
	});

	it('does nothing where it isn’t offered', async () => {
		const { channel, server } = setUp({ answers: [fail(409, 'not_in_server'), link()] });
		channel.open();
		channel.ask();
		await settled();
		channel.open();
		await settled();
		expect(installs(server.sent)).toHaveLength(1);
	});

	it('hides it where the server says the Activity runs in a DM or a group, or can’t ever do it here', async () => {
		for (const code of [
			'not_in_server',
			'not_in_instance',
			'no_daily',
			'instance_check_unavailable',
			'bad_instance',
		]) {
			const { channel, opened } = setUp({ answers: [link(), fail(409, code)] });
			channel.ask();
			await settled();
			channel.open();
			await settled();
			expect(channel.state, code).toEqual(NONE);
			expect(opened, code).toEqual([]);
		}
	});

	it('says why a press failed, and clears it as it’s pressed again', async () => {
		const { channel } = setUp({
			answers: [
				link(),
				OFFLINE,
				fail(429, 'too_many_rooms'),
				fail(502, 'instance_check_failed'),
				'pending',
			],
		});
		channel.ask();
		await settled();
		channel.open();
		await settled();
		expect(channel.state).toEqual({ kind: 'offered', opening: false, failure: 'failure.offline' });
		channel.open();
		expect(channel.state).toEqual(OPENING);
		await settled();
		expect(channel.state).toEqual({ kind: 'offered', opening: false, failure: 'failure.wait' });
		channel.open();
		await settled();
		expect(channel.state).toEqual({
			kind: 'offered',
			opening: false,
			failure: 'failure.unexpected',
		});
		channel.open();
		await settled();
		expect(channel.state).toEqual(OPENING);
	});

	it('shows the maintenance screen where a press meets it, whose "Try again" asks again and opens it', async () => {
		const { channel, opened, onMaintenance } = setUp({
			answers: [link(), fail(503, 'maintenance'), link(FRESH)],
		});
		channel.ask();
		await settled();
		channel.open();
		await settled();
		expect(onMaintenance).toHaveBeenCalledTimes(1);
		expect(channel.state).toEqual(OFFERED);
		await onMaintenance.mock.calls[0]?.[0]();
		expect(opened).toEqual([FRESH]);
	});
});

describe('its close', () => {
	it('hides it for good on the device, which remembers it', async () => {
		const storage = fakeStorage();
		const first = setUp({ answers: [link()], storage });
		first.channel.ask();
		await settled();
		first.channel.close();
		expect(first.channel.state).toEqual(NONE);
		expect(storage.set).toHaveBeenCalledWith(CHANNEL_CLOSED_KEY, expect.any(String));
		const next = setUp({ answers: [link()], storage });
		next.channel.ask();
		await settled();
		expect(next.channel.state).toEqual(NONE);
		expect(next.server.sent).toEqual([]);
	});

	it('hides it for the page where the device can’t remember it', async () => {
		const { channel } = setUp({ answers: [link()], storage: UNAVAILABLE });
		channel.ask();
		await settled();
		channel.close();
		channel.ask();
		await settled();
		expect(channel.state).toEqual(NONE);
	});

	it('keeps it hidden where it closed while the server’s answer was on its way, opening nothing', async () => {
		const asked = setUp({ answers: ['pending'] });
		asked.channel.ask();
		await settled();
		asked.channel.close();
		asked.server.pending[0]?.settle(link());
		await settled();
		expect(asked.channel.state).toEqual(NONE);

		const pressed = setUp({ answers: [link(), 'pending'] });
		pressed.channel.ask();
		await settled();
		pressed.channel.open();
		await settled();
		pressed.channel.close();
		pressed.server.pending[0]?.settle(link(FRESH));
		await settled();
		expect(pressed.channel.state).toEqual(NONE);
		expect(pressed.opened).toEqual([]);
	});
});
