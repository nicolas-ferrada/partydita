// Fakes Discord's side of an Activity for a page opened as one: the query Discord opens it with, and
// the frame around it, which answers its SDK. A page with no frame around it is its own parent, so
// the SDK's messages to Discord come back to the page itself: the fake takes them there before they
// do, answers the handshake with Discord's ready signal, gives a code and takes the token the code
// brings, takes subscriptions to its events, lists who has the Activity open, and refuses every
// other command, as a Discord that can't would. As Discord does, it lists who has the Activity open,
// and takes the subscription to its changes, only once the SDK is authenticated.
import type { Page } from 'playwright-core';

/** What Discord says while the page plays: how many have the Activity open, the player among them. */
export interface FakedDiscord {
	readonly people: number;
}

// What the page's globals hold for the fake. The tools are typed without the DOM.
interface DiscordGlobals {
	postMessage(message: unknown, ...rest: unknown[]): void;
	a11yDiscord?: {
		/** Says `people` have the Activity open now: false until the page listens for it. */
		tell(people: number): boolean;
	};
}

/**
 * The query Discord opens an Activity with: its names are Discord's, its values made up, and its
 * platform a phone's where the look has a touch screen.
 */
export function discordQuery(touch: boolean): URLSearchParams {
	return new URLSearchParams({
		frame_id: 'a11y-frame',
		instance_id: 'a11y-instance',
		platform: touch ? 'mobile' : 'desktop',
	});
}

/**
 * Says `people` have the Activity open now, once the page listens for Discord's word on it: within
 * `timeout`, or the step fails.
 */
export async function tellPeople(page: Page, people: number, timeout: number): Promise<void> {
	await page.waitForFunction(
		(people) => (globalThis as unknown as DiscordGlobals).a11yDiscord?.tell(people) === true,
		people,
		{ timeout },
	);
}

/**
 * Runs in the page before any of its own code: stands in for Discord's frame, with `discord.people`
 * having the Activity open as it starts. Everything it needs is written inside it, since only its
 * own text reaches the page.
 */
export function fakeDiscord(discord: FakedDiscord): void {
	const page = globalThis as unknown as DiscordGlobals;
	// The SDK's opcodes and Discord's names, as its messages carry them.
	const HANDSHAKE = 0;
	const FRAME = 1;
	const PEOPLE_EVENT = 'ACTIVITY_INSTANCE_PARTICIPANTS_UPDATE';
	const send = page.postMessage.bind(page);
	const frame = (payload: object) => send([FRAME, payload], '*');
	const subscribed = new Set<string>();
	let authenticated = false;
	let people = discord.people;
	const participants = () =>
		Array.from({ length: people }, (_, at) => ({
			id: String(at + 1),
			username: `player${at + 1}`,
			discriminator: '0',
			flags: 0,
			bot: false,
		}));
	page.postMessage = (message: unknown, ...rest: unknown[]) => {
		if (!Array.isArray(message) || typeof message[0] !== 'number') {
			send(message, ...rest);
			return;
		}
		const [opcode, payload] = message as [number, { cmd?: string; nonce?: string; evt?: string }];
		if (opcode === HANDSHAKE) {
			frame({
				cmd: 'DISPATCH',
				evt: 'READY',
				nonce: null,
				data: { v: 1, config: { api_endpoint: '//discord.com/api', environment: 'production' } },
			});
		}
		if (opcode !== FRAME) return;
		const { cmd, nonce, evt } = payload;
		const needsAccount =
			cmd === 'GET_ACTIVITY_INSTANCE_CONNECTED_PARTICIPANTS' || evt === PEOPLE_EVENT;
		if (needsAccount && !authenticated) {
			frame({
				cmd,
				evt: 'ERROR',
				nonce,
				data: { code: 4006, message: 'Not authenticated or invalid scope' },
			});
		} else if (cmd === 'AUTHORIZE') {
			frame({ cmd, evt: null, nonce, data: { code: 'a11y-code' } });
		} else if (cmd === 'AUTHENTICATE') {
			authenticated = true;
			frame({
				cmd,
				evt: null,
				nonce,
				data: {
					access_token: 'a11y-discord-token',
					user: { username: 'player1', discriminator: '0', id: '1', public_flags: 0 },
					scopes: ['identify'],
					expires: '2099-01-01T00:00:00.000Z',
					application: { description: '', id: 'a11y-app', name: 'Partydita' },
				},
			});
		} else if (cmd === 'SUBSCRIBE' && evt !== undefined) {
			subscribed.add(evt);
			frame({ cmd, evt: null, nonce, data: { evt } });
		} else if (cmd === 'GET_ACTIVITY_INSTANCE_CONNECTED_PARTICIPANTS') {
			frame({ cmd, evt: null, nonce, data: { participants: participants() } });
		} else {
			frame({ cmd, evt: 'ERROR', nonce, data: { code: 1000, message: 'Not faked' } });
		}
	};
	page.a11yDiscord = {
		tell(count) {
			if (!subscribed.has(PEOPLE_EVENT)) return false;
			people = count;
			frame({
				cmd: 'DISPATCH',
				evt: PEOPLE_EVENT,
				nonce: null,
				data: { participants: participants() },
			});
			return true;
		},
	};
}
