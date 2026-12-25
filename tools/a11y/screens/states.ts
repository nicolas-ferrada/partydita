// The screen states the accessibility check audits, as data: a line each, named by its screen and
// then its part. Each says what it sets up (world.ts) and what shows once it's reached. The games'
// views are their fixtures': Beto plays on this screen, Ana hosts, and Zoe watches from the room's
// audience. Adding a screen, or a game's phase, is a line here.
import {
	CHARACTER_ACCESSORIES,
	CHARACTER_FACES,
	CHARACTER_NECKS,
	CHARACTER_PATTERNS,
	DAILY_QUESTIONS,
	DILEMMA_PRESETS,
	HIDDEN_WORD_AUTO_MAX_SECONDS,
	HIDDEN_WORD_PRESETS,
	QUIZ_PRESETS,
	RATE_PRESETS,
	RATE_RESULT_SECONDS,
	RATE_REVEAL_SECONDS,
	TUTTI_FRUTTI_CLASSIC,
	TUTTI_FRUTTI_PRESETS,
	type DailyInstall,
	type DailyStatus,
	type GameState,
} from '@partydita/protocol';
import * as awards from '../../../games/awards/src/fixtures.ts';
import * as cambio from '../../../games/cambio/src/fixtures.ts';
import * as dilemma from '../../../games/dilemma/src/fixtures.ts';
import * as doodleChain from '../../../games/doodle_chain/src/fixtures.ts';
import * as hiddenWord from '../../../games/hidden_word/src/fixtures.ts';
import * as impostor from '../../../games/impostor/src/fixtures.ts';
import * as quiz from '../../../games/quiz/src/fixtures.ts';
import * as rate from '../../../games/rate/src/fixtures.ts';
import * as shuffle from '../../../games/shuffle/src/fixtures.ts';
import * as tuttiFrutti from '../../../games/tutti_frutti/src/fixtures.ts';
import * as twentyOne from '../../../games/twenty_one/src/fixtures.ts';
import type { Answer, Named, State, Step } from '../state.ts';
import {
	ACTIVITY_ANSWERS,
	ACTIVITY_ROOM,
	ANA,
	BETO,
	CARO,
	CODE,
	changeTo,
	DAILY_QUESTION,
	DANI,
	dailyFinished,
	dailyPlayed,
	FRIENDS_CODE,
	FRIENDS_ID,
	guestEntryAnswers,
	HOME_ROOM,
	OWN_ROOM,
	PEOPLE,
	PUBLIC_PEOPLE,
	ROOM_ID,
	sessionAnswers,
	SHOP,
	stateOf,
	ZOE,
	type Person,
	type Room,
} from './world.ts';

// --- What shows ----------------------------------------------------------------------------------

/** A game's screen, once its module has drawn it at the table. */
const GAME = '.stage .frame';
/** A game's lobby, once its module has drawn it at the table. */
const LOBBY = '.lobby:not([hidden]) > *';
/**
 * The image in the share sheet, once it's drawn on the device: the sheet shows before it, while it's
 * drawn, and the button that shares it comes with it. Walked before, the keyboard could read the
 * sheet without the button and the d-pad with it, a moment later.
 */
const SHARED_IMAGE = '[role="dialog"] .share img';

const named = (name: Named['name'], role: Named['role'] = 'heading', values?: Named['values']) =>
	({ name, role, ...(values ? { values } : {}) }) as const satisfies Named;

/** Presses a button by its name. */
const press = (name: Named['name'], values?: Named['values']): Step => ({
	press: { name, ...(values ? { values } : {}) },
});

// The steps into the screens over the plaza: Play, from the bar at its foot, which sits the player at
// the table; Profile, beside it; the room's chip at the top; and the gear.
const SIT: Step = { press: 'button.play' };
/** The room's panel, from the room's chip, by its mark: its name goes on with how many are in it. */
const OPEN_ROOM: Step = { press: 'button.chip.room' };
const OPEN_SETTINGS = press('settings.title');
/** A setting's row in the settings, by the end of its id: its name says what it's set to too. */
const openSetting = (which: 'language' | 'sound' | 'graphics' | 'size' | 'streamer'): Step => ({
	press: `[role="dialog"] [id$="-${which}"]`,
});
/**
 * Among the settings' languages, the first one that isn't on screen, nor English, the faked rooms'
 * language: every look switches to another than both.
 */
const OTHER_LANGUAGE =
	'[role="dialog"] [role="radiogroup"] label:has(input:not(:checked)):not(:has([lang="en"]))';
/**
 * A setting's step's round Back, in Close's place, by its place too, as its name follows the language
 * just picked.
 */
const BACK_TO_SETTINGS: Step = { press: '[role="dialog"] .head button.round' };
/** The settings' way to a public room in the language picked, by its place, as its words follow it. */
const SETTINGS_WAY = '[role="dialog"] .public > button';
/**
 * A room's panel's ways to other rooms, a public room's or a private room's to public rooms, by
 * their place, as their words follow the language.
 */
const OTHER_ROOMS = '[role="dialog"] section.other';
/** How many play in public rooms in a language, at the end of its way in the panel. */
const PEOPLE_COUNT = `${OTHER_ROOMS} .way .chip`;
/** Profile, by its mark: its name goes on with the player's level and coins. */
const OPEN_PROFILE: Step = { press: 'button.tab.profile' };
// The gestures and quick phrases, from Emotes: in the bar or the dock, and among a table's buttons.
const OPEN_MOMENTS = press('moments.short');
const EDIT_ACCOUNT = press('profile.edit');
/** The profile's row for the Shop, by the end of its id: its name says what the character is too. */
const SHOP_ROW = '[role="dialog"] [id$="-shop"]';
const OPEN_SHOP: Step = { press: SHOP_ROW };
/** What the Shop offers for each piece a character wears, in the picker's order. */
const PIECE_LISTS = {
	accessory: CHARACTER_ACCESSORIES,
	face: CHARACTER_FACES,
	neck: CHARACTER_NECKS,
	pattern: CHARACTER_PATTERNS,
} as const;
/** The Shop's tab of each piece, a radio among its tabs, by its title. */
const PIECE_TABS = {
	accessory: 'account.characterHead',
	face: 'account.characterFace',
	neck: 'account.characterNeck',
	pattern: 'account.characterPattern',
} as const;
/**
 * The Shop's `name` of `piece`, on its piece's tab, at its place in the piece's list, which the
 * picker follows, among its group's radios, which are named after the piece.
 */
const pickPiece = <P extends keyof typeof PIECE_LISTS>(
	piece: P,
	name: (typeof PIECE_LISTS)[P][number],
): Step[] => {
	const place = (PIECE_LISTS[piece] as readonly string[]).indexOf(name) + 1;
	return [
		{ press: named(PIECE_TABS[piece], 'radio') },
		{ press: `[role="dialog"] .pills > label:nth-child(${place}) input[name$="-${piece}"]` },
	];
};
/** The Shop's gestures' tab. */
const GESTURES_TAB: Step = { press: named('moments.gestures', 'radio') };
/** Pieces the faked shop sells that the player doesn't own. */
const FLOWER = 'accessory:flower';
const GLASSES = 'face:glasses';
const DOTS = 'pattern:dots';
/** The gesture the faked shop sells that the player doesn't own. */
const BOW = 'gesture:bow';
/** The bow, on the Shop's gestures' tab, after the five every player has. */
const PICK_BOW: Step = {
	press: '[role="dialog"] .pills > label:nth-child(6) input[name$="-gesture"]',
};
/** The bow in the gestures' sheet, by its price's mark: its name goes on with its price. */
const LOCKED_GESTURE = '[role="dialog"] .choice.locked';
/** Pressed, it opens the Shop over the sheet, on the bow. */
const PRESS_LOCKED_GESTURE: Step = { press: LOCKED_GESTURE };
const priceOf = (item: string): number => SHOP.items.find((line) => line.item === item)?.price ?? 0;
/** Fewer coins than the bow costs. */
const FEW_COINS = 20;
/**
 * The row for the achievements, on "Your profile" or a member's card, by the end of its id: its name
 * says how many are unlocked too.
 */
const OPEN_ACHIEVEMENTS: Step = { press: '[role="dialog"] [id$="-achievements"]' };
/**
 * "Share the night", under the night's table, in the game's own words: the first of the game's end's
 * actions, and the only one for a player who doesn't host.
 */
const SHARE_NIGHT: Step = { press: '.end .actions button' };

// --- The shell -----------------------------------------------------------------------------------

// A newer build than any the check builds, for the version's notice.
const NEWER_BUILD = {
	method: 'GET',
	path: '/version.json',
	status: 200,
	body: { build: Number.MAX_SAFE_INTEGER },
} as const;
// Past the version's watch, which looks once a minute.
const A_MINUTE_LATER: Step = { later: 61_000 };

/** A room with Ana hosting, and the last game's podium. */
const LOBBY_ROOM: Room = {
	lastResult: {
		gameId: 'impostor',
		scores: { [ANA]: 5, [BETO]: 4, [CARO]: 2 },
		winners: [ANA],
		at: 0,
	},
};

/**
 * Five games into the night: Ana leads its points by three, two games before its final, which Gus
 * scored in before he left.
 */
const NIGHT: NonNullable<Room['session']> = {
	played: 5,
	points: { [ANA]: 12, [BETO]: 9, [CARO]: 4, 'a11y-gus': 2 },
	leaders: [ANA],
	finalIn: 2,
	names: { 'a11y-gus': 'Gus' },
};

/** The same night with the next game its final, Ana tied with Gus, who left, at the top. */
const NIGHT_FINAL_NEXT: NonNullable<Room['session']> = {
	...NIGHT,
	points: { ...NIGHT.points, 'a11y-gus': 12 },
	leaders: [ANA, 'a11y-gus'],
	finalIn: 0,
	final: true,
};

/** The same, hosted by Beto, with two in its audience. */
const HOSTED_ROOM: Room = { ...LOBBY_ROOM, host: BETO, audience: { count: 2, hands: [] } };

/** The same lobby in a public room, where strangers meet: it has no host. */
const PUBLIC_ROOM: Room = { ...LOBBY_ROOM, public: true };

/** The room's bots, as the API names them, each a member who is a bot. */
const BOTS: readonly Person[] = ['Pixel', 'Nova', 'Turbo'].map((name, index) => ({
	id: `@bot:${index + 1}`,
	name,
	avatar: null,
	bot: true,
	away: false,
}));

/**
 * The Zapping a public room always plays, as the API's contract says: the normal one, at its
 * defaults, every game, five rounds and the last one double.
 */
const PUBLIC_ZAPPING: NonNullable<Room['selected']> = {
	id: 'shuffle',
	options: { stages: 5, games: [], doubleLast: true },
};

/**
 * A public room just opened, as the API's contract gives it: Beto alone in it with the three bots
 * it seats by itself, listed after him, and the Zapping it plays.
 */
const PUBLIC_WITH_BOTS: Room = {
	public: true,
	people: [...PEOPLE.filter(({ id }) => id === BETO), ...BOTS],
	selected: PUBLIC_ZAPPING,
	bots: { max: 4, seats: BOTS.length, humansOnly: [] },
};

/**
 * The same, about to take its people to a fuller public room of six, Caro staying: its time far
 * enough ahead that its seconds still count while the check walks it.
 */
const MOVING_ROOM: Room = {
	...PUBLIC_ROOM,
	move: { people: 6, until: 10 * 60_000, stay: [CARO] },
};

/**
 * The same public room counting down to start its Zapping by itself, as those at its table see it:
 * its time far enough ahead that its seconds still count while the check walks it.
 */
const COUNTING_ROOM: Room = { ...PUBLIC_ROOM, selected: PUBLIC_ZAPPING, startAt: 60_000 };
/** The same with Beto in its plaza, as he comes in, the others at its table. */
const COUNTING_PLAZA: Room = { ...COUNTING_ROOM, plaza: [BETO] };
/** The same before Dani arrived. */
const BEFORE_DANI: Room = { ...COUNTING_ROOM, people: PEOPLE.filter(({ id }) => id !== DANI) };
const DANI_ARRIVED: Step = { send: changeTo(COUNTING_ROOM) };
/** The same in the plaza, before Dani arrived, and as she does. */
const BEFORE_DANI_PLAZA: Room = { ...BEFORE_DANI, plaza: [BETO] };
const DANI_ARRIVED_PLAZA: Step = { send: changeTo(COUNTING_PLAZA) };
/** A device whose player sat at a table before, so that the first-time tip over Play is gone. */
const TIP_SEEN = { 'partydita.playTip': 'seen' };
/** The chip over Play in the plaza, which joins a public room's game. */
const PLAZA_JOIN = '.over .join button.chip';

// The community's game night, as the view carries it two days before it starts, on a Friday at
// 23:00 on the server's clock, for three hours; and as it's on, an hour after it started.
const HOUR_MS = 3_600_000;
const NIGHT_AT = Date.UTC(2026, 11, 18, 23);
const COMMUNITY_NIGHT = { at: NIGHT_AT, ends: NIGHT_AT + 3 * HOUR_MS };
const BEFORE_NIGHT: Room = {
	...LOBBY_ROOM,
	communityNight: COMMUNITY_NIGHT,
	clock: NIGHT_AT - 48 * HOUR_MS,
};
const NIGHT_ON: Room = { ...BEFORE_NIGHT, clock: NIGHT_AT + HOUR_MS };
/**
 * The night's bubble over Play, with `then` in it, which a page laid out too short for it leaves
 * out, as it does the first-time tip.
 */
const nightBubble = (then = '') =>
	`html:not([data-short~='500']) .over section.night ${then}, html[data-short~='500'] button.play`;

/** The same public room at the Impostor's podium, Beto seated in the game. */
const PUBLIC_PODIUM: Room = {
	...PUBLIC_ROOM,
	game: { id: 'impostor', phase: 'game_over', deadline: 60_000, view: impostor.VIEWS.game_over },
};
/**
 * The player's own room, as the server gives it as the podium comes, for the card that invites the
 * family: the page opens the public room by its link, so this is the one room it asks for.
 */
const FAMILY_ROOM: Answer = {
	method: 'POST',
	path: '/api/rooms',
	status: 200,
	body: HOME_ROOM,
};
/** The public room's lobby, with the Zapping it plays. */
const PUBLIC_LOBBY: Room = { ...PUBLIC_ROOM, selected: PUBLIC_ZAPPING };

/** The room of the Discord Activity the page opens in, Beto alone in it, as his own would be. */
const ACTIVITY_ALONE: Room = { ...OWN_ROOM, at: ACTIVITY_ROOM };
/** Inside the Activity, alone in it, as Discord says. */
const IN_ACTIVITY_ALONE = {
	room: ACTIVITY_ALONE,
	answers: ACTIVITY_ANSWERS,
	discord: { people: 1 },
} as const;
/** The Activity's room in a server's channel, five games into the night. */
const CHANNEL_NIGHT = { at: ACTIVITY_ROOM, mine: true, session: NIGHT } as const;
/** The page opened as an Activity there with friends, whose server brings the Daily Trivia's link. */
const IN_CHANNEL = {
	answers: [
		...ACTIVITY_ANSWERS,
		{
			method: 'POST',
			path: '/api/daily/install',
			status: 200,
			body: { url: 'https://discord.com/oauth2/authorize' } satisfies DailyInstall,
		},
	],
	discord: { people: 3 },
} as const;
// Once the Activity's room has Beto in it, past the while a player waits alone there before the
// offer of a public room.
const ALONE_A_WHILE: readonly Step[] = [{ send: changeTo(ACTIVITY_ALONE) }, { later: 20_000 }];

/**
 * The same, with three in its audience and a seat to give: Zoe asked to play, and two have points
 * on its top.
 */
const CROWDED_ROOM: Room = {
	...HOSTED_ROOM,
	audience: {
		count: 3,
		hands: [{ id: ZOE, name: 'Zoe', avatar: null }],
		top: [
			{ id: 'a11y-eli', name: 'Eli', points: 3 },
			{ id: 'a11y-fede', name: 'Fede', points: 1 },
		],
		seats: 1,
		hostPicks: true,
	},
};

/** The Impostor's first step, with Beto seated and a civilian. */
const ROLE_REVEAL: Pick<Room, 'game' | 'own'> = {
	game: {
		id: 'impostor',
		phase: 'role_reveal',
		deadline: 60_000,
		view: impostor.VIEWS.role_reveal,
	},
	own: impostor.PRIVATE.civilian(),
};

/**
 * The public room playing the Impostor, Beto in its plaza: he came in mid-game, or stood up
 * from its table.
 */
const PUBLIC_PLAYING: Room = { ...PUBLIC_ROOM, ...ROLE_REVEAL, own: null, plaza: [BETO] };

/** Ana streams, and the door that going live turned on is on, which closes with the stream. */
const STREAMING: Pick<Room, 'live' | 'audience'> = {
	live: [ANA],
	audience: { first: true, closesWithStream: true, hostPicks: true, count: 1, seats: 1 },
};

/** Ana's stream ended: the door it opened is off, and the host no longer picks who plays. */
const STREAM_ENDED: Pick<Room, 'live' | 'audience'> = {
	live: [],
	audience: { first: false, closesWithStream: false, hostPicks: false, count: 1, seats: 1 },
};

/** The Impostor's first step, as Zoe watches it from the room's audience. */
const WATCHED_ROLE_REVEAL: Pick<Room, 'game' | 'viewer'> = {
	game: {
		id: 'impostor',
		phase: 'role_reveal',
		deadline: 60_000,
		view: impostor.seatedView('role_reveal'),
	},
	viewer: 'audience',
};

/**
 * The public room playing the Impostor, full, as Zoe comes into it: its audience, in her plaza, which
 * the game doesn't take her from.
 */
const PUBLIC_WATCHED: Room = { ...PUBLIC_ROOM, ...WATCHED_ROLE_REVEAL };

/** Beto's own answer to a GET, still on its way, which the state shows the wait for. */
function heldGet(path: string): Answer {
	const answer = sessionAnswers(BETO, 'account').find((each) => each.path === path);
	if (!answer) throw new Error(`No answer to hold for ${path}`);
	return { ...answer, held: true };
}

// "Join with a code" in the room's panel: the friend's room's code typed, and "Join" pressed.
const JOIN_FRIENDS: readonly Step[] = [
	{ type: { into: named('room.joinWithCode', 'textbox'), text: FRIENDS_CODE.toLowerCase() } },
	press('room.join'),
];
/** The friend's room found by its code, and its socket's ticket. */
const FRIENDS_ROOM: readonly Answer[] = [
	{
		method: 'GET',
		path: `/api/rooms/by-code/${FRIENDS_CODE}`,
		status: 200,
		body: { roomId: FRIENDS_ID, code: FRIENDS_CODE },
	},
	{
		method: 'POST',
		path: `/api/rooms/${FRIENDS_ID}/ticket`,
		status: 200,
		body: { ticket: 'a11y-friends-ticket' },
	},
];

/** The public room the page asks for with no link, its answer still on its way. */
const ROOM_LATER: Answer = {
	method: 'POST',
	path: '/api/rooms',
	status: 200,
	body: { roomId: ROOM_ID, code: CODE },
	held: true,
};

/**
 * The public room refused as the page asks for it, and then the player's own, which the page asks
 * for next, and again as Play or "Try again" does: too many rooms lately. Where the page opens a
 * room by its link, the way from it to a public room or to the player's own is refused the same.
 */
const ROOM_REFUSED: Answer = {
	method: 'POST',
	path: '/api/rooms',
	status: 429,
	body: { error: 'too_many_rooms' },
};

// --- A suspended account -------------------------------------------------------------------------

/**
 * A suspended account's answer, at every way into a room: until when, in milliseconds, or `null`
 * for good, and why.
 */
const suspendedFor = (path: string, until: number | null, reason: string): Answer => ({
	method: 'POST',
	path,
	status: 403,
	body: { error: 'banned', until, reason },
});
/** In three days, on the page's own clock. */
const IN_THREE_DAYS = Date.now() + 3 * 86_400_000;
/** The answer to the room the page asks for at its start, a public one or the player's own. */
const SUSPENDED: Answer = suspendedFor('/api/rooms', IN_THREE_DAYS, 'drawing');

// --- The Daily Trivia, from the plaza's chip -----------------------------------------------------

// Where the player's own room couldn't come, Friends opens by itself to say why: its "Close" leaves
// the plaza with the Daily Trivia's chip in the room's chip's place. Its round button, by its place:
// the veil is named "Close" too, and a press in its middle lands on the sheet where it's that wide.
const CLOSE_FRIENDS: Step = { press: '[role="dialog"] .head button.round' };

const dailyStatus = (status: DailyStatus): Answer => ({
	method: 'GET',
	path: '/api/daily',
	status: 200,
	body: status,
});
const DAILY_START: Answer = {
	method: 'POST',
	path: '/api/daily/start',
	status: 200,
	body: DAILY_QUESTION,
};
// The same question, read for longer than the check waits, so that it's still "Get readyâ€¦".
const DAILY_READING: Answer = { ...DAILY_START, body: { ...DAILY_QUESTION, opensIn: 600_000 } };
// The last question, whose answer finishes the play with what it gave.
const DAILY_LAST: Answer = {
	...DAILY_START,
	body: { ...DAILY_QUESTION, index: DAILY_QUESTIONS - 1 },
};
const DAILY_FINISHED: Answer = {
	method: 'POST',
	path: '/api/daily/answer',
	status: 200,
	body: dailyFinished(),
};
// What opens it in the plaza where the player's own room couldn't come: its chip at the top, on a
// phone and a computer alike. Found by its place: a search by role skips what's hidden, as the chip
// under the screen it opened.
const PLAZA_DAILY = 'button.daily-chip';
const OPEN_PLAZA_DAILY: Step = { press: PLAZA_DAILY };
/** The chip's way to the Daily Trivia, with no room to be in. */
const NO_HOME = { answers: [ROOM_REFUSED], steps: [CLOSE_FRIENDS, OPEN_PLAZA_DAILY] } as const;
// The card on the room's panel, in Friends.
const OPEN_DAILY = press('daily.cardStart');
// The screen's own "Play", and its "Close", rather than the card's.
const PLAY_DAILY: Step = { press: '[role="dialog"] button[data-place="0"]' };
const CLOSE_DAILY: Step = { press: '[role="dialog"] .head button' };
const ANSWER_DAILY: Step = { press: '[role="dialog"] button.tile[data-place="1"]' };

const DAILY: readonly State[] = [
	stateOf('daily/start', named('daily.intro', 'text', { count: DAILY_QUESTIONS }), NO_HOME),
	stateOf('daily/reading', named('daily.getReady', 'text'), {
		answers: [...NO_HOME.answers, DAILY_READING],
		steps: [...NO_HOME.steps, PLAY_DAILY],
	}),
	stateOf('daily/question', '[role="dialog"] button.tile', {
		answers: [...NO_HOME.answers, DAILY_START],
		steps: [...NO_HOME.steps, PLAY_DAILY],
	}),
	// Right after the play, with what it gave. What opened it then opens its result.
	stateOf('daily/finished', named('daily.review'), {
		answers: [...NO_HOME.answers, DAILY_LAST, DAILY_FINISHED],
		steps: [...NO_HOME.steps, PLAY_DAILY, ANSWER_DAILY],
		opener: PLAZA_DAILY,
	}),
	stateOf('daily/leave', named('daily.leaveTitle', 'alertdialog'), {
		answers: [...NO_HOME.answers, DAILY_START],
		steps: [...NO_HOME.steps, PLAY_DAILY, CLOSE_DAILY],
	}),
	stateOf('daily/unfinished', named('daily.resumeHint', 'text'), {
		answers: [...NO_HOME.answers, dailyStatus(dailyPlayed(2))],
		steps: NO_HOME.steps,
	}),
	stateOf('daily/result', named('daily.review'), {
		answers: [...NO_HOME.answers, dailyStatus(dailyPlayed(DAILY_QUESTIONS))],
		steps: NO_HOME.steps,
	}),
];

const SHELL: readonly State[] = [
	stateOf('entry', named('entry.title'), { account: null }),
	// Opened from a room's link: its title says which room, and nothing of who's in it.
	stateOf('entry/invited', named('entry.invited', 'heading', { code: CODE }), {
		account: null,
		room: {},
	}),
	// Opened by an ad's or a social profile's link: "Play" and "Create a room with friends", with
	// no accounts under them, and the field unfocused.
	stateOf('entry/social', '.entry:not(:has(.accounts)) h2', { account: null, from: 'ad-ig' }),
	// Its "Play": in as a guest, in a public room just opened with its bots, which the start asks
	// for, and at its table in the same press, with no second one, where the room counts down once he
	// sits.
	stateOf('entry/play', named('kit.startNow', 'button'), {
		account: null,
		room: { ...PUBLIC_WITH_BOTS, plaza: [BETO], mine: true },
		answers: guestEntryAnswers(),
		steps: [press('entry.play'), { send: changeTo({ ...PUBLIC_WITH_BOTS, startAt: 60_000 }) }],
	}),
	// Its way with friends: in as a guest, in Beto's own room, where Friends opens by itself, its
	// Invite taking the focus. Once the room has him, so that the last step opened nothing: the entry
	// that took the press is gone.
	stateOf('entry/friends', '[role="dialog"] .invite button:focus', {
		account: null,
		room: OWN_ROOM,
		answers: guestEntryAnswers(),
		steps: [press('entry.createRoom'), { send: changeTo(OWN_ROOM) }],
	}),
	// Its way with a friend's room's code: the code's field, focused, and "Join"; and "Join" pressed
	// with what's no code, which says so under the field, that takes the focus back.
	stateOf('entry/code', '.entry .code input:focus', {
		account: null,
		steps: [press('room.haveCode')],
	}),
	stateOf('entry/code/bad', '.entry .code [role="alert"]', {
		account: null,
		steps: [
			press('room.haveCode'),
			{ type: { into: named('room.code', 'textbox'), text: 'km' } },
			press('room.join'),
		],
	}),
	// The code typed, and "Join": in as a guest, in the friend's room, at once.
	stateOf('entry/code/join', `button.chip.room:has(.dot):has-text("${FRIENDS_CODE}")`, {
		account: null,
		room: OWN_ROOM,
		answers: [...guestEntryAnswers(), ...FRIENDS_ROOM],
		steps: [
			press('room.haveCode'),
			{ type: { into: named('room.code', 'textbox'), text: FRIENDS_CODE.toLowerCase() } },
			press('room.join'),
		],
	}),
	// The same way for a provider's sign-in: the switch over the providers' buttons, turned on, which
	// their press would go by. The provider's round trip itself leaves the page.
	stateOf('entry/friends-account', '[role="switch"][aria-checked="true"]', {
		account: null,
		steps: [{ press: '[role="switch"]' }],
	}),
	stateOf('before-you-play', named('beforeYouPlay.title'), { account: 'noTerms' }),
	// A session that accepted earlier terms: the same, saying they changed.
	stateOf('before-you-play/updated', named('beforeYouPlay.updatedTitle'), {
		account: 'earlierTerms',
	}),
	stateOf('notice/terms', named('signIn.review', 'button'), {
		account: 'noTerms',
		steps: [press('beforeYouPlay.notNow')],
	}),
	// Once the player's own room has them, so that what it brings to the bar, as Emotes, is there for
	// every walk.
	stateOf('notice/version', named('newVersion.title', 'text'), {
		answers: [NEWER_BUILD],
		steps: [{ send: changeTo(OWN_ROOM) }, A_MINUTE_LATER],
	}),
	stateOf('notice/live', named('live.gotIt', 'button'), {
		room: LOBBY_ROOM,
		steps: [{ send: changeTo({ ...LOBBY_ROOM, live: [ANA] }) }],
	}),
	stateOf('notice/reconnecting', named('room.reconnecting', 'text'), {
		room: LOBBY_ROOM,
		steps: [{ drop: true }],
	}),
	// Who hosts the room, for a few seconds as Beto comes in: Ana.
	stateOf('notice/host-here', named('room.hostIs', 'text', { name: 'Ana' }), {
		room: LOBBY_ROOM,
	}),
	// The room's new host, for a few seconds: Beto, who hosts it now.
	stateOf('notice/host', named('room.hostNowYou', 'text'), {
		room: LOBBY_ROOM,
		steps: [{ send: changeTo({ ...LOBBY_ROOM, host: BETO }) }],
	}),
	// Dani, of Partydita's team, comes into the room for the first time, for a few seconds, with
	// confetti over the screen, since the 3D plaza, off here, doesn't draw their entrance.
	stateOf('notice/team', named('team.joined', 'text'), {
		room: { ...LOBBY_ROOM, people: PEOPLE.filter(({ id }) => id !== DANI) },
		steps: [
			{
				send: {
					...changeTo({ ...LOBBY_ROOM, team: [DANI] }),
					events: [
						{ type: 'player_joined', data: { id: DANI, name: 'Dani', role: 'player', team: true } },
					],
				},
			},
		],
	}),
	// Ana's stream ended, and the room seated Zoe from its audience, for a few seconds.
	stateOf('notice/live-ended', named('liveOff.seated', 'text'), {
		room: { ...LOBBY_ROOM, viewer: 'audience', ...STREAMING },
		steps: [
			{
				send: {
					...changeTo({ ...LOBBY_ROOM, viewer: 'audience', ...STREAM_ENDED }),
					events: [{ type: 'audience_seated', data: { id: ZOE, reason: 'live_ended' } }],
				},
			},
		],
	}),
	stateOf('maintenance', named('maintenance.title'), {
		room: LOBBY_ROOM,
		answers: [
			{
				method: 'GET',
				path: `/api/rooms/by-code/${CODE}`,
				status: 503,
				body: { error: 'maintenance' },
			},
		],
	}),
	// A suspended account: the public room the page asks for at its start is refused as `banned`, so
	// the suspended screen shows instead of the room, saying until when and why; for good, and for a
	// reason the app doesn't know, which reads as breaking the rules, too. From it, the account screen
	// and the Daily Trivia, each over it, and Escape back to it.
	stateOf('suspended', named('suspended.title'), { answers: [SUSPENDED] }),
	stateOf('suspended/forever', named('suspended.title'), {
		answers: [suspendedFor('/api/rooms', null, 'spam')],
	}),
	stateOf('suspended/account', named('account.accounts'), {
		answers: [SUSPENDED],
		steps: [press('account.title')],
	}),
	stateOf('suspended/daily', named('daily.intro', 'text', { count: DAILY_QUESTIONS }), {
		answers: [SUSPENDED],
		steps: [press('daily.title')],
	}),
	// By a room's code in the address: the room is found, and its ticket refused.
	stateOf('suspended/by-code', named('suspended.title'), {
		room: LOBBY_ROOM,
		answers: [suspendedFor(`/api/rooms/${ROOM_ID}/ticket`, IN_THREE_DAYS, 'behavior')],
	}),
	// Inside a Discord Activity: the call's room is refused.
	stateOf('suspended/activity', named('suspended.title'), {
		room: ACTIVITY_ALONE,
		answers: [suspendedFor('/api/rooms/discord', IN_THREE_DAYS, 'name')],
		discord: { people: 1 },
	}),
	stateOf('menu/settings', named('settings.title', 'dialog'), { steps: [OPEN_SETTINGS] }),
	// Each setting's choices, in the settings' place: Escape goes back to its row.
	stateOf('menu/settings/language', named('language.label', 'radiogroup'), {
		steps: [OPEN_SETTINGS, openSetting('language')],
	}),
	stateOf('menu/settings/sound', named('sound.title', 'radiogroup'), {
		steps: [OPEN_SETTINGS, openSetting('sound')],
	}),
	stateOf('menu/settings/graphics', named('graphics.title', 'radiogroup'), {
		steps: [OPEN_SETTINGS, openSetting('graphics')],
	}),
	stateOf('menu/settings/size', named('size.title', 'radiogroup'), {
		steps: [OPEN_SETTINGS, openSetting('size')],
	}),
	// Streamer mode's settings, off, from its row in the settings.
	stateOf('streamer/sheet', named('streamer.title', 'dialog'), {
		steps: [OPEN_SETTINGS, openSetting('streamer')],
	}),
	// On, from the chip that says so, in its own sheet.
	stateOf('streamer/sheet-on', named('streamer.secretCard'), {
		storage: { 'partydita.streamerMode': 'on' },
		steps: [press('streamer.on')],
	}),
	// Turned off by Beto, the room's last streamer, with three watching and two places free: the
	// question before it goes off, over its sheet. Escape goes back to the switch, still on.
	stateOf('streamer/live-off', named('liveOff.title', 'alertdialog'), {
		storage: { 'partydita.streamerMode': 'on' },
		room: {
			...LOBBY_ROOM,
			live: [BETO],
			audience: { first: true, closesWithStream: true, hostPicks: true, count: 3, seats: 2 },
		},
		steps: [press('streamer.on'), { press: named('streamer.title', 'switch') }],
	}),
	stateOf('profile', named('profile.byGame'), { steps: [OPEN_PROFILE] }),
	stateOf('profile/guest', named('profile.guestTitle'), {
		account: 'guest',
		steps: [OPEN_PROFILE],
	}),
	// A character dressed in every slot, in the pieces with the longest names, whose row says each.
	stateOf('profile/dressed', named('profile.byGame'), {
		character: 'sky.detective.gold.face=hearts.neck=medal.pattern=dots',
		steps: [OPEN_PROFILE],
	}),
	// The achievements' step, from their row, in the profile's place, its count heading it.
	stateOf('profile/achievements', named('achievements.group.pack'), {
		steps: [OPEN_PROFILE, OPEN_ACHIEVEMENTS],
	}),
	// The Shop, from its row, in the profile's place, once the account's shop came: its tabs, the
	// colors' showing.
	stateOf('profile/shop', named('shop.title', 'radiogroup'), {
		steps: [OPEN_PROFILE, OPEN_SHOP],
	}),
	// Trying on two pieces the coins buy, each on its tab: each by its name and price on the foot's
	// line, and "Buy and wear" for their total in "Save"'s place.
	stateOf(
		'profile/shop/buy',
		named('account.buyAndWear', 'button', { count: priceOf(FLOWER) + priceOf(DOTS) }),
		{
			steps: [
				OPEN_PROFILE,
				OPEN_SHOP,
				...pickPiece('accessory', 'flower'),
				...pickPiece('pattern', 'dots'),
			],
			opener: SHOP_ROW,
		},
	),
	// Two the coins don't pay for together: no button, each by its name and price, and how many more
	// coins they take.
	stateOf(
		'profile/shop/short',
		named('account.coinsShort', 'text', {
			count: priceOf(FLOWER) + priceOf(GLASSES) - SHOP.coins,
		}),
		{
			steps: [
				OPEN_PROFILE,
				OPEN_SHOP,
				...pickPiece('accessory', 'flower'),
				...pickPiece('face', 'glasses'),
			],
			opener: SHOP_ROW,
		},
	),
	// A rank's, an achievement's and an event's pieces: no button, and how each is had.
	stateOf('profile/shop/earned', named('account.eventGives.night_winner', 'text'), {
		steps: [
			OPEN_PROFILE,
			OPEN_SHOP,
			...pickPiece('accessory', 'crown'),
			...pickPiece('face', 'mask'),
			...pickPiece('neck', 'medal'),
		],
		opener: SHOP_ROW,
	}),
	// Dressed in every slot, the straw hat and the stripes bought already, and the glasses to buy,
	// whose purchase the server refuses: it says why, and "Buy and wear" stays.
	stateOf('profile/shop/refused', named('account.buyTryAgain', 'text'), {
		answers: [{ method: 'POST', path: '/api/profile', status: 409, body: { error: 'try_again' } }],
		steps: [
			OPEN_PROFILE,
			OPEN_SHOP,
			...pickPiece('accessory', 'straw'),
			...pickPiece('neck', 'poncho'),
			...pickPiece('pattern', 'stripes'),
			...pickPiece('face', 'glasses'),
			press('account.buyAndWear', { count: priceOf(GLASSES) }),
		],
		opener: SHOP_ROW,
	}),
	// The gestures' tab, the bow picked, which the shop sells: its price on the foot's line, and "Buy"
	// for it.
	stateOf('profile/shop/gesture', named('account.buyFor', 'button', { count: priceOf(BOW) }), {
		steps: [OPEN_PROFILE, OPEN_SHOP, GESTURES_TAB, PICK_BOW],
		opener: SHOP_ROW,
	}),
	// With fewer coins than it costs: how many more it takes, in "Buy"'s place.
	stateOf(
		'profile/shop/gesture-short',
		named('account.coinsShort', 'text', { count: priceOf(BOW) - FEW_COINS }),
		{
			coins: FEW_COINS,
			steps: [OPEN_PROFILE, OPEN_SHOP, GESTURES_TAB, PICK_BOW],
			opener: SHOP_ROW,
		},
	),
	// While each wait lasts, the shape of what's coming, its answer held on its way: the profile's
	// one shape, laid out as the profile will be; the account. Not the character's choices: while
	// they come, the focus is on the profile's sheet, which still shows once Escape has gone back
	// from the step, so that the walk can't tell it went.
	stateOf('profile/loading', '[role="dialog"] .shape > .view', {
		answers: [heldGet('/api/profile')],
		steps: [OPEN_PROFILE],
	}),
	stateOf('account/loading', '[role="dialog"] .shape > .who', {
		answers: [heldGet('/api/me')],
		steps: [OPEN_PROFILE, EDIT_ACCOUNT],
	}),
	stateOf('account', named('account.accounts'), { steps: [OPEN_PROFILE, EDIT_ACCOUNT] }),
	stateOf('account/guest', named('account.guest', 'text'), {
		account: 'guest',
		steps: [OPEN_PROFILE, EDIT_ACCOUNT],
	}),
	stateOf('account/log-out-everywhere', named('account.logOutEverywhereTitle', 'alertdialog'), {
		steps: [OPEN_PROFILE, EDIT_ACCOUNT, press('account.logOutEverywhere')],
	}),
	stateOf('account/delete', named('account.deleteTitle', 'alertdialog'), {
		steps: [OPEN_PROFILE, EDIT_ACCOUNT, press('account.delete')],
	}),
	stateOf('account/unlink', named('account.unlinkTitle', 'alertdialog', { provider: 'Google' }), {
		steps: [OPEN_PROFILE, EDIT_ACCOUNT, press('account.unlink', { provider: 'Google' })],
	}),
	// The plaza with its bar, the first time on the device, with the tip over Play, which a page laid
	// out too short for it leaves out, in the room the page asks for with no link, a public one, its
	// chip at the top.
	// Once that room has them, its chip's dot on, so that what it brings to the bar is there for every
	// walk.
	stateOf(
		'plaza',
		"html:not([data-short~='500']):has(.chip.room .dot) .tip, html[data-short~='500']:has(.chip.room .dot) button.play",
	),
	// The public room on its way: the chip's shape in its place, once a wait that long shows it.
	stateOf('plaza/room-coming', '.chips > .shape:not(.unseen) .chip-shape', {
		answers: [ROOM_LATER],
	}),
	// Play while the public room is on its way: the table at once, the game choice's shape while the
	// server answers, once a wait that long shows it, never as the room's host.
	stateOf('plaza/play-coming', '.shape:not(.unseen) > .lobby-stage', {
		answers: [ROOM_LATER],
		steps: [SIT],
	}),
	// The 2D plaza's button, which takes Play's way: the same table, the room on its way.
	stateOf('plaza/sit-coming', '.shape:not(.unseen) > .lobby-stage', {
		answers: [ROOM_LATER],
		steps: [press('table.sit')],
	}),
	// The public room refused, and then the player's own, as too many rooms lately: Friends opens by
	// itself to say why the own room couldn't come, with "Try again" and a room's code, and never a
	// silent plaza with no room.
	stateOf('plaza/home-refused', named('room.tooManyRooms', 'text'), { answers: [ROOM_REFUSED] }),
	// Play there goes home again, refused again: back in the plaza, Friends says why, and gives the
	// focus back to Play as it closes; and the same from the 2D plaza's button.
	stateOf('plaza/play-refused', named('room.tooManyRooms', 'text'), {
		answers: [ROOM_REFUSED],
		steps: [CLOSE_FRIENDS, SIT],
	}),
	stateOf('plaza/sit-refused', named('room.tooManyRooms', 'text'), {
		answers: [ROOM_REFUSED],
		steps: [CLOSE_FRIENDS, press('table.sit')],
	}),
	// A link to a room that's gone: home instead, its panel saying why over it, in Friends, which
	// opens by itself.
	stateOf('plaza/link-gone', named('room.gone', 'text'), {
		room: LOBBY_ROOM,
		answers: [
			{
				method: 'GET',
				path: `/api/rooms/by-code/${CODE}`,
				status: 404,
				body: { error: 'room_not_found' },
			},
		],
	}),
	...DAILY,
];

// --- The room ------------------------------------------------------------------------------------

const ROOM: readonly State[] = [
	// The plaza in a room, with the room's chip and the bar's Invite; and the room's panel, from the
	// chip.
	stateOf('room/member', named('plaza.inRoom'), { room: LOBBY_ROOM }),
	stateOf('room/panel', '[role="dialog"] .members', {
		room: LOBBY_ROOM,
		steps: [OPEN_ROOM],
	}),
	// Ana on Partydita's team: the team's mark by her name in the 2D plaza, and in the room's panel.
	stateOf('room/team', named('team.label', 'text'), { room: { ...LOBBY_ROOM, team: [ANA] } }),
	stateOf('room/team/panel', '[role="dialog"] .members .chip.team', {
		room: { ...LOBBY_ROOM, team: [ANA] },
		steps: [OPEN_ROOM],
	}),
	// A public room: its mark on the room's chip, after how many are in it, and on its panel's head,
	// after "Room", or after the live chip while Ana streams.
	stateOf('room/public', 'button.chip.room:has(.dot) .chip', { room: PUBLIC_ROOM }),
	stateOf('room/public/panel', '[role="dialog"] h2.room .chip', {
		room: PUBLIC_ROOM,
		steps: [OPEN_ROOM],
	}),
	stateOf('room/public/live', '[role="dialog"] h2.room:has(.chip.live) .chip:not(.live)', {
		room: { ...PUBLIC_ROOM, live: [ANA] },
		steps: [OPEN_ROOM],
	}),
	// The public room taking its people to a fuller one between games: the notice among the others
	// in the plaza, how many are there and its seconds, with "Stay"; and over the table's panel, at
	// the table, where the room's lobby is.
	stateOf('room/public/move', named('room.stay', 'button'), { room: MOVING_ROOM }),
	stateOf('room/public/move-table', named('room.stay', 'button'), {
		room: MOVING_ROOM,
		steps: [SIT],
	}),
	// The public room counting down to start its Zapping by itself, with the others at its table, as
	// a player who sat at a table before finds it in its plaza: over Play, the game, its seconds and
	// "Join", a chip whose press is Play's.
	stateOf('room/public/countdown', PLAZA_JOIN, { room: COUNTING_PLAZA, storage: TIP_SEEN }),
	// The same, the first time on the device: the chip in the place of the first-time tip, which
	// doesn't show.
	stateOf('room/public/countdown/first-time', `.controls:not(:has(.tip)) ${PLAZA_JOIN}`, {
		room: COUNTING_PLAZA,
	}),
	// Its press: Beto at the table, where the lobby counts down.
	stateOf('room/public/countdown/join', named('kit.startNow', 'button'), {
		room: COUNTING_PLAZA,
		storage: TIP_SEEN,
		steps: [{ press: PLAZA_JOIN }],
	}),
	// Dani arrives while it counts: "Dani arrived" over it, for a few seconds.
	stateOf('room/public/countdown/arrived', named('kit.arrived', 'text', { name: 'Dani' }), {
		room: BEFORE_DANI_PLAZA,
		storage: TIP_SEEN,
		steps: [DANI_ARRIVED_PLAZA],
	}),
	// The public room playing, Beto in its plaza, who isn't taken to the game: "Join the next round"
	// over Play, whose press is Play's.
	stateOf('room/public/next-round', PLAZA_JOIN, { room: PUBLIC_PLAYING, storage: TIP_SEEN }),
	// Its press: Beto at the table, watching the game from his seat until the next round seats him:
	// "You're watching" at the top, and where the Impostor played alone has its controls, its own
	// line, which says when he plays.
	stateOf('room/public/next-round/join', `${GAME} p.watching`, {
		room: PUBLIC_PLAYING,
		storage: TIP_SEEN,
		steps: [{ press: PLAZA_JOIN }],
	}),
	// The same room, full, Zoe in its audience in her plaza, who isn't taken to the game: "Room full ·
	// Watch the game" over Play, whose press is Play's.
	stateOf('room/public/watch', PLAZA_JOIN, { room: PUBLIC_WATCHED, storage: TIP_SEEN }),
	// Its press: Zoe watching the game from the audience, the whole screen its.
	stateOf('room/public/watch/press', GAME, {
		room: PUBLIC_WATCHED,
		storage: TIP_SEEN,
		steps: [{ press: PLAZA_JOIN }],
	}),
	// The podium of a public room's game Beto played: the card that asks whether he plays with his
	// family, after the podium's actions, "Play again" the main one.
	stateOf('room/public/family', named('family.invite', 'button'), {
		room: PUBLIC_PODIUM,
		answers: [FAMILY_ROOM],
	}),
	// The bar's Invite in the public room, within reach once Beto's own room, which it invites to,
	// has come; and its panel's, alone, with no QR code or link of the public room's.
	stateOf('room/public/invite', 'button.tab.invite:not([disabled])', {
		room: PUBLIC_ROOM,
		answers: [FAMILY_ROOM],
	}),
	stateOf('room/public/invite-panel', '[role="dialog"] .invite button:not([disabled])', {
		room: PUBLIC_ROOM,
		answers: [FAMILY_ROOM],
		steps: [OPEN_ROOM],
	}),
	// Pressed in the plaza with a game running, Beto up from the table: the notice that he goes to
	// his own room once it ends.
	stateOf('room/public/invite-after-game', named('room.inviteAfterGame', 'text'), {
		room: { ...PUBLIC_ROOM, ...ROLE_REVEAL },
		answers: [FAMILY_ROOM],
		steps: [press('table.back'), { press: 'button.tab.invite:not([disabled])' }],
	}),
	// In the public room, in English, the language switched in the settings to another, the first
	// not on screen, so that each look switches: under the choices, the room's language, and the way
	// to a public room in the one picked, in its words. Back to the settings and into the language
	// again, so that Escape goes back to its row, as from the step alone.
	stateOf('room/public/settings-way', SETTINGS_WAY, {
		room: PUBLIC_ROOM,
		steps: [
			OPEN_SETTINGS,
			openSetting('language'),
			{ press: OTHER_LANGUAGE },
			BACK_TO_SETTINGS,
			openSetting('language'),
		],
	}),
	// The public room's panel: under Invite, "Other rooms", a room in Spanish with how many play in
	// it now, the server's count, which leaves Portuguese out, as a server that doesn't offer it does,
	// and the player's own room.
	stateOf('room/public/ways', PEOPLE_COUNT, {
		room: PUBLIC_ROOM,
		answers: [PUBLIC_PEOPLE],
		steps: [OPEN_ROOM],
	}),
	// The same where the count doesn't come, as from a server without it: a room in each other
	// language the build offers, Portuguese too, with no count, and the own room.
	stateOf('room/public/ways/no-counts', `${OTHER_ROOMS} [lang="pt-BR"]`, {
		room: PUBLIC_ROOM,
		answers: [
			{ method: 'GET', path: '/api/public-rooms', status: 404, body: { error: 'not_found' } },
		],
		steps: [OPEN_ROOM],
	}),
	// The own room's way pressed, and refused as asked too often lately: why, under it, its press
	// going again.
	stateOf('room/public/ways/refused', `${OTHER_ROOMS} [role="alert"]`, {
		room: PUBLIC_ROOM,
		answers: [ROOM_REFUSED],
		steps: [OPEN_ROOM, press('room.mine')],
		opener: 'button.chip.room',
	}),
	// A private room's panel: under Invite, "Public rooms", a public room in each language the
	// server counts, the one on screen first, with how many play in it now.
	stateOf('room/ways', PEOPLE_COUNT, { room: LOBBY_ROOM, steps: [OPEN_ROOM] }),
	// One of them pressed, with others in the room: the question "Join with a code" asks, its focus
	// on "Stay". Pressed once its count came, so that the row stays as the question closes.
	stateOf('room/ways/ask', named('room.moveConfirm', 'alertdialog'), {
		room: LOBBY_ROOM,
		steps: [OPEN_ROOM, { press: `${OTHER_ROOMS} .way:has(.chip)` }],
	}),
	// Inside a Discord Activity, with friends in the call's room: the same rows, and one pressed asks
	// first, as it would alone, naming the nickname Beto would play under, since going shows it to
	// people from other servers, and in the same question, that he'd leave the room.
	stateOf('activity/ways/ask', named('room.publicConfirm', 'alertdialog'), {
		room: { ...LOBBY_ROOM, at: ACTIVITY_ROOM, mine: true },
		answers: ACTIVITY_ANSWERS,
		discord: { people: 3 },
		steps: [OPEN_ROOM, { press: `${OTHER_ROOMS} .way:has(.chip)` }],
	}),
	// Inside a Discord Activity, alone in its room for a while: the offer of a public room, with the
	// nickname Beto would play under, among the notices in the plaza, and over the table's panel at
	// the table.
	stateOf('activity/offer', named('activity.offerGo', 'button'), {
		...IN_ACTIVITY_ALONE,
		steps: ALONE_A_WHILE,
	}),
	stateOf('activity/offer-table', named('activity.offerGo', 'button'), {
		...IN_ACTIVITY_ALONE,
		steps: [SIT, ...ALONE_A_WHILE],
	}),
	// Gone from there to a public room, as someone else opens the Activity: the way back to its room
	// between games, its seconds counting, with "Stay".
	stateOf('activity/return', named('activity.returnTitle', 'text'), {
		...IN_ACTIVITY_ALONE,
		rooms: [PUBLIC_ROOM],
		steps: [
			...ALONE_A_WHILE,
			press('activity.offerGo'),
			{ send: changeTo(PUBLIC_ROOM) },
			{ people: 2 },
		],
	}),
	// The gestures and quick phrases, from Emotes in the bar or the dock.
	stateOf('room/moments', named('moments.title', 'dialog'), {
		room: LOBBY_ROOM,
		steps: [OPEN_MOMENTS],
	}),
	// A gesture and a phrase pressed there: the sheet stays open for the next, and Escape and B still
	// close it, back to Emotes.
	stateOf('room/moments/picked', named('moments.title', 'dialog'), {
		room: LOBBY_ROOM,
		steps: [OPEN_MOMENTS, press('moments.gesture.wave'), press('moments.phrase.hello')],
		opener: 'button.tab.moments',
	}),
	// A gesture the shop sells that the player doesn't own, its price by a coin, pressed: the Shop
	// over the sheet, on the gestures' tab with that gesture picked, its price on the foot's line and
	// "Buy" for it. Escape and B go back to the sheet, the focus on the gesture.
	stateOf('room/moments/shop', named('account.buyFor', 'button', { count: priceOf(BOW) }), {
		room: LOBBY_ROOM,
		steps: [OPEN_MOMENTS, PRESS_LOCKED_GESTURE],
		opener: LOCKED_GESTURE,
	}),
	// With fewer coins than it costs: how many more it takes, in "Buy"'s place.
	stateOf(
		'room/moments/shop-short',
		named('account.coinsShort', 'text', { count: priceOf(BOW) - FEW_COINS }),
		{
			room: LOBBY_ROOM,
			coins: FEW_COINS,
			steps: [OPEN_MOMENTS, PRESS_LOCKED_GESTURE],
			opener: LOCKED_GESTURE,
		},
	),
	// What Ana says, by her name in the 2D plaza, in the language on screen.
	stateOf('room/phrase', named('moments.phrase.good_game', 'text'), {
		room: LOBBY_ROOM,
		steps: [{ send: { t: 'plaza', id: ANA, kind: 'phrase', phrase: 'good_game' } }],
	}),
	stateOf('room/host', named('roomAudience.count', 'button', { count: 2 }), {
		room: HOSTED_ROOM,
		steps: [OPEN_ROOM],
	}),
	stateOf('room/audience', named('inAudience.title'), {
		room: { ...LOBBY_ROOM, viewer: 'audience' },
		steps: [OPEN_ROOM],
	}),
	// The host's invitation on the audience's card, with "No, thanks" and "Play".
	stateOf('room/audience/invited', named('inAudience.invited', 'text'), {
		room: {
			...LOBBY_ROOM,
			viewer: 'audience',
			audience: { invite: { id: ZOE, name: 'Zoe', at: 0 }, seats: 1, hostPicks: true },
		},
		steps: [OPEN_ROOM],
	}),
	// Friends opens by itself at the door.
	stateOf('room/door', named('door.join', 'button'), {
		room: { ...LOBBY_ROOM, live: [ANA], door: true },
	}),
	// The room's first entry refused, the servers full: the pause over the whole screen says so, with
	// "Try again", nothing of the room behind it, and no "Leave", which would find no room elsewhere.
	stateOf('room/paused/servers-full', named('room.serversFull', 'text'), {
		room: { ...LOBBY_ROOM, refused: 'servers_full' },
	}),
	// Another device took the room over: the pause, the room as it last was behind it, with "Play
	// here", and "Leave", which goes home, since others are in the room.
	stateOf('room/paused/replaced', named('room.replaced'), {
		room: LOBBY_ROOM,
		steps: [{ close: { code: 4009, reason: 'replaced' } }],
	}),
	// At the table, the room with no place for the player now: the pause over the lobby as it was.
	stateOf('room/paused/table', named('room.noPlace', 'text'), {
		room: LOBBY_ROOM,
		steps: [SIT, { close: { code: 4003, reason: 'too_many_connections' } }],
	}),
	// A member's card, from their row: who they are, their card, and "Report".
	stateOf('room/member-menu', '[role="dialog"] h2.name', {
		room: LOBBY_ROOM,
		steps: [OPEN_ROOM, { press: '.members button.member:has-text("Caro")' }],
	}),
	// While their card comes, its shape in its place, under who they are.
	stateOf('room/member-menu/loading', '[role="dialog"] .card .shape', {
		room: LOBBY_ROOM,
		answers: [heldGet(`/api/profile/${CARO}/card`)],
		steps: [OPEN_ROOM, { press: '.members button.member:has-text("Caro")' }],
	}),
	// Their card's achievements, from its row, in the card's place, under who they are.
	stateOf('room/member-menu/achievements', named('achievements.group.pack'), {
		room: LOBBY_ROOM,
		steps: [OPEN_ROOM, { press: '.members button.member:has-text("Caro")' }, OPEN_ACHIEVEMENTS],
	}),
	// Reporting them asks why, in a dialog over their card.
	stateOf('room/member-menu/report', named('member.reportWhy', 'heading', { name: 'Caro' }), {
		room: LOBBY_ROOM,
		steps: [
			OPEN_ROOM,
			{ press: '.members button.member:has-text("Caro")' },
			press('member.report'),
		],
	}),
	// What the host may do to someone in the room: make them host, remove or block them.
	stateOf('room/member-menu/host', '[role="dialog"] h2.name', {
		room: HOSTED_ROOM,
		steps: [OPEN_ROOM, { press: '.members button.member:has-text("Caro")' }],
	}),
	// Removing someone while a game runs with them seated, in a dialog over their card: their points
	// still count. Escape closes the dialog, back on "Remove".
	stateOf('room/member-menu/remove-mid-game', named('member.removeMeansInGame', 'text'), {
		room: { ...HOSTED_ROOM, ...ROLE_REVEAL },
		steps: [
			press('table.back'),
			OPEN_ROOM,
			{ press: '.members button.member:has-text("Caro")' },
			press('member.remove'),
		],
	}),
	// The host's list of the audience, from its count: the door option, who asked to play and its top,
	// each with "Block" and "Invite".
	stateOf('room/audience-list', named('roomAudience.first', 'switch'), {
		room: CROWDED_ROOM,
		steps: [OPEN_ROOM, press('roomAudience.count', { count: 3 })],
	}),
	// Blocking someone from it asks first, in a dialog over the list. Escape goes back to the list.
	stateOf('room/audience-list/block', named('member.blockAsk', 'heading', { name: 'Zoe' }), {
		room: CROWDED_ROOM,
		steps: [OPEN_ROOM, press('roomAudience.count', { count: 3 }), press('member.block')],
	}),
	stateOf('room/leave', named('room.leaveConfirm', 'alertdialog'), {
		room: LOBBY_ROOM,
		steps: [OPEN_ROOM, press('room.leave')],
	}),
	// Alone in the public room the page asked for with no link, Leave shows too, as the way to the
	// player's own room, and asks first.
	stateOf('room/leave-public', named('room.leaveConfirm', 'alertdialog'), {
		room: { ...OWN_ROOM, public: true },
		steps: [OPEN_ROOM, press('room.leave')],
	}),
	// "I have a code" beside the room's chip, with nobody else in the room: Friends, the code's field
	// taking the focus.
	stateOf('room/have-code', '[role="dialog"] .code input:focus', {
		room: OWN_ROOM,
		steps: [press('room.haveCode')],
	}),
	// "Join with a code" in the room's panel, with a code that finds no room: it says so under the
	// field, which takes the focus back, and the player stays. Escape closes Friends back to the chip.
	stateOf('room/code-not-found', named('room.notFound', 'text'), {
		room: LOBBY_ROOM,
		answers: [
			{
				method: 'GET',
				path: `/api/rooms/by-code/${FRIENDS_CODE}`,
				status: 404,
				body: { error: 'room_not_found' },
			},
		],
		steps: [OPEN_ROOM, ...JOIN_FRIENDS],
		opener: 'button.chip.room',
	}),
	// The friend's room found, with others in this one: the question first, its focus on "Stay".
	stateOf('room/move-ask', named('room.moveConfirm', 'alertdialog'), {
		room: LOBBY_ROOM,
		answers: FRIENDS_ROOM,
		steps: [OPEN_ROOM, ...JOIN_FRIENDS],
	}),
	// Alone in their own room, the player goes at once: Friends closes, and the room's chip says the
	// friend's room once it has them.
	stateOf('room/moved', `button.chip.room:has(.dot):has-text("${FRIENDS_CODE}")`, {
		answers: FRIENDS_ROOM,
		steps: [OPEN_ROOM, ...JOIN_FRIENDS],
		opener: 'button.chip.room',
	}),
	// The room's link as a QR code, from the panel's first line.
	stateOf('room/qr', named('room.qrTitle', 'dialog'), {
		room: LOBBY_ROOM,
		steps: [OPEN_ROOM, press('room.qr')],
	}),
	// A controller's A on a link to a new tab, which the browser won't open from it: its address,
	// to open in the browser.
	stateOf('room/blocked-link', named('blockedLink.title', 'dialog'), {
		room: LOBBY_ROOM,
		steps: [OPEN_ROOM, { pad: named('community.addToServer', 'link') }],
	}),
	// The community's cards: while the room waits for players, once today's Daily Trivia is
	// finished, since an unplayed one shows in its place, and after the night's awards, with the
	// link that adds Partydita to a server.
	// Each alone in their own room, which waits for players.
	stateOf('room/community-waiting', named('community.waitingTitle'), {
		answers: [dailyStatus(dailyPlayed(DAILY_QUESTIONS))],
		steps: [OPEN_ROOM],
	}),
	// The Daily Trivia's card on the room's panel while the room waits, and its screen over the room.
	stateOf('room/daily-waiting', named('daily.number', 'heading', { day: 42 }), {
		steps: [OPEN_ROOM],
	}),
	stateOf('room/daily-screen', named('daily.intro', 'text', { count: DAILY_QUESTIONS }), {
		steps: [OPEN_ROOM, OPEN_DAILY],
	}),
	// In a public room's lobby, with others in it, the card shows all the same, and opens the screen.
	stateOf('room/daily-public', named('daily.number', 'heading', { day: 42 }), {
		room: { ...LOBBY_ROOM, public: true },
		steps: [OPEN_ROOM],
	}),
	stateOf('room/daily-public/screen', named('daily.intro', 'text', { count: DAILY_QUESTIONS }), {
		room: { ...LOBBY_ROOM, public: true },
		steps: [OPEN_ROOM, OPEN_DAILY],
	}),
	stateOf('room/community-night', named('community.nightTitle'), {
		room: { ...LOBBY_ROOM, lastResult: { gameId: 'awards', scores: {}, winners: [], at: 0 } },
		steps: [OPEN_ROOM],
	}),
	// The community's game night over Play, in the plaza of a private room, by a player who sat at a
	// table before: its date and time, what it is, its close and "Join". And while it's on, "Now" in
	// its date's place; in a public room, Beto in its plaza; and to the room's audience.
	stateOf('room/night-bubble', nightBubble('.join'), { room: BEFORE_NIGHT, storage: TIP_SEEN }),
	stateOf('room/night-bubble/now', nightBubble('.when .chip'), {
		room: NIGHT_ON,
		storage: TIP_SEEN,
	}),
	stateOf('room/night-bubble/public', nightBubble('.join'), {
		room: { ...BEFORE_NIGHT, public: true, plaza: [BETO] },
		storage: TIP_SEEN,
	}),
	stateOf('room/night-bubble/audience', nightBubble('.join'), {
		room: { ...BEFORE_NIGHT, viewer: 'audience' },
		storage: TIP_SEEN,
	}),
	// The host at a table whose room holds no game: the strip, once the recommended game's pick has
	// gone, which the faked room takes without holding it, and the table's shape with it.
	stateOf('table/no-pick', named('table.change', 'list'), { room: HOSTED_ROOM, steps: [SIT] }),
	stateOf('table/choice-waiting', named('table.waitPick', 'text', { name: 'Ana' }), {
		room: LOBBY_ROOM,
		steps: [SIT],
	}),
	// The pick's lobby as its host reads it, under the strip of every game to change it from: the
	// pick ringed, and the night's awards locked.
	stateOf('table/lobby-host', LOBBY, {
		room: { ...HOSTED_ROOM, selected: { id: 'impostor', options: {} } },
		steps: [SIT],
	}),
	// Inside a Discord Activity in a server's channel, a few games into the night: the offer to have the
	// Daily Trivia arrive there, under the night's standing, to the host and to everyone else.
	stateOf('table/lobby-channel', named('daily.channelNightAsk', 'region'), {
		...IN_CHANNEL,
		room: { ...HOSTED_ROOM, ...CHANNEL_NIGHT, selected: { id: 'impostor', options: {} } },
		steps: [SIT],
	}),
	stateOf('table/lobby-channel/waiting', named('daily.channelNightAsk', 'region'), {
		...IN_CHANNEL,
		room: { ...LOBBY_ROOM, ...CHANNEL_NIGHT, selected: { id: 'impostor', options: {} } },
		steps: [SIT],
	}),
	// The Zapping's lobby as its host reads it with two in the room and games on that need three:
	// "Start" dimmed, with how many it needs and how to get there under it.
	stateOf('table/lobby-zapping-short', LOBBY, {
		room: {
			...HOSTED_ROOM,
			people: PEOPLE.filter(({ id }) => id === ANA || id === BETO),
			selected: {
				id: 'shuffle',
				options: { stages: 5, games: ['twenty_one', 'doodle_chain'], doubleLast: true },
			},
		},
		steps: [SIT],
	}),
	// The lobby's (+) open, as its host reads it with room for a bot: inviting friends or adding a bot.
	stateOf('table/lobby-add', '.lobby .adds', {
		room: {
			...HOSTED_ROOM,
			selected: { id: 'impostor', options: {} },
			bots: { max: 4, seats: 0, humansOnly: [] },
		},
		steps: [SIT, press('lobby.addPlayers')],
	}),
	// The pick's lobby as its host reads it alone with a bot: the line on practice under how many are
	// in the room, in the row they share with "Start" on a phone.
	stateOf('table/lobby-practice', named('lobby.botsPractice', 'text'), {
		room: {
			...HOSTED_ROOM,
			people: [...PEOPLE.filter(({ id }) => id === BETO), ...BOTS.slice(0, 1)],
			selected: { id: 'dilemma', options: {} },
			bots: { max: 4, seats: 1, humansOnly: [] },
		},
		steps: [SIT],
	}),
	// The pick's lobby as everyone but the host reads it, under its name.
	stateOf('table/lobby-waiting', LOBBY, {
		room: { ...LOBBY_ROOM, selected: { id: 'impostor', options: {} } },
		steps: [SIT],
	}),
	// A public room's lobby as someone seated in it reads it: it has no host, and always plays the
	// Zapping at its defaults, so it shows the Zapping's short card alone, with no strip over it, no
	// options and nothing over its name; Start is theirs, and nobody is named as who picked it.
	stateOf('table/lobby-public', LOBBY, { room: PUBLIC_LOBBY, steps: [SIT] }),
	// The same lobby counting down to start the game by itself, as someone seated in it reads it:
	// the line with its seconds over "Start now", theirs to start it sooner, in one row with who's in
	// the room. Its time far enough ahead that its seconds still count while the check walks it, two
	// digits wide as the server's ten are.
	stateOf('table/lobby-public-countdown', named('kit.startNow', 'button'), {
		room: COUNTING_ROOM,
		steps: [SIT],
	}),
	// The same at the table: Dani arrives, which the lobby's foot says over its seconds, for a few
	// seconds.
	stateOf('table/lobby-public-arrived', named('kit.arrived', 'text', { name: 'Dani' }), {
		room: BEFORE_DANI,
		steps: [SIT, DANI_ARRIVED],
	}),
	// A public room just opened, Beto alone with the bots it seats by itself: its Zapping's card, and
	// under it the line that he plays with bots while people arrive, with no way to add a bot, the
	// room's own.
	stateOf('table/lobby-public-bots', named('lobby.botsMeanwhile', 'text'), {
		room: PUBLIC_WITH_BOTS,
		steps: [SIT],
	}),
	// The same counting down, as the room starts its Zapping by itself even with bots alone: the line
	// on its bots stays on the card, and the foot keeps one row under the countdown.
	stateOf('table/lobby-public-bots/countdown', named('kit.startNow', 'button'), {
		room: { ...PUBLIC_WITH_BOTS, startAt: 60_000 },
		steps: [SIT],
	}),
	// The room's new host, for a few seconds, over the game's screen.
	stateOf('table/host-notice', named('room.hostNow', 'text', { name: 'Caro' }), {
		room: ROLE_REVEAL,
		steps: [{ send: changeTo({ ...ROLE_REVEAL, host: CARO }) }],
	}),
	// Ana's stream ended mid-game, for a few seconds over the game Zoe watches from the audience: she
	// joins the players as it ends.
	stateOf('table/live-ended', named('liveOff.later', 'text'), {
		room: { ...WATCHED_ROLE_REVEAL, ...STREAMING },
		steps: [{ send: changeTo({ ...WATCHED_ROLE_REVEAL, ...STREAM_ENDED }) }],
	}),
	// The night's standing under the pick's lobby, as everyone reads it between games: who leads the
	// night's points, by how much, and how many games are left to the final.
	stateOf('table/night', '.night[role="status"]', {
		room: { ...LOBBY_ROOM, session: NIGHT, selected: { id: 'impostor', options: {} } },
		steps: [SIT],
	}),
	// The same, under the host's choice of the next game, which is the final, its mark on the card, and
	// two tied at the top, one of whom left, Beto in streamer mode: the standing is the room's, so it
	// shows all the same.
	stateOf('table/night-final-next', '.night[role="status"]', {
		room: { ...HOSTED_ROOM, session: NIGHT_FINAL_NEXT, live: [BETO] },
		steps: [SIT],
	}),
	// The night's standing in the room's panel, as Zoe reads it from the audience between games.
	stateOf('room/night', '[role="dialog"] .panel .night', {
		room: { ...LOBBY_ROOM, viewer: 'audience', session: NIGHT },
		steps: [OPEN_ROOM],
	}),
	// The night's final, as it plays: its mark, "Final · ×2", by the game's chips.
	stateOf('table/night-final', GAME, {
		room: { ...ROLE_REVEAL, session: NIGHT_FINAL_NEXT },
	}),
	// A game the room picked that this version doesn't have: its notice, over the choice.
	stateOf('table/missing-game', named('newVersion.missingGame', 'text'), {
		room: { ...HOSTED_ROOM, selected: { id: 'a_newer_game', options: {} } },
		steps: [SIT],
	}),
];

// --- The games -----------------------------------------------------------------------------------

/** A game's lobby, as its host sees it at the table, with bots to seat. */
const lobby = (id: string): State =>
	stateOf(`${id}/lobby`, LOBBY, {
		room: {
			...HOSTED_ROOM,
			selected: { id, options: {} },
			bots: { max: 4, seats: 0, humansOnly: [] },
		},
		steps: [SIT],
	});

/** A game's lobby with the options the room holds, as its host sees it, its advanced ones open. */
const advancedLobby = (id: string, options: object): State =>
	stateOf(`${id}/lobby/advanced`, '.lobby .fold .body', {
		room: {
			...HOSTED_ROOM,
			selected: { id, options },
			bots: { max: 4, seats: 0, humansOnly: [] },
		},
		steps: [SIT, { press: '.lobby .fold > button' }, { scrollEnd: '.lobby .fold .body' }],
	});

/**
 * A game's lobby with the options the room holds, as its host sees it, its third chip open, the
 * first of the game's own options: its choices across the row of chips under it, read to the
 * lobby's end, as the advanced ones are: a choice passing under the Start bar shows a sliver over
 * its card, which axe-core would count as a target too small.
 */
const chipLobby = (id: string, options: object): State =>
	stateOf(`${id}/lobby/chip`, '.lobby .choices', {
		room: {
			...HOSTED_ROOM,
			selected: { id, options },
			bots: { max: 4, seats: 0, humansOnly: [] },
		},
		steps: [
			SIT,
			{ press: '.lobby .chips > .option:nth-child(3) > button' },
			{ scrollEnd: '.lobby .choices' },
		],
	});

/** How a game's phase plays: its view, the viewer's private view, and the server's clock. */
interface Phase {
	readonly view: object;
	readonly own?: unknown;
	/** The server's clock as the page opens, which the fixtures set their times on. */
	readonly clock?: number;
	/** When the phase closes: a minute after the clock, unless the fixtures say. */
	readonly deadline?: number;
	/** The room's phase, where the game's own isn't, as a Zapping's round's. */
	readonly roomPhase?: string;
	/** Who sits at the game, where the fixtures seat others than the Impostor's. */
	readonly people?: readonly Person[];
	/** The room's audience, as the game's fixtures have it. */
	readonly crowd?: Room['audience'];
	/** Who's watching: Beto, at his seat, unless it's Zoe from the room's audience. */
	readonly audience?: boolean;
	/** A variant of the phase, named after it. */
	readonly variant?: string;
	/** Beto hosts the room, rather than Ana. */
	readonly host?: boolean;
	/** A public room, which has no host: anyone seated leads its flow. */
	readonly public?: boolean;
	/** What the night's session adds, as its final. */
	readonly session?: Room['session'];
	/** The drawings the game keeps, by their blob id. */
	readonly blobs?: Room['blobs'];
}

/** What a game's state adds to its phase: the device's storage, steps, and what shows then. */
interface More {
	readonly storage?: Readonly<Record<string, string>>;
	readonly steps?: readonly Step[];
	readonly shows?: State['shows'];
}

/** A game's phase, which the room takes the player to by itself, and what else its state adds. */
function phase(id: string, name: string, play: Phase, more: More = {}): State {
	const clock = play.clock ?? 0;
	const game: GameState = {
		id,
		phase: play.roomPhase ?? name,
		deadline: play.deadline ?? clock + 60_000,
		view: play.view,
	};
	const parts = [id, name, play.variant, play.audience ? 'audience' : undefined];
	return stateOf(parts.filter((part) => part !== undefined).join('/'), more.shows ?? GAME, {
		...(more.storage ? { storage: more.storage } : {}),
		...(more.steps ? { steps: more.steps } : {}),
		room: {
			game,
			own: play.own ?? null,
			clock,
			...(play.people ? { people: play.people } : {}),
			...(play.host ? { host: BETO } : {}),
			...(play.public ? { public: true } : {}),
			...(play.audience ? { viewer: 'audience' } : {}),
			...(play.crowd ? { audience: play.crowd } : {}),
			...(play.session ? { session: play.session } : {}),
			...(play.blobs ? { blobs: play.blobs } : {}),
		},
	});
}

/** A fixture's view of a phase, which must be there: a phase renamed fails the check. */
function viewOf(views: Readonly<Record<string, object>>, name: string): object {
	const view = views[name];
	if (view === undefined) throw new Error(`The fixtures have no view of ${name}.`);
	return view;
}

const IMPOSTOR = Object.keys(impostor.VIEWS).flatMap((name) => {
	const seated = (impostor.SEATED_PHASES as readonly string[]).includes(name);
	return [
		phase('impostor', name, {
			view: viewOf(impostor.VIEWS, name),
			own: seated ? impostor.PRIVATE.civilian() : null,
		}),
		phase('impostor', name, {
			view: impostor.seatedView(name as keyof typeof impostor.VIEWS),
			audience: true,
		}),
	];
});

// A full table of twelve, Beto on his turn to give a clue, in the phases where how many sit there
// changes the screen most.
const IMPOSTOR_TWELVE = Object.entries(impostor.TWELVE_VIEWS).map(([name, view]) =>
	phase('impostor', name, {
		view,
		own: (impostor.SEATED_PHASES as readonly string[]).includes(name)
			? impostor.PRIVATE.civilian()
			: null,
		people: impostor.TWELVE_SEATS,
		variant: 'twelve',
	}),
);

// The second round's writing, twenty seconds in.
const TUTTI_FRUTTI_CLOCK = tuttiFrutti.INPUT_OPENS_AT + 20_000;
const TUTTI_FRUTTI_OWN: Readonly<Record<string, unknown>> = {
	category_write: tuttiFrutti.PRIVATE.category(),
	writing: tuttiFrutti.PRIVATE.answers(),
	closing: tuttiFrutti.PRIVATE.answers(),
};
const TUTTI_FRUTTI = [
	...Object.keys(tuttiFrutti.VIEWS).flatMap((name) => [
		phase('tutti_frutti', name, {
			view: viewOf(tuttiFrutti.VIEWS, name),
			own: TUTTI_FRUTTI_OWN[name] ?? null,
			clock: TUTTI_FRUTTI_CLOCK,
		}),
		phase('tutti_frutti', name, {
			view: viewOf(tuttiFrutti.AUDIENCE_VIEWS, name),
			clock: TUTTI_FRUTTI_CLOCK,
			audience: true,
		}),
	]),
	// A word the server didn't let through, still in its field, which says so.
	phase(
		'tutti_frutti',
		'writing',
		{
			view: viewOf(tuttiFrutti.VIEWS, 'writing'),
			own: tuttiFrutti.PRIVATE.answers(),
			clock: TUTTI_FRUTTI_CLOCK,
			variant: 'blocked-word',
		},
		{
			steps: [
				{ type: { into: '.sheet li:nth-child(2) input', text: 'Mean word' } },
				{
					send: { t: 'private', seq: 2, data: tuttiFrutti.PRIVATE.blocked({ color: 'Mean word' }) },
				},
			],
			shows: '.sheet [aria-invalid="true"]',
		},
	),
	// Beto's objection to Ana's answer, ringed as anything picked.
	phase('tutti_frutti', 'review', {
		view: tuttiFrutti.OBJECTED_REVIEW,
		clock: TUTTI_FRUTTI_CLOCK,
		variant: 'objecting',
	}),
	// The lobby as Beto hosts it, its advanced options open on the categories he picks, two of them
	// his own, and scrolled to their end by a press on the timers the room holds, which asks nothing:
	// the lobby's start stays over what passes under it, which axe-core counts as covering it.
	stateOf('tutti_frutti/lobby/advanced', '.picker .chips', {
		room: {
			...HOSTED_ROOM,
			selected: {
				id: 'tutti_frutti',
				options: {
					...TUTTI_FRUTTI_PRESETS.normal,
					gamer: false,
					categoryMode: 'chosen',
					chosen: TUTTI_FRUTTI_CLASSIC.slice(0, 6),
					custom: ['Things in a fridge', 'A Simpsons character'],
				},
			},
			bots: { max: 4, seats: 0, humansOnly: [] },
		},
		steps: [
			SIT,
			{ press: '.fold > button[aria-expanded="false"]' },
			{ press: '.fold .body > .segmented:last-child .picked' },
		],
	}),
];

const RATE_OWN: Readonly<Record<string, unknown>> = {
	writing: rate.PRIVATE.writing(),
	rating: rate.PRIVATE.rating(),
	reveal: rate.PRIVATE.reveal(),
	round_result: rate.PRIVATE.over(),
	game_over: rate.PRIVATE.over(),
};
const RATE = Object.keys(rate.VIEWS).flatMap((name) => [
	phase('rate', name, { view: viewOf(rate.VIEWS, name), own: RATE_OWN[name], clock: rate.NOW }),
	phase('rate', name, {
		view: rate.seatedView(name as keyof typeof rate.VIEWS),
		clock: rate.NOW,
		audience: true,
	}),
]);

const DILEMMA = Object.keys(dilemma.VIEWS).flatMap((name) => {
	const view = viewOf(dilemma.VIEWS, name);
	return [
		phase('dilemma', name, {
			view,
			// Beto hasn't picked yet.
			own: name === 'choose' ? { index: 3, role: 'player', choice: null } : null,
			deadline: dilemma.CLOSES_AT,
		}),
		phase('dilemma', name, {
			view: viewOf(dilemma.AUDIENCE_VIEWS, name),
			deadline: dilemma.CLOSES_AT,
			crowd: dilemma.crowdOf(),
			audience: true,
		}),
	];
});

const HIDDEN_WORD = [
	...Object.keys(hiddenWord.VIEWS).map((name) =>
		phase('hidden_word', name, { view: viewOf(hiddenWord.VIEWS, name) }),
	),
	// Beto's own turn, where the letters are his to ask for.
	phase('hidden_word', 'turn', {
		view: { ...hiddenWord.VIEWS.turn, turnOf: BETO, next: CARO },
		variant: 'yours',
	}),
	// His turn at a full table of twelve, the most the turn order shows.
	phase('hidden_word', 'turn', {
		view: hiddenWord.TWELVE_TURN,
		people: hiddenWord.TWELVE_SEATS,
		variant: 'twelve',
	}),
	// The same turn, with Beto risking the word: two of its three hidden letters typed in.
	phase(
		'hidden_word',
		'turn',
		{ view: { ...hiddenWord.VIEWS.turn, turnOf: BETO, next: CARO }, variant: 'risk' },
		{
			steps: [
				{ press: '.keys .open button' },
				{ press: '.keys button[data-letter="p"]' },
				{ press: '.keys button[data-letter="l"]' },
			],
			shows: '.keys .send button',
		},
	),
	...Object.keys(hiddenWord.AUDIENCE_VIEWS).map((name) =>
		phase('hidden_word', name === 'asked' ? 'turn' : name, {
			view: viewOf(hiddenWord.AUDIENCE_VIEWS, name),
			crowd: hiddenWord.crowdOf(name === 'asked' ? hiddenWord.AUDIENCE_VOTE : null),
			audience: true,
			...(name === 'asked' ? { variant: 'asked' } : {}),
		}),
	),
	phase('hidden_word', 'game_over', { view: hiddenWord.VIEWS.game_over, audience: true }),
];

// Five seconds into the question's answering.
const QUIZ_CLOCK = quiz.OPENS_AT + 5_000;
// A question Beto hasn't answered yet.
const QUIZ_QUESTION: Phase = {
	view: { ...quiz.VIEWS.question, answered: [ANA] },
	own: { index: 3, role: 'player', choice: null },
	clock: QUIZ_CLOCK,
	deadline: quiz.DEADLINE,
};
const QUIZ = Object.keys(quiz.VIEWS).flatMap((name) => [
	phase(
		'quiz',
		name,
		name === 'question'
			? QUIZ_QUESTION
			: { view: viewOf(quiz.VIEWS, name), own: null, clock: QUIZ_CLOCK, deadline: quiz.DEADLINE },
	),
	phase('quiz', name, {
		view: viewOf(quiz.AUDIENCE_VIEWS, name),
		clock: QUIZ_CLOCK,
		deadline: quiz.DEADLINE,
		crowd: quiz.crowdOf(),
		audience: true,
	}),
]);

// Five seconds into the hand.
const TWENTY_ONE_CLOCK = 5_000;
const TWENTY_ONE = Object.keys(twentyOne.VIEWS).flatMap((name) => [
	phase('twenty_one', name, {
		view: viewOf(twentyOne.VIEWS, name),
		own: name === 'play' ? twentyOne.OWN : null,
		clock: TWENTY_ONE_CLOCK,
		deadline: twentyOne.DEADLINE,
	}),
	phase('twenty_one', name, {
		// The audience's seat isn't dealt into the game's end: its view is everyone's.
		view: viewOf(
			name in twentyOne.AUDIENCE_VIEWS ? twentyOne.AUDIENCE_VIEWS : twentyOne.VIEWS,
			name,
		),
		own: name === 'play' ? twentyOne.AUDIENCE_OWN : null,
		clock: TWENTY_ONE_CLOCK,
		deadline: twentyOne.DEADLINE,
		audience: true,
	}),
]);
const TWENTY_ONE_MORE = [
	// The hand's result once every hand turned, a second after the reveal: how Beto's hand ended,
	// every row's, and everyone's points.
	phase('twenty_one', 'result', {
		view: twentyOne.VIEWS.result,
		clock: twentyOne.VIEWS.result.revealAt + 1_000,
		deadline: twentyOne.DEADLINE,
		variant: 'turned',
	}),
	// Beto's hand in the secret card, in streamer mode.
	phase(
		'twenty_one',
		'play',
		{
			view: twentyOne.VIEWS.play,
			own: twentyOne.OWN,
			clock: TWENTY_ONE_CLOCK,
			deadline: twentyOne.DEADLINE,
			variant: 'secret-card',
		},
		{ storage: { 'partydita.streamerMode': 'on' }, shows: '.secret[role="group"]' },
	),
	// Two and three at the game, Beto's table alone, where a computer's column holds only the points:
	// the hand played and its result once every hand turned.
	...Object.entries({ two: twentyOne.TWO, three: twentyOne.THREE }).flatMap(([count, room]) => [
		phase('twenty_one', 'play', {
			view: room.play,
			own: twentyOne.OWN,
			clock: TWENTY_ONE_CLOCK,
			deadline: twentyOne.DEADLINE,
			people: room.seats,
			variant: count,
		}),
		phase('twenty_one', 'result', {
			view: room.result,
			clock: room.result.revealAt + 1_000,
			deadline: twentyOne.DEADLINE,
			people: room.seats,
			variant: `${count}-turned`,
		}),
	]),
	// Five and nine at the game, Beto against Ana and Caro and everyone else two to a table: the
	// hand played, its result once every hand turned, and Beto's hand in the secret card.
	...Object.entries({ five: twentyOne.FIVE, nine: twentyOne.NINE }).flatMap(([count, room]) => [
		phase('twenty_one', 'play', {
			view: room.play,
			own: twentyOne.OWN,
			clock: TWENTY_ONE_CLOCK,
			deadline: twentyOne.DEADLINE,
			people: room.seats,
			variant: count,
		}),
		phase('twenty_one', 'result', {
			view: room.result,
			clock: room.result.revealAt + 1_000,
			deadline: twentyOne.DEADLINE,
			people: room.seats,
			variant: `${count}-turned`,
		}),
		phase(
			'twenty_one',
			'play',
			{
				view: room.play,
				own: twentyOne.OWN,
				clock: TWENTY_ONE_CLOCK,
				deadline: twentyOne.DEADLINE,
				people: room.seats,
				variant: `${count}-secret-card`,
			},
			{ storage: { 'partydita.streamerMode': 'on' }, shows: '.secret[role="group"]' },
		),
	]),
	// Five at the game, Beto watching the hand, which he came in after: every table a line, as it's
	// played and once every hand turned.
	phase('twenty_one', 'play', {
		view: twentyOne.FIVE_WATCHED.play,
		clock: TWENTY_ONE_CLOCK,
		deadline: twentyOne.DEADLINE,
		people: twentyOne.FIVE_WATCHED.seats,
		variant: 'watching',
	}),
	phase('twenty_one', 'result', {
		view: twentyOne.FIVE_WATCHED.result,
		clock: twentyOne.FIVE_WATCHED.result.revealAt + 1_000,
		deadline: twentyOne.DEADLINE,
		people: twentyOne.FIVE_WATCHED.seats,
		variant: 'watching-turned',
	}),
];

// A Zapping's round is Trivia's question, as Trivia's fixtures have it.
const shuffleView = (name: string): object =>
	name === 'round'
		? {
				...shuffle.VIEWS.round,
				current: {
					game: 'quiz',
					phase: 'question',
					deadline: quiz.DEADLINE,
					view: quiz.VIEWS.question,
				},
			}
		: viewOf(shuffle.VIEWS, name);
const SHUFFLE = Object.keys(shuffle.VIEWS).flatMap((name) => {
	const round = name === 'round';
	const play = {
		view: shuffleView(name),
		roomPhase: shuffle.ROOM_PHASES[name as keyof typeof shuffle.ROOM_PHASES],
		people: shuffle.SEATS,
		...(round ? { clock: QUIZ_CLOCK, deadline: quiz.DEADLINE } : { deadline: shuffle.DEADLINE }),
	};
	return [
		phase('shuffle', name, {
			...play,
			own: round ? { index: 3, role: 'player', choice: null } : null,
		}),
		phase('shuffle', name, { ...play, audience: true }),
	];
});
// The spin as its host sees it, the skip in its banner, and the question the skip asks first.
const SHUFFLE_SPIN: Phase = {
	view: shuffle.VIEWS.spin,
	roomPhase: shuffle.ROOM_PHASES.spin,
	people: shuffle.SEATS,
	deadline: shuffle.DEADLINE,
	host: true,
};
/** The Zapping's players while Beto watches it: everyone but him, until the next spin seats him. */
const WATCHED_PLAYERS = [ANA, CARO, DANI];
/** The public room in its Zapping's Trivia round, Beto in its plaza, as he came in mid-game. */
const ZAPPING_WATCHED: Room = {
	...PUBLIC_ROOM,
	game: {
		id: 'shuffle',
		phase: shuffle.ROOM_PHASES.round,
		deadline: quiz.DEADLINE,
		view: { ...(shuffleView('round') as object), players: WATCHED_PLAYERS },
	},
	people: shuffle.SEATS,
	clock: QUIZ_CLOCK,
	plaza: [BETO],
};
/** Its standings after that round: Ana won it, Caro came second, Dani got nothing. */
const ZAPPING_WATCHED_STANDINGS: Room = {
	...ZAPPING_WATCHED,
	game: {
		id: 'shuffle',
		phase: shuffle.ROOM_PHASES.standings,
		deadline: QUIZ_CLOCK + 5_000,
		view: {
			...shuffle.VIEWS.standings,
			players: WATCHED_PLAYERS,
			history: [
				...shuffle.VIEWS.standings.history.slice(0, 1),
				{
					game: 'quiz',
					places: { [ANA]: 1, [CARO]: 2, [DANI]: null },
					points: { [ANA]: 10, [CARO]: 7, [DANI]: 0 },
					double: false,
				},
			],
		},
	},
};
const SHUFFLE_MORE = [
	phase('shuffle', 'spin', { ...SHUFFLE_SPIN, variant: 'host' }),
	phase(
		'shuffle',
		'spin',
		{ ...SHUFFLE_SPIN, variant: 'skip' },
		{
			steps: [{ press: '.banner .icon-button[aria-haspopup="dialog"]' }],
			shows: '.scrim [role="dialog"]',
		},
	),
	// A round of ¡Cambio!, its one block with no hearts, each one's tally in their place, a second
	// into its first microgame's play, which goes on as the page runs.
	phase('shuffle', 'round', {
		view: {
			...shuffle.VIEWS.round,
			current: {
				game: 'cambio',
				phase: 'playing',
				deadline: cambio.NOW + 60_000,
				view: cambio.ZAPPING_VIEWS.playing,
			},
		},
		roomPhase: 'cambio:playing',
		people: cambio.SEATS,
		clock: cambio.NOW,
		deadline: cambio.NOW + 60_000,
		variant: 'cambio',
	}),
	// Beto came into the public room in its Zapping's Trivia round, and joined from its plaza: at the
	// table, he watches until the next spin seats him, "You're watching · You play next round" at the
	// top, and under the banner, whom he follows among the round's people, each face a button.
	stateOf('shuffle/round/watching', '.head .follow', {
		room: ZAPPING_WATCHED,
		storage: TIP_SEEN,
		steps: [{ press: PLAZA_JOIN }],
	}),
	// The same, by the question's own place: over the dimmed options, only "You're watching", in the
	// table's words, since the top says when he plays, never Trivia's own "from the next question".
	stateOf('shuffle/round/watching/line', named('table.watching', 'text'), {
		room: ZAPPING_WATCHED,
		storage: TIP_SEEN,
		steps: [{ press: PLAZA_JOIN }],
	}),
	// The round over, its standings say how the one he followed did in it.
	stateOf('shuffle/standings/watching', '.standings .followed', {
		room: ZAPPING_WATCHED,
		storage: TIP_SEEN,
		steps: [{ press: PLAZA_JOIN }, { send: changeTo(ZAPPING_WATCHED_STANDINGS) }],
	}),
];

// Each phase just after its reveal, past the drumroll.
const AWARDS = Object.entries(awards.VIEWS).flatMap(([name, view]) => [
	phase('awards', name, { view, people: awards.SEATS, clock: view.revealAt + 1_000 }),
	phase('awards', name, {
		view,
		people: awards.SEATS,
		clock: view.revealAt + 1_000,
		audience: true,
	}),
]);
const AWARDS_MORE = [
	// An award as its host sees it once it's revealed: its place and "End game" in the header, and
	// "Next" at the foot.
	phase('awards', 'award', {
		view: awards.VIEWS.award,
		people: awards.SEATS,
		clock: awards.VIEWS.award.revealAt + 1_000,
		host: true,
		variant: 'host',
	}),
	// The same award in a public room, which has no host: "Next" is anyone's seated in it, and "End
	// game" nobody's.
	phase('awards', 'award', {
		view: awards.VIEWS.award,
		people: awards.SEATS,
		clock: awards.VIEWS.award.revealAt + 1_000,
		public: true,
		variant: 'public',
	}),
	// Its drumroll, drawn out for as long as the check takes, "Next" waiting through it.
	phase('awards', 'award', {
		view: { ...awards.VIEWS.award, revealAt: awards.VIEWS.award.shownAt + 600_000 },
		people: awards.SEATS,
		clock: awards.VIEWS.award.shownAt + 1_000,
		host: true,
		variant: 'drumroll',
	}),
];

// The night of a full table of twelve, the Impostor's, with ten awards, one of them a tie and one
// quoting what someone wrote, which the postcard never shows; each row with the awards it took.
const TWELVE_NIGHT = (() => {
	const ids = impostor.TWELVE_SEATS.map(({ id }) => id);
	const at = (i: number): string => ids[i % ids.length] ?? '';
	const given = [
		{ id: 'lucky', game: 'twenty_one', winners: [at(3)], value: 2 },
		{ id: 'encyclopedia', game: 'quiz', winners: [at(1)], value: 9 },
		{ id: 'fastest', game: 'quiz', winners: [at(5)], value: 2_300 },
		{ id: 'framed', game: 'impostor', winners: [at(6)], value: 4 },
		{ id: 'detective', game: 'impostor', winners: [at(4), at(9)], value: 3 },
		{ id: 'telepath', game: 'rate', winners: [at(7)], value: 4 },
		{ id: 'basta_burn', game: 'tutti_frutti', winners: [at(10)], value: 2 },
		{
			id: 'disputed',
			game: 'tutti_frutti',
			winners: [at(11)],
			value: 4,
			text: 'a pineapple pizza',
			context: 'Something you eat',
		},
		{ id: 'all_rounder', game: null, winners: [at(2)], value: 4 },
		{ id: 'mvp', game: null, winners: [at(0)], value: 58 },
	];
	return {
		...awards.VIEWS.table,
		played: 12,
		total: given.length,
		index: given.length,
		names: Object.fromEntries(impostor.TWELVE_SEATS.map(({ id, name }) => [id, name])),
		awards: given,
		table: ids.map((id, i) => ({
			id,
			played: 12,
			points: 58 - i * 4,
			wins: Math.max(0, 3 - i),
			awards: given.filter(({ winners }) => winners.includes(id)).map((award) => award.id),
		})),
		highlight: 'mvp',
	};
})();

// The night's awards have no lobby: the host starts them from the table's choice, or the strip over
// a lobby.
const LOBBIES = [
	'impostor',
	'tutti_frutti',
	'rate',
	'dilemma',
	'hidden_word',
	'quiz',
	'twenty_one',
	'shuffle',
	'cambio',
	'doodle_chain',
].map(lobby);

/** Every option a room's lobby holds for the Impostor, each in the range the API documents. */
const IMPOSTOR_OPTIONS = {
	category: 'mix',
	region: '',
	rounds: 0,
	laps: 0,
	turnSec: 0,
	discussionSec: 60,
	voteSec: 30,
	timeScale: 1,
	hideWord: 'auto',
	gamer: false,
};

/** The Impostor's last chance, with Beto the caught impostor. */
const IMPOSTOR_GUESSING = {
	...impostor.VIEWS.impostor_guess,
	guess: { ...(impostor.VIEWS.impostor_guess as { guess: object }).guess, impostorId: BETO },
};

// ¡Cambio!: Beto plays the block, a second into its first microgame's play, which goes on as the
// page runs; Zoe watches it from the room's audience; and the same in a game of 2, sharing the
// hearts, at a full table of twelve, whose strip of hearts takes two lines, out and watching the
// others' verdicts, with each other microgame first instead of La cuerda, past a miss of Beto's, who
// plays on, and as a round of the Zapping too; and the block played out, everyone's points in its
// last microgame side by side, alone and in a game of 2 with their score; and as its last
// microgame's change lands, each face paid its points into its total, alone and as a round of the
// Zapping.
const CAMBIO = Object.entries(cambio.VIEWS).flatMap(([name, view]) => [
	phase('cambio', name, { view, people: cambio.SEATS, clock: cambio.NOW }),
	phase('cambio', name, { view, people: cambio.SEATS, clock: cambio.NOW, audience: true }),
]);
const TWELVE = impostor.TWELVE_SEATS.map(({ id }) => id);
const eachOfTwelve = <T>(value: (k: number) => T): Record<string, T> =>
	Object.fromEntries(TWELVE.map((id, k) => [id, value(k)]));
const CAMBIO_MORE = [
	...Object.entries(cambio.DUO_VIEWS).map(([name, view]) =>
		phase('cambio', name, { view, people: cambio.SEATS, clock: cambio.NOW, variant: 'duo' }),
	),
	phase('cambio', 'playing', {
		view: {
			...cambio.VIEWS.playing,
			players: TWELVE,
			in: TWELVE,
			hearts: eachOfTwelve((k) => 4 - (k % 4)),
			results: eachOfTwelve(() => [null, null, null, null]),
			extra: eachOfTwelve(() => [null, null, null, null]),
			out: {},
			passed: eachOfTwelve(() => 4),
			points: eachOfTwelve(() => 0),
			last: null,
		},
		people: impostor.TWELVE_SEATS,
		clock: cambio.NOW,
		variant: 'twelve',
	}),
	// Beto out, watching the others' verdicts over their faces: Ana's check and Caro's cross.
	phase('cambio', 'playing', {
		view: cambio.FELL,
		people: cambio.SEATS,
		clock: cambio.NOW,
		variant: 'fell',
	}),
	phase('cambio', 'playing', {
		view: cambio.PLAYED,
		people: cambio.SEATS,
		clock: cambio.NOW,
		variant: 'played',
	}),
	phase('cambio', 'playing', {
		view: cambio.DUO_PLAYED,
		people: cambio.SEATS,
		clock: cambio.NOW,
		variant: 'played-duo',
	}),
	// As a round of the Zapping: its countdown, which says how many microgames it has, and its one
	// block, with each one's tally in place of hearts.
	...Object.entries(cambio.ZAPPING_VIEWS).map(([name, view]) =>
		phase('cambio', name, { view, people: cambio.SEATS, clock: cambio.NOW, variant: 'zapping' }),
	),
	// The block's last microgame just ended, the stage held still as its change lands, and the room
	// brings everyone's points in it: each face is paid them, flying up into its total of the match;
	// and the same as a round of the Zapping.
	...(
		[
			['paid', cambio.PAYING, cambio.PAID],
			['zapping-paid', cambio.ZAPPING_PAYING, cambio.ZAPPING_PAID],
		] as const
	).map(([variant, paying, paid]) =>
		phase(
			'cambio',
			'playing',
			{ view: paying, people: cambio.SEATS, clock: cambio.NOW, variant },
			{
				steps: [
					{
						send: changeTo({
							game: {
								id: 'cambio',
								phase: 'playing',
								deadline: cambio.NOW + 60_000,
								view: paid,
							},
							own: null,
							clock: cambio.NOW,
							people: cambio.SEATS,
						}),
					},
				],
			},
		),
	),
	...(['infla', 'carril', 'apila', 'puente', 'salto', 'tronco'] as const).map((first) =>
		phase('cambio', 'playing', {
			view: { ...cambio.VIEWS.playing, list: [first, 'infla', 'cuerda', 'infla'] },
			people: cambio.SEATS,
			clock: cambio.NOW,
			variant: first,
		}),
	),
	// Beto let the rope catch him: his heart broken, at once, and the microgame played on.
	...(
		[
			['missed', cambio.MISSED],
			['zapping-missed', cambio.ZAPPING_MISSED],
		] as const
	).map(([variant, view]) =>
		phase('cambio', 'playing', { view, people: cambio.SEATS, clock: cambio.NOW, variant }),
	),
];

// Garabato en cadena: Beto at each phase, with his own part of it, the room giving the drawings it
// keeps; Zoe watching a drawing turn from the room's audience; the phrase Beto draws in the secret
// card, in streamer mode; and the rules from the header's "?", with the credit for the bots' doodles.
const DOODLE_PLAY = {
	clock: doodleChain.NOW,
	people: doodleChain.SEATS,
	blobs: Object.fromEntries(
		['0:1', '0:3', '1:1', '3:1'].map((id) => [id, doodleChain.DRAWING_WIRE]),
	),
};
const DOODLE_OWN: Readonly<Record<string, unknown>> = {
	write: doodleChain.PRIVATE.write,
	draw: doodleChain.PRIVATE.draw,
	describe: doodleChain.PRIVATE.describe,
	reveal: doodleChain.PRIVATE.likes,
	game_over: doodleChain.PRIVATE.likes,
};
// Its reveal as Beto hosts it: Caro's drawing with its report and its hiding at its foot, before
// his "me encanta"; each one's question; the drawing he reported, gone from his screen, the focus on
// the words in its place; and one the host hid, as Beto, who doesn't host, sees it.
const DOODLE_HOSTED = {
	...DOODLE_PLAY,
	view: doodleChain.VIEWS.reveal,
	own: DOODLE_OWN.reveal,
	host: true,
};
/** The step's foot's report, then its hiding, by their place: their names follow the language. */
const DOODLE_REPORT: Step = { press: '.step .foot > button:nth-child(1)' };
const DOODLE_HIDE: Step = { press: '.step .foot > button:nth-child(2)' };
/** The question's answer, after its "Cancel". */
const DOODLE_YES: Step = { press: '[role="dialog"] .actions > button:last-child' };
const DOODLE_GONE = '.step .gone';
const DOODLE_MODERATION = [
	phase('doodle_chain', 'reveal', { ...DOODLE_HOSTED, variant: 'moderate' }),
	phase(
		'doodle_chain',
		'reveal',
		{ ...DOODLE_HOSTED, variant: 'report-ask' },
		{ steps: [DOODLE_REPORT], shows: '[role="dialog"]' },
	),
	phase(
		'doodle_chain',
		'reveal',
		{ ...DOODLE_HOSTED, variant: 'reported' },
		{ steps: [DOODLE_REPORT, DOODLE_YES], shows: DOODLE_GONE },
	),
	phase(
		'doodle_chain',
		'reveal',
		{ ...DOODLE_HOSTED, variant: 'hide-ask' },
		{ steps: [DOODLE_HIDE], shows: '[role="dialog"]' },
	),
	phase(
		'doodle_chain',
		'reveal',
		{ ...DOODLE_PLAY, view: doodleChain.HIDDEN_REVEAL, own: DOODLE_OWN.reveal, variant: 'hidden' },
		{ shows: DOODLE_GONE },
	),
];
/** A round of Garabato en cadena in a private room's Zapping, its turn's clock closing the phase. */
const doodleRound = (phase: 'write' | 'draw' | 'describe' | 'reveal', view: object): object => ({
	...shuffle.VIEWS.round,
	current: { game: 'doodle_chain', phase, deadline: doodleChain.NOW + 60_000, view },
});
// Garabato en cadena in the Zapping: the wheel landing on it, with its line; Beto writing his
// phrase, with his idea, drawing Ana's, then describing a drawing, each turn counted of the round's
// three; and, as he hosts, a card 4 s in, Beto's phrase over Caro's drawing and Dani's description,
// its rescued words lit, with the drawing's report and hiding, the "me encanta" and "Next".
const DOODLE_ZAPPING = [
	phase('shuffle', 'spin', {
		view: { ...shuffle.VIEWS.spin, next: 'doodle_chain' },
		roomPhase: shuffle.ROOM_PHASES.spin,
		people: doodleChain.SEATS,
		deadline: shuffle.DEADLINE,
		variant: 'doodle',
	}),
	...(
		[
			['write', doodleChain.ZAPPING_VIEWS.write, doodleChain.PRIVATE.write],
			['draw', doodleChain.ZAPPING_VIEWS.draw, doodleChain.PRIVATE.draw],
			['describe', doodleChain.ZAPPING_VIEWS.describe, doodleChain.PRIVATE.describe],
		] as const
	).map(([name, view, own]) =>
		phase('shuffle', 'round', {
			...DOODLE_PLAY,
			view: doodleRound(name, view),
			roomPhase: `doodle_chain:${name}`,
			deadline: doodleChain.NOW + 60_000,
			own,
			variant: `doodle-${name}`,
		}),
	),
	phase('shuffle', 'round', {
		...DOODLE_PLAY,
		view: doodleRound('reveal', doodleChain.ZAPPING_DESCRIBED),
		roomPhase: 'doodle_chain:reveal',
		deadline: doodleChain.NOW + 60_000,
		own: doodleChain.PRIVATE.likes,
		host: true,
		variant: 'doodle-card',
	}),
];
const DOODLE_CHAIN = [
	...Object.keys(doodleChain.VIEWS).map((name) =>
		phase('doodle_chain', name, {
			...DOODLE_PLAY,
			view: viewOf(doodleChain.VIEWS, name),
			own: DOODLE_OWN[name],
		}),
	),
	phase('doodle_chain', 'draw', { ...DOODLE_PLAY, view: doodleChain.VIEWS.draw, audience: true }),
	phase(
		'doodle_chain',
		'draw',
		{
			...DOODLE_PLAY,
			view: doodleChain.VIEWS.draw,
			own: doodleChain.PRIVATE.draw,
			variant: 'secret-card',
		},
		{ storage: { 'partydita.streamerMode': 'on' }, shows: '.secret[role="group"]' },
	),
	phase(
		'doodle_chain',
		'write',
		{ ...DOODLE_PLAY, view: doodleChain.VIEWS.write, own: DOODLE_OWN.write, variant: 'rules' },
		{ steps: [press('kit.rules')], shows: named('kit.rules', 'dialog') },
	),
	...DOODLE_MODERATION,
];

const GAMES: readonly State[] = [
	...LOBBIES,
	// The Impostor's lobby as its host sees it with every option the room holds: where the words are
	// from and the gamer categories too.
	stateOf('impostor/lobby/options', LOBBY, {
		room: {
			...HOSTED_ROOM,
			selected: { id: 'impostor', options: IMPOSTOR_OPTIONS },
			bots: { max: 4, seats: 0, humansOnly: [] },
		},
		steps: [SIT],
	}),
	// Its category open: every category, with its icon, across the chips.
	chipLobby('impostor', IMPOSTOR_OPTIONS),
	chipLobby('hidden_word', {
		...HIDDEN_WORD_PRESETS.normal,
		autoMaxSec: HIDDEN_WORD_AUTO_MAX_SECONDS[0],
	}),
	advancedLobby('quiz', QUIZ_PRESETS.normal),
	// Lobbies taller than the screen, as a computer's: a controller's d-pad reaches what follows
	// them from their Start bar, wherever they're scrolled to.
	advancedLobby('impostor', {
		category: 'mix',
		region: '',
		rounds: 0,
		laps: 0,
		turnSec: 0,
		discussionSec: 60,
		voteSec: 30,
		timeScale: 1,
		hideWord: 'auto',
		gamer: false,
	}),
	advancedLobby('rate', {
		...RATE_PRESETS.normal,
		revealSec: RATE_REVEAL_SECONDS[0],
		resultSec: RATE_RESULT_SECONDS[0],
	}),
	chipLobby('dilemma', DILEMMA_PRESETS.normal),
	...IMPOSTOR,
	...IMPOSTOR_TWELVE,
	// The game's end in a public room, which has no host: "Back to the lobby" and "Play again" are
	// anyone's seated in it, and "End game" nobody's.
	phase(
		'impostor',
		'game_over',
		{ view: viewOf(impostor.VIEWS, 'game_over'), public: true, variant: 'public' },
		{ shows: named('kit.again', 'button') },
	),
	phase('impostor', 'role_reveal', {
		view: impostor.VIEWS.role_reveal,
		own: impostor.PRIVATE.impostor(),
		variant: 'impostor',
	}),
	// Beto's secret in the secret card, in streamer mode; and on his turn to give a clue, the card
	// over the foot of the phase, which scrolls its last control clear of it.
	phase(
		'impostor',
		'role_reveal',
		{ view: impostor.VIEWS.role_reveal, own: impostor.PRIVATE.civilian(), variant: 'secret-card' },
		{ storage: { 'partydita.streamerMode': 'on' }, shows: '.secret[role="group"]' },
	),
	phase(
		'impostor',
		'clues',
		{ view: impostor.VIEWS.clues, own: impostor.PRIVATE.civilian(), variant: 'secret-card' },
		{ storage: { 'partydita.streamerMode': 'on' }, shows: '.secret[role="group"]' },
	),
	// Beto, the caught impostor, guessing the word; and as the host at the discussion, "Vote now"
	// under the players and "End game" in the header.
	phase('impostor', 'impostor_guess', {
		view: IMPOSTOR_GUESSING,
		own: impostor.PRIVATE.impostor(),
		variant: 'impostor',
	}),
	phase('impostor', 'discussion', {
		view: impostor.VIEWS.discussion,
		own: impostor.PRIVATE.civilian(),
		host: true,
		variant: 'host',
	}),
	// The gestures and quick phrases, from Emotes among the game's buttons.
	phase(
		'impostor',
		'vote',
		{ view: impostor.VIEWS.vote, own: impostor.PRIVATE.civilian(), variant: 'moments' },
		{ steps: [OPEN_MOMENTS], shows: named('moments.title', 'dialog') },
	),
	// The game's sound menu, from its speaker.
	phase(
		'impostor',
		'vote',
		{ view: impostor.VIEWS.vote, own: impostor.PRIVATE.civilian(), variant: 'sound' },
		{ steps: [press('sound.title')], shows: named('sound.title', 'dialog') },
	),
	// The game's end as its host sees it, "Play again" beside the way back to the lobby and "Share";
	// the night's final's, whose end opens the awards, with no "Play again"; and a game that ended for
	// too few players, Beto alone left, on the one step of the podium.
	phase(
		'impostor',
		'game_over',
		{ view: impostor.VIEWS.game_over, host: true, variant: 'host' },
		{ shows: named('kit.again', 'button') },
	),
	phase(
		'impostor',
		'game_over',
		{ view: impostor.VIEWS.game_over, host: true, session: NIGHT_FINAL_NEXT, variant: 'final' },
		{ shows: named('kit.toLobby', 'button') },
	),
	phase('quiz', 'game_over', {
		view: {
			...quiz.VIEWS.game_over,
			players: [BETO],
			right: { [BETO]: 3 },
			history: quiz.VIEWS.game_over.history.slice(0, 4),
			winners: [BETO],
			endReason: 'not_enough_players',
		},
		clock: QUIZ_CLOCK,
		deadline: quiz.DEADLINE,
		variant: 'early',
	}),
	// Sharing the game's result as an image, from its podium's "Share", and the night's postcard, from
	// its table's "Share the night", the night of four and a full table's.
	phase(
		'impostor',
		'game_over',
		{ view: impostor.VIEWS.game_over, variant: 'share' },
		{ steps: [press('share.share')], shows: SHARED_IMAGE },
	),
	phase(
		'awards',
		'table',
		{
			view: { ...awards.VIEWS.table, highlight: 'mvp' },
			people: awards.SEATS,
			clock: awards.VIEWS.table.revealAt + 1_000,
			variant: 'share',
		},
		{ steps: [SHARE_NIGHT], shows: SHARED_IMAGE },
	),
	phase(
		'awards',
		'table',
		{
			view: TWELVE_NIGHT,
			people: impostor.TWELVE_SEATS,
			clock: awards.VIEWS.table.revealAt + 1_000,
			variant: 'share-twelve',
		},
		{ steps: [SHARE_NIGHT], shows: SHARED_IMAGE },
	),
	// The night's table after its final, headed by who won the night, and their name on its postcard.
	phase('awards', 'table', {
		view: { ...awards.VIEWS.table, final: true, champion: [awards.ANA] },
		people: awards.SEATS,
		clock: awards.VIEWS.table.revealAt + 1_000,
		variant: 'champion',
	}),
	phase(
		'awards',
		'table',
		{
			view: { ...awards.VIEWS.table, final: true, champion: [awards.ANA] },
			people: awards.SEATS,
			clock: awards.VIEWS.table.revealAt + 1_000,
			variant: 'share-champion',
		},
		{ steps: [SHARE_NIGHT], shows: SHARED_IMAGE },
	),
	...TUTTI_FRUTTI,
	...RATE,
	// The night's final in a phase that needs the screen's height, where a phone's strip shrinks to its
	// band: its mark for screen readers alone, where the 3D plaza draws.
	phase('rate', 'rating', {
		view: viewOf(rate.VIEWS, 'rating'),
		own: RATE_OWN.rating,
		clock: rate.NOW,
		session: NIGHT_FINAL_NEXT,
		variant: 'final',
	}),
	// Beto's number in the secret card, in streamer mode, while he writes.
	phase(
		'rate',
		'writing',
		{
			view: rate.VIEWS.writing,
			own: rate.PRIVATE.writing(),
			clock: rate.NOW,
			variant: 'secret-card',
		},
		{ storage: { 'partydita.streamerMode': 'on' }, shows: '.secret[role="group"]' },
	),
	...DILEMMA,
	// Beto's pick, ringed, the other side still a button that changes it.
	phase(
		'dilemma',
		'choose',
		{
			view: dilemma.VIEWS.choose,
			own: { index: 3, role: 'player', choice: 1 },
			deadline: dilemma.CLOSES_AT,
			variant: 'picked',
		},
		{ shows: '.half[aria-pressed="true"]' },
	),
	...HIDDEN_WORD,
	...QUIZ,
	// A game's layers over its place, and an option picked, on Trivia's question: the rules from the
	// header's "?", everyone's points from its chip, the host's question before ending the game, and
	// Beto's answer, ringed.
	phase(
		'quiz',
		'question',
		{ ...QUIZ_QUESTION, variant: 'rules' },
		{ steps: [press('kit.rules')], shows: named('kit.rules', 'dialog') },
	),
	phase(
		'quiz',
		'question',
		{ ...QUIZ_QUESTION, variant: 'scores' },
		{
			steps: [{ press: '.frame button[aria-haspopup="dialog"]' }],
			shows: named('kit.scores', 'dialog'),
		},
	),
	phase(
		'quiz',
		'question',
		{ ...QUIZ_QUESTION, host: true, variant: 'end' },
		{ steps: [press('kit.endGame')], shows: named('kit.endAsk', 'dialog') },
	),
	phase(
		'quiz',
		'question',
		{ ...QUIZ_QUESTION, variant: 'picked' },
		{
			steps: [press('kit.option', { letter: 'A', text: 'Canberra' })],
			shows: '.tile[aria-pressed="true"]',
		},
	),
	// A question that counts double, its banner over it.
	phase('quiz', 'question', {
		...QUIZ_QUESTION,
		view: {
			...QUIZ_QUESTION.view,
			question: { ...quiz.VIEWS.question.question, double: true },
		},
		variant: 'double',
	}),
	// The question read alone for longer than the check takes, nobody's answer in yet: "Get ready…"
	// in its options' place, which holds them unseen and out of reach.
	phase(
		'quiz',
		'question',
		{
			...QUIZ_QUESTION,
			view: { ...QUIZ_QUESTION.view, answered: [] },
			clock: quiz.OPENS_AT - 600_000,
			variant: 'reading',
		},
		{ shows: '.question .ready' },
	),
	...TWENTY_ONE,
	...TWENTY_ONE_MORE,
	advancedLobby('twenty_one', { hands: 10, decideSec: 20, doubleLast: true }),
	...SHUFFLE,
	...SHUFFLE_MORE,
	advancedLobby('shuffle', { stages: 5, games: [], doubleLast: true }),
	...AWARDS,
	...AWARDS_MORE,
	...CAMBIO,
	...CAMBIO_MORE,
	...DOODLE_CHAIN,
	...DOODLE_ZAPPING,
];

export const STATES: readonly State[] = [...SHELL, ...ROOM, ...GAMES];
