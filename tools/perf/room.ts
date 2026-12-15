// The server, faked in the page by Playwright, for a session in a room: the player, signed in and
// hosting, in a room of 12 with one other person and 10 of the room's bots, which stroll the plaza
// by themselves, and the API's calls that session makes. The check starts and ends games in the
// room as the server would. The other person can open the room too, in a page of their own, and the
// room passes their walks and plaza moments between the two, as the server does, its piñata's count
// included. The answers follow the API's contract, which the tests check them against.
import type { BrowserContext, WebSocketRoute } from 'playwright-core';
import type { GameOf, GameRun } from './games.ts';

const ME = 'p-me';
const OTHER = 'p-other';
const BOTS = Array.from({ length: 10 }, (_, i) => `@bot:${i + 1}`);
/** The room's members: the player, the other person, then the bots. */
export const MEMBERS = [ME, OTHER, ...BOTS];
/** The room's people besides the player, each of whom takes a plaza walker's place, as no bot does. */
export const OTHER_PEOPLE = [OTHER];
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

/**
 * How many hits break the faked room's piñata, and how long until the next one hangs: short, so that
 * the soak breaks one again and again without waiting.
 */
export const PINATA_HITS = 10;
const PINATA_WAIT_MS = 3_000;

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

/**
 * A session's token as the API signs it, for the player or, with `as` 1, the other person: the app
 * reads its claims, never its signature.
 */
export function sessionToken(now: number, as = 0): string {
	const seconds = Math.floor(now / 1000);
	const user = userOf(as);
	const claims = {
		aud: 'session',
		sub: user.id,
		name: user.name,
		kind: user.kind,
		av: user.avatar,
		lvl: user.level,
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

/**
 * The answer to an API call the session makes, by its path, for the player or, with `as` 1, the
 * other person, or undefined for any other.
 */
export function apiAnswer(pathname: string, now: number, as = 0): unknown {
	const user = userOf(as);
	switch (pathname) {
		case '/api/auth/refresh':
			return { session: sessionToken(now, as), user };
		// A public room or the player's own, which the page asks for with no room in its address, or as
		// it leaves one: the room the check holds, whose host they are, either way.
		case '/api/rooms':
		case `/api/rooms/by-code/${CODE}`:
			return { roomId: ROOM_ID, code: CODE };
		case `/api/rooms/${ROOM_ID}/ticket`:
			return { ticket: 'perf-ticket' };
		// How many play in public rooms in each language, which the room's panel shows beside its
		// ways to them, from a private room too.
		case '/api/public-rooms':
			return { people: { es: 12, en: 3 } };
		case '/api/me':
			return { user, avatar: { choice: user.avatar, photos: [] }, accounts: [] };
		case '/api/profile':
			return {
				user,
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
			closesWithStream: false,
		},
	};
}

/**
 * The plaza's toys as the faked room has them: the piñata's count, and when the next one hangs; and
 * the ball's last kick, with when the room took it, once anyone kicked it.
 */
export interface FakeToys {
	hits: number;
	next: number | null;
	kick?: {
		readonly ball: unknown;
		readonly dir: unknown;
		readonly power: unknown;
		readonly at: number;
	};
}

/**
 * The room's first message on a socket, to the player or, with `as` 1, the other person: everything,
 * with the game running, if any, the plaza's piñata, and the ball's last kick, if anyone kicked it.
 */
export function welcome(
	game: GameRun | null,
	seq: number,
	now: number,
	as = 0,
	toys: FakeToys = { hits: 0, next: null },
): unknown {
	const broken = toys.next !== null && now < toys.next;
	return {
		t: 'welcome',
		you: MEMBERS[as] ?? ME,
		seq,
		serverTime: now,
		view: roomView(game, seq),
		private: game?.own ?? null,
		online: MEMBERS,
		toys: {
			pinata: broken
				? { hits: PINATA_HITS, of: PINATA_HITS, next: toys.next }
				: { hits: toys.hits, of: PINATA_HITS },
			...(toys.kick ? { kick: toys.kick } : {}),
		},
	};
}

/** A message as a page sends it. */
interface Sent {
	readonly t?: string;
	readonly cid?: string;
	readonly kind?: string;
	readonly [field: string]: unknown;
}

/**
 * What the room passes on of a plaza moment from member `id`, as the contract says, and to whom: a
 * gesture or a phrase to the others, and the toys' to everyone, the piñata's count and the ball's last
 * kick kept in `toys`.
 * A hit while no piñata hangs is refused to its sender, and a kind the room doesn't take, dropped.
 */
export function relayMoment(
	id: string,
	sent: Sent,
	toys: FakeToys,
	now: number,
): { readonly to: 'others' | 'all' | 'sender'; readonly message: unknown } | null {
	const { kind } = sent;
	switch (kind) {
		case 'gesture':
			return { to: 'others', message: { t: 'plaza', id, kind, gesture: sent['gesture'] } };
		case 'phrase':
			return { to: 'others', message: { t: 'plaza', id, kind, phrase: sent['phrase'] } };
		case 'kick': {
			const { ball, dir, power } = sent;
			toys.kick = { ball, dir, power, at: now };
			return { to: 'all', message: { t: 'plaza', id, kind, ball, dir, power } };
		}
		case 'hit':
			if (toys.next !== null && now < toys.next) {
				return { to: 'sender', message: { t: 'err', cid: sent.cid, code: 'no_pinata' } };
			}
			if (toys.next !== null) toys.hits = 0;
			toys.next = null;
			toys.hits += 1;
			if (toys.hits < PINATA_HITS) {
				return { to: 'all', message: { t: 'plaza', id, kind, hits: toys.hits, of: PINATA_HITS } };
			}
			toys.next = now + PINATA_WAIT_MS;
			return { to: 'all', message: { t: 'plaza', id, kind: 'break', next: toys.next } };
		default:
			return null;
	}
}

export interface FakeRoom {
	/**
	 * Answers the page's calls to the API and its room's socket, before the page opens: the player's,
	 * or with `as` 1, the other person's, in the same room.
	 */
	install(context: BrowserContext, as?: number): Promise<void>;
	/** Starts a game, built for the room's members at the server's time, as the room does. */
	start(game: GameOf): void;
	/** Ends the game, back to the lobby. */
	end(): void;
	/**
	 * Passes on a kick of the plaza's ball from the other person, as the room does: to everyone, and
	 * kept as the ball's last.
	 */
	kick(ball: readonly [number, number], dir: number, power: number): void;
	/**
	 * A swing at the piñata from the room's other person, as if from their own page, which every page
	 * in the room hears as the room passes it on. Says whether it broke it.
	 */
	hitPinata(): boolean;
	/** The API's calls the fake had no answer for, which the session may have needed. */
	readonly unanswered: readonly string[];
}

export function fakeRoom(): FakeRoom {
	let seq = 10;
	let game: GameRun | null = null;
	// Each socket, with whose it is.
	const sockets = new Map<WebSocketRoute, string>();
	const toys: FakeToys = { hits: 0, next: null };
	const unanswered: string[] = [];
	const send = (message: unknown): void => {
		for (const socket of sockets.keys()) socket.send(JSON.stringify(message));
	};
	/** Passes on what `from` sent: to the others, to everyone, or back to it alone. */
	const pass = (from: WebSocketRoute, to: 'others' | 'all' | 'sender', message: unknown): void => {
		for (const socket of sockets.keys()) {
			if (to === 'all' || (to === 'others') === (socket !== from)) {
				socket.send(JSON.stringify(message));
			}
		}
	};
	const change = (next: GameRun | null): void => {
		game = next;
		seq += 1;
		send({ t: 'state', seq, cid: null, by: null, events: [], view: roomView(game, seq) });
		send({ t: 'private', seq, data: game?.own ?? null });
	};
	return {
		unanswered,
		async install(context, as = 0) {
			const you = MEMBERS[as] ?? ME;
			await context.route('**/api/**', (route) => {
				const { pathname } = new URL(route.request().url());
				const json = (status: number, body: unknown) =>
					route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
				// The error reporter's relay takes whatever comes.
				if (pathname.startsWith('/api/errors/')) return json(200, {});
				const refused = API_OFF[pathname];
				if (refused !== undefined) return json(404, { error: refused });
				const body = apiAnswer(pathname, Date.now(), as);
				if (body !== undefined) return json(200, body);
				unanswered.push(pathname);
				return json(404, { error: 'not_found' });
			});
			await context.routeWebSocket(/\/api\/rooms\/[^/]+\/ws/, (socket) => {
				sockets.set(socket, you);
				socket.onClose(() => sockets.delete(socket));
				socket.onMessage((raw) => {
					const message = JSON.parse(String(raw)) as Sent;
					if (message.t === 'hb') socket.send(JSON.stringify({ t: 'hb_ack' }));
					else if (message.t === 'ping') {
						socket.send(JSON.stringify({ t: 'pong', cid: message.cid, now: Date.now() }));
					} else if (message.t === 'hello' || message.t === 'join') {
						socket.send(JSON.stringify(welcome(game, seq, Date.now(), as, toys)));
					} else if (message.t === 'act' && message.cid !== undefined) {
						socket.send(JSON.stringify({ t: 'ack', cid: message.cid }));
					} else if (message.t === 'walk') {
						const { t, ...walk } = message;
						pass(socket, 'others', { t, id: you, ...walk });
					} else if (message.t === 'plaza') {
						const relayed = relayMoment(you, message, toys, Date.now());
						if (relayed) pass(socket, relayed.to, relayed.message);
					}
				});
				socket.send(JSON.stringify(welcome(game, seq, Date.now(), as, toys)));
			});
		},
		start(build) {
			change(build(MEMBERS, Date.now()));
		},
		end() {
			change(null);
		},
		kick(ball, dir, power) {
			const kick = { t: 'plaza', kind: 'kick', ball, dir, power };
			const relayed = relayMoment(MEMBERS[1] ?? ME, kick, toys, Date.now());
			if (relayed) send(relayed.message);
		},
		hitPinata() {
			const relayed = relayMoment(MEMBERS[1] ?? ME, { t: 'plaza', kind: 'hit' }, toys, Date.now());
			if (relayed === null || relayed.to === 'sender') return false;
			send(relayed.message);
			return (relayed.message as { kind?: string }).kind === 'break';
		},
	};
}
