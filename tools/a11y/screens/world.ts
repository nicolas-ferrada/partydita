// The faked server's side of the world, in the API's own shapes: the room's people and their
// sessions, what the API answers them, and the room each screen state opens in, with the game the
// games' fixtures say. The fixtures' people are the room's: Ana hosts, Beto plays on this screen,
// Caro and Dani play, and Zoe watches from the room's audience.
import {
	ACHIEVEMENTS,
	CONSENT_VERSION,
	DAILY_QUESTIONS,
	type AuthResult,
	type CommunityNight,
	type DiscordActivityLogin,
	type DailyQuestion,
	type DailyResult,
	type DailyStatus,
	type GameState,
	type LastResult,
	type Me,
	type MyProfile,
	type ProfileCard,
	type PublicPeople,
	type PublicUser,
	type RoomAudience,
	type RoomBots,
	type RoomMove,
	type RoomPlayer,
	type RoomRef,
	type RoomSession,
	type RoomTicket,
	type RoomView,
	type SelectedGame,
	type SessionClaims,
	type Shop,
	type SocketErrorCode,
	type StateMessage,
	type Welcome,
} from '@partydita/protocol';
import { ANA, BETO, CARO, DANI, SEATS, ZOE } from '../../../games/impostor/src/fixtures.ts';
import type { FakedDiscord } from '../discord.ts';
import type { Answer, FakedRoom, State, Step } from '../state.ts';

export { ANA, BETO, CARO, DANI, ZOE };

/** Someone in the room, as a game's fixtures seat them. */
export interface Person {
	readonly id: string;
	readonly name: string;
	readonly avatar: string | null;
	readonly bot: boolean;
	readonly away: boolean;
}

/** The room's players outside a game: the Impostor's fixtures', whose people every game shares. */
export const PEOPLE: readonly Person[] = SEATS;

const NAMES: Readonly<Record<string, string>> = {
	...Object.fromEntries(SEATS.map((seat) => [seat.id, seat.name])),
	[ZOE]: 'Zoe',
};

export const CODE = 'KMRT';
export const ROOM_ID = 'a11y'.repeat(16);
/**
 * A friend's room, whose code the player types in a room: its socket opens as any room's does, as
 * the state's room.
 */
export const FRIENDS_CODE = 'ZQWD';
export const FRIENDS_ID = 'f00d'.repeat(16);
/** The room of the Discord Activity a page opens in, which the server finds by its instance. */
export const ACTIVITY_ROOM: RoomRef = { roomId: 'ca11'.repeat(16), code: 'CALL' };
/** The player's own room, as the server gives it to a way there from a public room. */
export const HOME_ROOM: RoomRef = { roomId: 'f4a1'.repeat(16), code: 'HOME' };

/** The API's answers on the way into the Activity's room: finding it, and its socket's ticket. */
export const ACTIVITY_ANSWERS: readonly Answer[] = [
	{ method: 'POST', path: '/api/rooms/discord', status: 200, body: ACTIVITY_ROOM },
	{
		method: 'POST',
		path: `/api/rooms/${ACTIVITY_ROOM.roomId}/ticket`,
		status: 200,
		body: { ticket: 'a11y-ticket' } satisfies RoomTicket,
	},
];

/** Whose screen it is: Beto at the table, or Zoe in the room's audience. */
export type Viewer = 'player' | 'audience';

/**
 * How the device is signed in: as an account, as a guest, or as an account whose session lacks the
 * current terms, having accepted none, or earlier ones.
 */
export type Account = 'account' | 'guest' | 'noTerms' | 'earlierTerms';

// Terms accepted before this app's.
const EARLIER_CONSENT = '2026-10-03';

/** The terms version an account's session carries, if any. */
const consentOf = (account: Account): string | undefined =>
	account === 'noTerms'
		? undefined
		: account === 'earlierTerms'
			? EARLIER_CONSENT
			: CONSENT_VERSION;

const userOf = (id: string, kind: Account, character: string | null = null): PublicUser => ({
	id,
	name: NAMES[id] ?? id,
	kind: kind === 'guest' ? 'guest' : 'user',
	avatar: null,
	character,
	level: 7,
});

// A day from when the check runs: the app renews a session whose time is nearly up first.
const DAY_S = 86_400;

/**
 * A session token as the server signs it, read by the app without verifying it: its signature is
 * made up, and it carries the terms version given, if any. Without the current terms, the app asks
 * for them before anything else.
 */
export function tokenOf(user: PublicUser, consent: string | undefined): string {
	const now = Math.floor(Date.now() / 1000);
	const claims: SessionClaims = {
		aud: 'session',
		sub: user.id,
		name: user.name,
		kind: user.kind,
		lvl: user.level,
		...(user.character === null ? {} : { ch: user.character }),
		...(consent === undefined ? {} : { consent }),
		exp: now + DAY_S,
		rexp: now + 30 * DAY_S,
	};
	const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
	return `${part({ alg: 'HS256', typ: 'JWT' })}.${part(claims)}.c2lnbmVk`;
}

/**
 * The account's shop: the coins the profile says, the straw hat, the stripes and the cumbia bought,
 * the rest locked, by price, by a rank, by an achievement and by an event, in every slot, the gold
 * accent by its price, and the bow by its price.
 */
export const SHOP: Shop = {
	coins: 245,
	items: [
		{ item: 'accessory:straw', price: 100, wearable: true },
		{ item: 'accessory:flower', price: 100, wearable: false },
		{ item: 'accessory:headphones', price: 200, wearable: false },
		{ item: 'neck:scarf', price: 200, wearable: false },
		{ item: 'face:glasses', price: 200, wearable: false },
		{ item: 'accessory:tophat', price: 400, wearable: false },
		{ item: 'accessory:crown', rank: 'gold', wearable: false },
		{ item: 'face:mask', achievement: 'chameleon', wearable: false },
		{ item: 'neck:medal', event: 'night_winner', wearable: false },
		{ item: 'pattern:stripes', price: 100, wearable: true },
		{ item: 'pattern:dots', price: 100, wearable: false },
		{ item: 'accent:gold', price: 150, wearable: false },
		{ item: 'gesture:bow', price: 50, wearable: false },
		{ item: 'gesture:cumbia', price: 100, wearable: true },
	],
};

/** The account as the server says it, its shop with `coins`. */
const meOf = (user: PublicUser, coins: number): Me => ({
	user,
	avatar: { choice: 'initial', photos: [] },
	accounts: user.kind === 'guest' ? [] : [{ provider: 'discord' }, { provider: 'google' }],
	cosmetics: { ...SHOP, coins },
});

const GAME_TOTALS = [
	{ game: 'impostor', played: 12, won: 4, best: 9 },
	{ game: 'quiz', played: 6, won: 2, best: 7420 },
	{ game: 'rate', played: 3, won: 1, best: 14 },
];

const profileOf = (user: PublicUser): MyProfile => ({
	user,
	level: { xp: 420, level: user.level, into: 20, needed: 120 },
	founder: false,
	foundersOpen: true,
	coins: 245,
	played: 21,
	won: 7,
	favorite: 'impostor',
	games: GAME_TOTALS,
	// Half done, so that both kinds show.
	achievements: ACHIEVEMENTS.map(({ id, goal }, index) => ({
		id,
		done: index % 2 === 0,
		progress: index % 2 === 0 ? goal : Math.floor(goal / 2),
		goal,
	})),
	recent: [
		{ game: 'impostor', endedAt: Date.now() - 3_600_000, place: 1, won: true, players: 5 },
		{ game: 'quiz', endedAt: Date.now() - 7_200_000, place: 3, won: false, players: 4 },
	],
	playedWith: [
		{ id: ANA, name: 'Ana', avatar: null, games: 9 },
		{ id: CARO, name: 'Caro', avatar: null, games: 4 },
	],
});

const cardOf = (id: string): ProfileCard => ({
	user: userOf(id, 'account'),
	level: 7,
	founder: id === ANA,
	played: 21,
	won: 7,
	favorite: 'impostor',
	games: GAME_TOTALS,
	achievements: ['first_game', 'detective'],
});

// Two plays with each number of right answers, from none to every question.
const DAILY_DIST = Array.from({ length: DAILY_QUESTIONS + 1 }, () => 2);

// Today's Daily Trivia, not played yet, by a player who has played it before.
const dailyOf = (): DailyStatus => ({
	day: 42,
	endsAt: Date.now() + 6 * 3_600_000,
	played: null,
	streak: 3,
	stats: {
		played: DAILY_DIST.reduce((sum, plays) => sum + plays, 0),
		perfect: DAILY_DIST.at(-1) ?? 0,
		dist: DAILY_DIST,
		bestStreak: 5,
		bestScore: 4210,
	},
});

// Each question's category, text and answer, and a wrong option.
const DAILY_QUESTION_TEXTS = [
	['Geography', 'Which is the longest river in South America?', 'Amazon', 'Paraná'],
	['Science', 'What gas do plants take in to make their food?', 'Carbon dioxide', 'Oxygen'],
	['Art', 'Who painted The Two Fridas?', 'Frida Kahlo', 'Diego Rivera'],
	['Sports', 'How many players does a football team have on the field?', '11', '10'],
	['Music', 'Which instrument has 88 keys?', 'Piano', 'Organ'],
] as const;

/**
 * Today's Daily Trivia once started, with `step` of its questions closed, every other one right:
 * left halfway, or finished, with its questions and their answers.
 */
export function dailyPlayed(step: number): DailyStatus {
	const mask = Array.from({ length: step }, (_, index) => (index % 2 === 0 ? 2 ** index : 0));
	const hits = mask.filter((bit) => bit > 0).length;
	return {
		...dailyOf(),
		played: {
			mask: mask.reduce((sum, bit) => sum + bit, 0),
			hits,
			score: hits * 870,
			streak: 4,
			step,
			questions:
				step < DAILY_QUESTIONS
					? []
					: DAILY_QUESTION_TEXTS.map(([catName, text, answer]) => ({
							cat: 'x',
							catName,
							text,
							answer,
						})),
		},
		streak: 4,
	};
}

/**
 * Today's Daily Trivia as its last answer finishes it, every other question right, the wrong ones
 * Beto's own picks, and what it gave: a level up into a new rank, becoming a founder, and an
 * achievement.
 */
export function dailyFinished(): DailyResult {
	const { day, endsAt, stats, played } = dailyPlayed(DAILY_QUESTIONS);
	return {
		done: true,
		day,
		endsAt,
		mask: played?.mask ?? 0,
		hits: played?.hits ?? 0,
		score: played?.score ?? 0,
		streak: played?.streak ?? 0,
		results: DAILY_QUESTION_TEXTS.map(([catName, text, answer, wrong], index) => {
			const right = index % 2 === 0;
			return {
				cat: 'x',
				catName,
				text,
				options: [answer, wrong],
				pick: right ? 0 : 1,
				correct: 0,
				right,
				points: right ? 870 : 0,
			};
		}),
		progress: {
			game: 'daily',
			xp: 64,
			levelFrom: 4,
			level: 5,
			into: 12,
			needed: 90,
			unlocked: ['full_week'],
			coins: 42,
			founder: true,
		},
		stats: { ...stats, played: stats.played + 1 },
	};
}

/** The question a start answers, its options open at once and a minute to answer them. */
export const DAILY_QUESTION: DailyQuestion = {
	day: 42,
	index: 0,
	total: DAILY_QUESTIONS,
	question: {
		cat: 'x',
		catName: 'Geography',
		text: 'Which is the longest river in South America?',
		options: ['Amazon', 'Paraná', 'Orinoco', 'Magdalena'],
	},
	opensIn: 0,
	answerMs: 60_000,
	state: 'a11y-state',
};

/**
 * The entry's press, which gets Beto in as a guest with the current terms, wearing the character the
 * entry showed him, which the server keeps by its key, whichever it was, and his session's answers
 * from then on.
 */
export function guestEntryAnswers(): Answer[] {
	const user = userOf(BETO, 'guest');
	const entered: AuthResult = { session: tokenOf(user, CONSENT_VERSION), user };
	const wearing = userOf(BETO, 'guest', 'mint.beanie.pink');
	const dressed: AuthResult = { session: tokenOf(wearing, CONSENT_VERSION), user: wearing };
	return [
		{ method: 'POST', path: '/api/auth/guest', status: 200, body: entered },
		{ method: 'POST', path: '/api/account/profile', status: 200, body: dressed },
		...sessionAnswers(BETO, 'guest'),
	];
}

/**
 * The API's answers to the device's session: its renewal, the sign-in by code inside an Activity,
 * which also hands Discord's token, the account screen, the profiles and today's Daily Trivia. Its
 * player wears `character`, by its key, or none they chose, and the account's shop has `coins`.
 */
export function sessionAnswers(
	viewer: string,
	account: Account,
	character: string | null = null,
	coins = SHOP.coins,
): Answer[] {
	const user = userOf(viewer, account, character);
	const renewed: AuthResult = { session: tokenOf(user, consentOf(account)), user };
	const accepted: AuthResult = { session: tokenOf(user, CONSENT_VERSION), user };
	const inActivity: DiscordActivityLogin = { ...renewed, discordAccessToken: 'a11y-discord-token' };
	return [
		{ method: 'POST', path: '/api/auth/refresh', status: 200, body: renewed },
		{ method: 'POST', path: '/api/auth/discord', status: 200, body: inActivity },
		{ method: 'POST', path: '/api/account/consent', status: 200, body: accepted },
		{ method: 'GET', path: '/api/me', status: 200, body: meOf(user, coins) },
		{ method: 'GET', path: '/api/profile', status: 200, body: profileOf(user) },
		{ method: 'GET', path: '/api/daily', status: 200, body: dailyOf() },
		...Object.keys(NAMES).map((id): Answer => ({
			method: 'GET',
			path: `/api/profile/${id}/card`,
			status: 200,
			body: cardOf(id),
		})),
	];
}

/**
 * How many play in public rooms in each language now, as the server answers it where it doesn't
 * offer Portuguese, as production today: its way then shows in no room's panel.
 */
export const PUBLIC_PEOPLE: Answer = {
	method: 'GET',
	path: '/api/public-rooms',
	status: 200,
	body: { people: { es: 12, en: 3 } } satisfies PublicPeople,
};

/**
 * The API's answers on the way into the room: finding it by its code, giving it as a public room or
 * as the player's own, which the page asks for alike, and its socket's ticket; and how many
 * play in public rooms in each language, which the room's panel asks for.
 */
const ROOM_ANSWERS: readonly Answer[] = [
	PUBLIC_PEOPLE,
	{
		method: 'POST',
		path: '/api/rooms',
		status: 200,
		body: { roomId: ROOM_ID, code: CODE } satisfies RoomRef,
	},
	{
		method: 'GET',
		path: `/api/rooms/by-code/${CODE}`,
		status: 200,
		body: { roomId: ROOM_ID, code: CODE } satisfies RoomRef,
	},
	{
		method: 'POST',
		path: `/api/rooms/${ROOM_ID}/ticket`,
		status: 200,
		body: { ticket: 'a11y-ticket' } satisfies RoomTicket,
	},
];

/** The room's audience as everyone sees it, with nobody in it, unless told otherwise. */
export const NO_AUDIENCE: RoomAudience = {
	top: [],
	last: null,
	invite: null,
	first: false,
	count: 0,
	hands: [],
	seats: 0,
	hostPicks: false,
	closesWithStream: false,
};

/** The room a state opens in. */
export interface Room {
	/** Whose screen: Beto, one of the room's players, unless Zoe watches from its audience. */
	readonly viewer?: Viewer;
	/** Who hosts it: Ana, unless Beto does; nobody in a public room, which has no host. */
	readonly host?: string;
	/** Its players, in the order they came: the Impostor's fixtures' unless a game seats others. */
	readonly people?: readonly Person[];
	/** Those of them whose streamer mode is on. */
	readonly live?: readonly string[];
	/** Those of them on Partydita's team. */
	readonly team?: readonly string[];
	/** The game running, if any, and the viewer's private view of it. */
	readonly game?: GameState;
	readonly own?: unknown;
	/** The game the host picked in the lobby. */
	readonly selected?: SelectedGame;
	readonly lastResult?: LastResult;
	/** The room's audience, where it differs from an empty one. */
	readonly audience?: Partial<RoomAudience>;
	/** The room's bots, in the lobby. */
	readonly bots?: RoomBots;
	/** The server's clock as the socket opens: the fixtures' own, where a game sets it. */
	readonly clock?: number;
	/** Whether the room asks first at its door, where those in `live` stream. */
	readonly door?: boolean;
	/** Why the room refuses the player as they come in, if it does: nothing of it shows then. */
	readonly refused?: SocketErrorCode;
	/**
	 * Whether the page asks the server for it, with no room in its address, rather than open the room
	 * its link names: a public room, or the player's own where that's refused, both answered with it.
	 */
	readonly mine?: boolean;
	/**
	 * Whether it's a public room, where strangers meet, which says so in its view: it has no host,
	 * and anyone seated in it leads its flow.
	 */
	readonly public?: boolean;
	/** A public room's move to a fuller one, while its notice runs. */
	readonly move?: RoomMove;
	/** When a public room's lobby starts its game by itself, on the server's clock, while it counts. */
	readonly startAt?: number;
	/**
	 * In a public room, those of its people in its plaza: they watch the game running, if any. The
	 * others are at its table, as its bots always are.
	 */
	readonly plaza?: readonly string[];
	/** What the night's session adds to two games played, as its points and its final. */
	readonly session?: Partial<RoomSession>;
	/** The community's game night, which the view carries from a week before it until it ends. */
	readonly communityNight?: CommunityNight;
	/** Which room it is, where it isn't the one at `ROOM_ID` and `CODE`. */
	readonly at?: RoomRef;
	/** The drawings its game keeps, by their blob id, as the room gives them (`room.blob`). */
	readonly blobs?: Readonly<Record<string, string>>;
}

/**
 * The room a page with no link opens in: Beto alone in it, as a public room just opened gives it,
 * with no host, or the player's own, its host.
 */
export const OWN_ROOM: Room = {
	host: BETO,
	people: PEOPLE.filter(({ id }) => id === BETO),
	mine: true,
};

/** The room's view, as the server sends it to everyone. */
function viewOf(room: Room, seq: number): RoomView {
	const people = room.people ?? PEOPLE;
	const live = new Set(room.live ?? []);
	const team = new Set(room.team ?? []);
	const plaza = new Set(room.plaza ?? []);
	const players = people.map((person): RoomPlayer => ({
		id: person.id,
		name: person.name,
		role: room.game && plaza.has(person.id) ? 'spectator' : 'player',
		platform: person.bot ? 'bot' : 'web',
		avatar: person.avatar,
		character: null,
		level: person.bot ? null : 7,
		...(live.has(person.id) ? { live: true } : {}),
		...(team.has(person.id) ? { team: true } : {}),
		...(room.public && !plaza.has(person.id) ? { atTable: true } : {}),
	}));
	return {
		id: room.at?.roomId ?? ROOM_ID,
		code: room.at?.code ?? CODE,
		seq,
		step: 7,
		hostId: room.public ? null : (room.host ?? ANA),
		contentLocale: 'en',
		...(room.public ? { public: true } : {}),
		...(room.move ? { move: room.move } : {}),
		...(room.startAt !== undefined ? { startAt: room.startAt } : {}),
		players,
		selectedGame: room.selected ?? null,
		game: room.game ?? null,
		lastResult: room.lastResult ?? null,
		session: { played: 2, since: 0, awardsFrom: 3, ...room.session },
		audience: {
			...NO_AUDIENCE,
			...(room.viewer === 'audience' ? { count: 1 } : {}),
			...room.audience,
		},
		...(room.bots && !room.game ? { bots: room.bots } : {}),
		...(room.communityNight ? { communityNight: room.communityNight } : {}),
	};
}

// The view's number as the socket opens, and each change's after it.
const FIRST_SEQ = 12;

/** The room's first message on its socket, and what it asks at its door first, if anything. */
export function roomOf(room: Room): FakedRoom {
	const people = room.people ?? PEOPLE;
	const audience = room.viewer === 'audience';
	const welcome: Welcome = {
		t: 'welcome',
		you: audience ? ZOE : BETO,
		seq: FIRST_SEQ,
		serverTime: room.clock ?? 0,
		view: viewOf(room, FIRST_SEQ),
		private: room.own ?? null,
		online: people.filter((person) => !person.away).map((person) => person.id),
		...(audience ? { audience: { points: 3 } } : {}),
	};
	const door = room.door ? people.filter(({ id }) => room.live?.includes(id)) : [];
	return {
		code: room.at?.code ?? CODE,
		id: room.at?.roomId ?? ROOM_ID,
		clock: room.clock ?? 0,
		welcome,
		...(door.length > 0 ? { door: door.map(({ name }) => name) } : {}),
		...(room.refused === undefined ? {} : { refused: room.refused }),
		...(room.mine ? { mine: true } : {}),
		...(room.blobs ? { blobs: room.blobs } : {}),
	};
}

/** The room as it changes to `room`, as the server tells everyone in it. */
export function changeTo(room: Room): StateMessage {
	return {
		t: 'state',
		seq: FIRST_SEQ + 1,
		cid: null,
		by: null,
		events: [],
		view: viewOf(room, FIRST_SEQ + 1),
	};
}

// Every state keeps the 3D plaza off, as the player can, so that the 2D plaza, which the check can
// audit, shows in its place. The 3D plaza's canvas has nothing for screen readers to read.
const PLAZA_OFF = { 'partydita.graphics': 'off' };

/** What a state sets up, beyond its name and what shows. */
export interface Setup {
	/** How the device is signed in, or not at all. */
	readonly account?: Account | null;
	/**
	 * The room it opens in: the player's own unless a link names another, wherever the device is
	 * signed in.
	 */
	readonly room?: Room;
	/** What else the device keeps, by its key in local storage. */
	readonly storage?: Readonly<Record<string, string>>;
	/** The API's answers that differ from the usual, which go first. */
	readonly answers?: readonly Answer[];
	readonly steps?: readonly Step[];
	/** What opened the layer the state shows, where it isn't its last press. */
	readonly opener?: State['opener'];
	/** The character the player chose, by its key, where they chose one. */
	readonly character?: string;
	/** The coins the account's shop says, where they're fewer than the profile's. */
	readonly coins?: number;
	/** The other rooms the page may go to from its room, each `at` its own. */
	readonly rooms?: readonly Room[];
	/** Where the page opens as a Discord Activity, with Discord faked around it. */
	readonly discord?: FakedDiscord;
	/** The source of the link that opens the page, where one says it. */
	readonly from?: string;
}

/** A screen state: the device, the API and the room, from what it sets up. */
export function stateOf(name: string, shows: State['shows'], setup: Setup = {}): State {
	const account = setup.account === undefined ? 'account' : setup.account;
	const room = setup.room ?? (account === null ? undefined : OWN_ROOM);
	const viewer = room?.viewer === 'audience' ? ZOE : BETO;
	const character = setup.character ?? null;
	return {
		name,
		session:
			account === null ? null : tokenOf(userOf(viewer, account, character), consentOf(account)),
		storage: { ...PLAZA_OFF, ...setup.storage },
		answers: [
			...(setup.answers ?? []),
			...(account === null ? [] : sessionAnswers(viewer, account, character, setup.coins)),
			...(room ? ROOM_ANSWERS : []),
		],
		room: room && roomOf(room),
		...(setup.rooms ? { rooms: setup.rooms.map(roomOf) } : {}),
		...(setup.discord ? { discord: setup.discord } : {}),
		...(setup.from ? { from: setup.from } : {}),
		steps: setup.steps ?? [],
		shows,
		...(setup.opener ? { opener: setup.opener } : {}),
	};
}
