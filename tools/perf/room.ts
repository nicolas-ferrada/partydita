// The server, faked in the page by Playwright, for a session in a room: the player, signed in and
// hosting, in a room of 12 with one other person and 10 of the room's bots, which stroll the plaza
// by themselves, and the API's calls that session makes. The check starts and ends games in the
// room as the server would. The answers follow the API's contract, which the tests check them
// against.
import type { BrowserContext, WebSocketRoute } from 'playwright-core';
import type { GameOf, GameRun } from './games.ts';

const ME = 'p-me';
const OTHER = 'p-other';
const BOTS = Array.from({ length: 10 }, (_, i) => `@bot:${i + 1}`);
/** The room's members: the player, the other person, then the bots. */
export const MEMBERS = [ME, OTHER, ...BOTS];
const NAMES = [
	'Perf',
	'Other',
	'Pixel',
	'Bolt',
	'Nova',
	'Echo',
	'Dot',
	'Byte',
	'Spark',
	'Chip',
	'Zap',
	'Ray',
];
const CODE = 'PERF';
const ROOM_ID = 'c0'.repeat(32);
/** The consent the session carries, the API's current one, so that nothing asks for it again. */
const CONSENT = '2026-11-12';

/** The page's address for the room: opening it joins it. */
export const ROOM_PATH = `/?room=${CODE}`;

const nameOf = (index: number): string => NAMES[index] ?? MEMBERS[index] ?? '';
const userOf = (index: number) => ({
	id: MEMBERS[index] ?? ME,
	name: nameOf(index),
	kind: 'user',
	avatar: 'p:music',
	character: null,
	level: 7,
});
const USER = userOf(0);

const base64url = (value: unknown): string =>
	Buffer.from(JSON.stringify(value)).toString('base64url');

/** A session's token as the API signs it: the app reads its claims, never its signature. */
export function sessionToken(now: number): string {
	const seconds = Math.floor(now / 1000);
	const claims = {
		aud: 'session',
		sub: USER.id,
		name: USER.name,
		kind: USER.kind,
		av: USER.avatar,
		lvl: USER.level,
		consent: CONSENT,
		exp: seconds + 86_400,
		rexp: seconds + 86_400 * 30,
	};
	return `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url(claims)}.c2ln`;
}

/**
 * The API's calls for what the faked server doesn't have, by path, with the code the server answers
 * where it's off, so that the app hides it: the Daily Trivia, which a session in a room doesn't play.
 */
export const API_OFF: Readonly<Record<string, string>> = { '/api/daily': 'no_daily' };

const TOTALS = { game: 'quiz', played: 14, won: 6, best: 2710 };

/** The answer to an API call the session makes, by its path, or undefined for any other. */
export function apiAnswer(pathname: string, now: number): unknown {
	switch (pathname) {
		case '/api/auth/refresh':
			return { session: sessionToken(now), user: USER };
		case `/api/rooms/by-code/${CODE}`:
			return { roomId: ROOM_ID, code: CODE };
		case `/api/rooms/${ROOM_ID}/ticket`:
			return { ticket: 'perf-ticket' };
		case '/api/me':
			return { user: USER, avatar: { choice: USER.avatar, photos: [] }, accounts: [] };
		case '/api/profile':
			return {
				user: USER,
				level: { xp: 320, level: 7, into: 20, needed: 120 },
				founder: false,
				foundersOpen: false,
				played: 31,
				won: 9,
				favorite: 'quiz',
				games: [TOTALS],
				achievements: [{ id: 'first_game', done: true, progress: 1, goal: 1 }],
				recent: [{ game: 'quiz', endedAt: now - 3_600_000, place: 1, won: true, players: 12 }],
				playedWith: [],
			};
		case `/api/profile/${OTHER}/card`:
			return {
				user: userOf(1),
				level: 7,
				founder: false,
				played: 20,
				won: 4,
				favorite: 'quiz',
				games: [TOTALS],
				achievements: ['first_game'],
			};
		default:
			return undefined;
	}
}

/** The room's view, with `game` running in it or none, at the view's `seq`. */
export function roomView(game: GameRun | null, seq: number): unknown {
	return {
		id: ROOM_ID,
		code: CODE,
		seq,
		step: seq,
		hostId: ME,
		contentLocale: 'en',
		players: MEMBERS.map((id, index) => {
			const bot = id.startsWith('@bot:');
			return {
				id,
				name: nameOf(index),
				role: 'player',
				platform: bot ? 'bot' : 'web',
				avatar: bot ? null : USER.avatar,
				character: null,
				level: bot ? null : USER.level,
			};
		}),
		selectedGame: null,
		game: game && { id: game.id, phase: game.phase, deadline: game.deadline, view: game.view },
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 3 },
		audience: {
			top: [],
			last: null,
			invite: null,
			first: true,
			count: 0,
			hands: [],
			seats: 0,
			hostPicks: true,
		},
	};
}

/** The room's first message on a socket: everything, with the game running, if any. */
export function welcome(game: GameRun | null, seq: number, now: number): unknown {
	return {
		t: 'welcome',
		you: ME,
		seq,
		serverTime: now,
		view: roomView(game, seq),
		private: game?.own ?? null,
		online: MEMBERS,
	};
}

export interface FakeRoom {
	/** Answers the page's calls to the API and its room's socket, before the page opens. */
	install(context: BrowserContext): Promise<void>;
	/** Starts a game, built for the room's members at the server's time, as the room does. */
	start(game: GameOf): void;
	/** Ends the game, back to the lobby. */
	end(): void;
	/** The API's calls the fake had no answer for, which the session may have needed. */
	readonly unanswered: readonly string[];
}

export function fakeRoom(): FakeRoom {
	let seq = 10;
	let game: GameRun | null = null;
	const sockets = new Set<WebSocketRoute>();
	const unanswered: string[] = [];
	const send = (message: unknown): void => {
		for (const socket of sockets) socket.send(JSON.stringify(message));
	};
	const change = (next: GameRun | null): void => {
		game = next;
		seq += 1;
		send({ t: 'state', seq, cid: null, by: null, events: [], view: roomView(game, seq) });
		send({ t: 'private', seq, data: game?.own ?? null });
	};
	return {
		unanswered,
		async install(context) {
			await context.route('**/api/**', (route) => {
				const { pathname } = new URL(route.request().url());
				const json = (status: number, body: unknown) =>
					route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
				// The error reporter's relay takes whatever comes.
				if (pathname.startsWith('/api/errors/')) return json(200, {});
				const refused = API_OFF[pathname];
				if (refused !== undefined) return json(404, { error: refused });
				const body = apiAnswer(pathname, Date.now());
				if (body !== undefined) return json(200, body);
				unanswered.push(pathname);
				return json(404, { error: 'not_found' });
			});
			await context.routeWebSocket(/\/api\/rooms\/[^/]+\/ws/, (socket) => {
				sockets.add(socket);
				socket.onClose(() => sockets.delete(socket));
				socket.onMessage((raw) => {
					const message = JSON.parse(String(raw)) as { t?: string; cid?: string };
					if (message.t === 'hb') socket.send(JSON.stringify({ t: 'hb_ack' }));
					else if (message.t === 'ping') {
						socket.send(JSON.stringify({ t: 'pong', cid: message.cid, now: Date.now() }));
					} else if (message.t === 'hello' || message.t === 'join') {
						socket.send(JSON.stringify(welcome(game, seq, Date.now())));
					} else if (message.t === 'act' && message.cid !== undefined) {
						socket.send(JSON.stringify({ t: 'ack', cid: message.cid }));
					}
				});
				socket.send(JSON.stringify(welcome(game, seq, Date.now())));
			});
		},
		start(build) {
			change(build(MEMBERS, Date.now()));
		},
		end() {
			change(null);
		},
	};
}
