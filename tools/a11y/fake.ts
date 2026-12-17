// Fakes the server for one page, as a state says: the device's storage before the page starts, the
// API's answers, and the rooms' sockets, which answer as the server does and send what the state's
// steps tell them to; and, where the page opens as a Discord Activity, Discord around it. The error relay takes whatever the page reports. A request outside the page's
// own origin is blocked, and it, a call the state has no answer for and a socket nobody fakes are
// kept as the state's problems.
import type { BrowserContext, WebSocketRoute } from 'playwright-core';
import { fakeDiscord } from './discord.ts';
import type { FakedRoom, State } from './state.ts';

// A socket closed as the server closes one it heard nothing from: the app reconnects.
const DROPPED = 4000;

// A socket closed as the server closes one it refuses on coming in: the app doesn't come back.
const REFUSED = 4003;

// Where the app sends its error reports, on the page's own origin.
const ERROR_RELAY = '/api/errors/';

// Where the app keeps the session on the device, as the platform's storage names it.
const SESSION_KEY = 'partydita:session';

// How long a step on the socket waits for the room to welcome the player in, as generous as for a
// state to show: a page that never opens its room fails the state rather than hang the check.
const WELCOME_TIMEOUT_MS = 15_000;

/** The rooms' sockets, as a state's steps drive them, once a room has welcomed the player in. */
export interface FakedSocket {
	/**
	 * Sends a message, as the server would, once the room its view names, or with none, the first
	 * room, has welcomed the player in: on every socket open on that room, or with none, on any.
	 */
	send(message: unknown): Promise<void>;
	/** Closes every socket, and every one opened after it at once, as with no connection. */
	drop(): Promise<void>;
	/** Closes every socket with `code` and `reason`, as the server would. */
	close(code: number, reason: string): Promise<void>;
}

/** What went wrong on the server's side while the state played: none, where it played as faked. */
export interface FakedServer extends FakedSocket {
	readonly problems: readonly string[];
}

// What the page's globals hold for the setup that runs in it. The tools are typed without the DOM.
interface PageGlobals {
	readonly localStorage: { setItem(key: string, value: string): void };
	readonly Navigator: { readonly prototype: object };
	/** The walks' simulated gamepad, while one of them holds it (walker.ts). */
	readonly a11yPad?: unknown;
}

/**
 * Sets `context` up to play `state`: its storage, over what the device keeps for every state
 * (`kept`), its API and its room.
 */
export async function fakeServer(
	context: BrowserContext,
	state: State,
	kept: Readonly<Record<string, string>> = {},
): Promise<FakedServer> {
	const problems: string[] = [];
	const storage = {
		...kept,
		...state.storage,
		...(state.session ? { [SESSION_KEY]: state.session } : {}),
	};
	await context.addInitScript(setUpPage, storage);
	if (state.discord) await context.addInitScript(fakeDiscord, state.discord);
	await context.route(/^(?!https?:\/\/127\.0\.0\.1[:/])/, (route) => {
		const url = route.request().url();
		// The page's own data, such as a portrait it drew.
		if (/^(blob|data):/.test(url)) return route.continue();
		problems.push(`a request outside the page's origin: ${url}`);
		return route.abort('blockedbyclient');
	});
	// The API's calls, and the build's files a state answers in place of the build, such as its
	// version file.
	const answered = (url: URL) =>
		url.pathname.startsWith('/api/') || state.answers.some(({ path }) => path === url.pathname);
	await context.route(answered, (route) => {
		const request = route.request();
		const { pathname } = new URL(request.url());
		// The relay takes the error reports of a build that sends them. The check judges the page's
		// errors by the page itself, its uncaught exceptions and console errors, not by its reports.
		if (pathname.startsWith(ERROR_RELAY)) return route.fulfill({ status: 200, json: {} });
		const answer = state.answers.find(
			({ method, path }) => method === request.method() && path === pathname,
		);
		if (!answer) {
			problems.push(`a call the state doesn't answer: ${request.method()} ${pathname}`);
			return route.fulfill({ status: 404, json: { error: 'not_found' } });
		}
		// Left on its way until the page closes.
		if (answer.held) return;
		return route.fulfill({
			status: answer.status,
			...(answer.body === undefined ? {} : { json: answer.body }),
		});
	});
	// Each socket open, with the id of the room it's on.
	const sockets = new Map<WebSocketRoute, string>();
	let dropped = false;
	// Once a room has welcomed the player in, by its id, or any room's first, which a step on the
	// socket waits for.
	const welcomes = new Map<string | undefined, Welcomed>();
	const welcomesOf = (id: string | undefined): Welcomed => {
		const known = welcomes.get(id);
		if (known) return known;
		let welcomed = () => {};
		const done = new Promise<void>((resolve) => (welcomed = resolve));
		const made = { done, welcomed };
		welcomes.set(id, made);
		return made;
	};
	const inRoom = async (id?: string): Promise<void> => {
		let timer: ReturnType<typeof setTimeout> | undefined;
		const late = new Promise<never>((_, reject) => {
			timer = setTimeout(
				() => reject(new Error('the room never welcomed the player in')),
				WELCOME_TIMEOUT_MS,
			);
		});
		try {
			await Promise.race([welcomesOf(id).done, late]);
		} finally {
			clearTimeout(timer);
		}
	};
	// The room a socket's address names, among the state's other rooms, or the room the page opens in.
	const roomAt = (url: string): FakedRoom | undefined => {
		const { pathname } = new URL(url);
		const named = (state.rooms ?? []).find(({ id }) => pathname === `/api/rooms/${id}/ws`);
		return named ?? state.room;
	};
	await context.routeWebSocket(/\/api\/rooms\/[^/]+\/ws/, (socket) => {
		const room = roomAt(socket.url());
		if (!room || dropped) {
			if (!room) problems.push(`a room's socket the state has no room for: ${socket.url()}`);
			void socket.close({ code: DROPPED, reason: 'silent' });
			return;
		}
		if (room.refused !== undefined) {
			socket.send(JSON.stringify({ t: 'err', code: room.refused }));
			void socket.close({ code: REFUSED, reason: room.refused });
			return;
		}
		// The server's clock runs from the state's, from the moment the socket opens.
		const opened = Date.now();
		const serverNow = () => room.clock + (Date.now() - opened);
		const welcome = () => {
			socket.send(JSON.stringify({ ...room.welcome, serverTime: serverNow() }));
			welcomesOf(room.id).welcomed();
			welcomesOf(undefined).welcomed();
		};
		socket.onMessage((frame) => {
			const message = JSON.parse(String(frame)) as {
				t?: string;
				cid?: string;
				type?: string;
				payload?: { id?: string };
			};
			const blob =
				message.type === 'room.blob' ? room.blobs?.[message.payload?.id ?? ''] : undefined;
			if (message.t === 'hb') socket.send(JSON.stringify({ t: 'hb_ack' }));
			else if (message.t === 'ping')
				socket.send(JSON.stringify({ t: 'pong', cid: message.cid, now: serverNow() }));
			else if (message.t === 'hello' || message.t === 'join') welcome();
			else if (message.t === 'act' && blob !== undefined) {
				const id = message.payload?.id;
				socket.send(JSON.stringify({ t: 'blob', cid: message.cid, id, value: blob }));
			} else if (message.t === 'act') socket.send(JSON.stringify({ t: 'ack', cid: message.cid }));
		});
		socket.onClose(() => sockets.delete(socket));
		sockets.set(socket, room.id);
		if (room.door) socket.send(JSON.stringify({ t: 'live', streamers: room.door }));
		else welcome();
	});
	return {
		problems,
		async send(message) {
			const id = roomOf(message);
			await inRoom(id);
			for (const [socket, on] of sockets) {
				if (id === undefined || on === id) socket.send(JSON.stringify(message));
			}
		},
		async drop() {
			await inRoom();
			dropped = true;
			for (const socket of sockets.keys()) void socket.close({ code: DROPPED, reason: 'silent' });
			sockets.clear();
		},
		async close(code, reason) {
			await inRoom();
			for (const socket of sockets.keys()) void socket.close({ code, reason });
			sockets.clear();
		},
	};
}

/** A room's welcome, once it comes. */
interface Welcomed {
	readonly done: Promise<void>;
	readonly welcomed: () => void;
}

/** The id of the room a message is about: a change to a room's view names it. */
function roomOf(message: unknown): string | undefined {
	const { t, view } = message as { t?: unknown; view?: { id?: unknown } };
	return t === 'state' && typeof view?.id === 'string' ? view.id : undefined;
}

/**
 * Runs in the page before any of its own code: keeps what the state says on the device, and hides
 * any controller plugged into the machine, which would move the focus on its own, behind the walks'
 * simulated one, which shows only while a walk holds it.
 */
function setUpPage(storage: Readonly<Record<string, string>>): void {
	const page = globalThis as unknown as PageGlobals;
	for (const [key, value] of Object.entries(storage)) page.localStorage.setItem(key, value);
	Object.defineProperty(page.Navigator.prototype, 'getGamepads', {
		configurable: true,
		value: () => [page.a11yPad ?? null, null, null, null],
	});
}
