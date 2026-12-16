// The room's public view, the same for everyone in it: who's there, the host, the code, the game
// picked and the one running. The view is the truth: a screen draws from it, never from events.
import { roomAudience, type RoomAudience } from './audience';
import { CONTENT_LOCALES, type ContentLocale } from './locales';
import {
	arrayOf,
	nullable,
	number,
	object,
	oneOf,
	present,
	recordOf,
	string,
	type Reader,
} from './parse';

/** Spectators watch the running game; in the lobby, everyone is a player. */
export const PLAYER_ROLES = ['player', 'spectator'] as const;

export type PlayerRole = (typeof PLAYER_ROLES)[number];

/** A member of the room, connected or not. */
export interface RoomPlayer {
	/** A player's id, or a bot's (`@bot:1`). */
	readonly id: string;
	/**
	 * Their name in this room, which may differ from their profile's. While someone streams, and
	 * always in a public room, one the stream's filter blocks is replaced by a stand-in such as
	 * "Player 3".
	 */
	readonly name: string;
	readonly role: PlayerRole;
	/**
	 * Where they play (`RoomPlatform`), or `bot`. A string, since another app may send one this one
	 * doesn't know.
	 */
	readonly platform: string;
	/** Their avatar key, or null for the initial. */
	readonly avatar: string | null;
	/** Their 3D character's key, or null when they have none, as a bot never has. */
	readonly character: string | null;
	/** Their profile level, or null when unknown, as for a bot. */
	readonly level: number | null;
	/** Their streamer mode is on. The room is live while anyone in it is. */
	readonly live?: true;
	/**
	 * They're on Partydita's team, the people who make it, which a screen shows next to their name.
	 * The server decides who is, as they come into the room, and keeps it while they're a member.
	 * Never a guest or a bot.
	 */
	readonly team?: true;
	/**
	 * In a public room (`RoomView.public`), they're at its table: only those at it play its next
	 * game, and the others are in the plaza, where they watch it. A member sits down there with
	 * `sitAtTable`, `startGame` or `playAgain`, and stands up with `sitAtTable`, by going away or by
	 * leaving; a move keeps it. The room's bots always are. Left out in every other room, where
	 * everyone plays. Never worked out from `role`, which says only who plays the running game.
	 */
	readonly atTable?: true;
}

/** The game picked in the lobby. */
export interface SelectedGame {
	readonly id: string;
	/** Its options as the server understood them, defaults filled in, in the game's own shape. */
	readonly options: unknown;
}

/** The running game. */
export interface GameState {
	readonly id: string;
	readonly phase: string;
	/** When the phase closes, on the server's clock, or null. The server closes it by itself. */
	readonly deadline: number | null;
	/** The game's public view, in the game's own shape. */
	readonly view: unknown;
}

/** The last game's result, for the lobby. */
export interface LastResult {
	readonly gameId: string;
	/** Points by id, the audience's seat and bots included. Empty when the host ended the game. */
	readonly scores: Readonly<Record<string, number>>;
	/**
	 * The winners the game's podium named, ties sharing, in the server's order: the match's in the
	 * Zapping, never a round's. They need not be the top `scores`, since a game may break a tie on
	 * points and one who left mid-game wins nothing, so they're never worked out from them. The
	 * audience's seat and bots included. None when nobody won, when the host ended the game, also
	 * from the podium, and after the night's awards, which name no winner. Left out only in a result
	 * the room kept from before the API had it, which names nobody.
	 */
	readonly winners?: readonly string[];
	/** When it ended. */
	readonly at: number;
	/** The names of those in `scores` or `winners` who are no longer in the room, by id. */
	readonly names?: Readonly<Record<string, string>>;
}

/**
 * The room's bots, which the host seats in the lobby to play alone or fill the table, and which a
 * public room seats by itself (`RoomView.public`).
 */
export interface RoomBots {
	/** How many bots the room may have. */
	readonly max: number;
	/** How many bots would sit at the selected game with who is here now. Starting counts them. */
	readonly seats: number;
	/** The ids of the games bots don't play: there they watch. */
	readonly humansOnly: readonly string[];
}

/**
 * The night so far, since the room opened or since the last awards: what it played, its points, who
 * leads them and how far its final is, which everyone sees between games, and for the host to start
 * the awards (`openAwards`) once enough was played. A room from before the night had points leaves
 * the points, the leaders and the final out: a screen then shows none of them.
 */
export interface RoomSession {
	/** The games, and the Zapping's rounds, played tonight. The awards themselves don't count. */
	readonly played: number;
	/** When the night began, on the server's clock in ms, or null. */
	readonly since: number | null;
	/** The awards may start once `played` reaches it, and the game started then is the final. */
	readonly awardsFrom: number;
	/**
	 * The night's points by id, as they stand after the last game or Zapping round that ended: each
	 * one's places, the final's counting double. Everyone who played tonight, with 0 too, those who
	 * left included, and the audience's seat where it played; never a bot. Empty before the first.
	 */
	readonly points?: Readonly<Record<string, number>>;
	/** The ids with the most points, ties sharing, in `points`' order; none while nobody scored. */
	readonly leaders?: readonly string[];
	/** The games, and Zapping rounds, still to play before the final: 0 once it's next or on. */
	readonly finalIn?: number;
	/** In the lobby, the next game started is the night's final; while a game runs, it's this one. */
	readonly final?: boolean;
	/**
	 * The names of those in `points` who are no longer in the room, by id, as the stream's filter
	 * shows them. Never the audience's seat, which the screen names itself.
	 */
	readonly names?: Readonly<Record<string, string>>;
}

/** A public room's move to a fuller one, while its notice runs. */
export interface RoomMove {
	/** How many people are connected in the room they'd go to, as it answered. */
	readonly people: number;
	/** When the move goes, on the server's clock in ms. */
	readonly until: number;
	/** The members who chose to stay (`stayInRoom`), who see no notice. */
	readonly stay: readonly string[];
}

/**
 * The community's monthly game night in its Discord server, which players join through the
 * community's public invite.
 */
export interface CommunityNight {
	/** When it starts, on the server's clock in ms. */
	readonly at: number;
	/** When it ends, on the server's clock in ms. */
	readonly ends: number;
}

/** What everyone in the room may see. Parts no screen reads yet are left out. */
export interface RoomView {
	/** The room's id. */
	readonly id: string;
	/** The invite code. Null only on the API's OBS stream screen, which this app never opens. */
	readonly code: string | null;
	/** Grows by one with every change the room keeps. */
	readonly seq: number;
	/**
	 * Grows whenever the game's phase or its deadline changes, and when a game starts or ends. An
	 * action on a phase carries it, so it's refused rather than land in the next one.
	 */
	readonly step: number;
	/** Null in an empty room, and always in a public room (`public`), which has no host. */
	readonly hostId: string | null;
	/**
	 * The language of the games' words, questions and categories. A change applies from the next
	 * game on.
	 */
	readonly contentLocale: ContentLocale;
	/**
	 * A public room, where strangers meet, which a screen shows. It has no host: any member seated in
	 * it, but a bot, picks the game and starts it (`selectGame`, `startGame`), opens the awards, and
	 * moves a game on past what's already over, and nobody does the rest of what a host does
	 * (`public_room`). Its bots are its own: it seats them by itself while it has few people, and
	 * takes them out as more come, in its lobby alone, so nobody adds or removes them (`public_room`).
	 * It never changes while the room lives. Every other room leaves it out: a view without it is a
	 * private room's.
	 */
	readonly public?: true;
	/**
	 * Only in a public room's lobby, for a few seconds: the room is about to move its people to a
	 * fuller public room. Every member it would move sees the notice until `until`; the server
	 * decides who goes and where, and the view never says where.
	 */
	readonly move?: RoomMove;
	/**
	 * Only in a public room's lobby, while it counts down to start the game picked by itself: when
	 * it starts it, on the server's clock in ms. Anyone seated may start it sooner (`startGame`).
	 * It counts while someone is at its table (`RoomPlayer.atTable`): from the first one who sits,
	 * until the last one there stands up, goes away or leaves. Nobody's arrival moves it, but a move
	 * to the room counts afresh: read it from every view, never from the first alone.
	 * Never during a move (`move`), nor in a private room, nor while a game runs.
	 */
	readonly startAt?: number;
	/**
	 * Its members in the order they arrived, players and spectators, connected or not, but in a
	 * public room, whose bots always come last. Of two sitting in the same seat, the earlier one
	 * keeps it.
	 */
	readonly players: readonly RoomPlayer[];
	readonly selectedGame: SelectedGame | null;
	/** Null in the lobby. */
	readonly game: GameState | null;
	readonly lastResult: LastResult | null;
	readonly session: RoomSession;
	readonly audience: RoomAudience;
	/** Only in the lobby. */
	readonly bots?: RoomBots;
	/**
	 * The community's next game night, from a week before it starts until it ends, the same in every
	 * room, during a game and to its audience too, and left out otherwise. A view carries it as it's
	 * sent, so a screen that says it's on stops by itself once the server's clock passes `ends`.
	 */
	readonly communityNight?: CommunityNight;
}

const roomPlayer: Reader<RoomPlayer> = object((player) => ({
	id: player.required('id', string),
	name: player.required('name', string),
	role: player.required('role', oneOf(PLAYER_ROLES)),
	platform: player.required('platform', string),
	avatar: player.required('avatar', nullable(string)),
	character: player.required('character', nullable(string)),
	level: player.required('level', nullable(number)),
	...player.optional('live', oneOf([true])),
	...player.optional('team', oneOf([true])),
	...player.optional('atTable', oneOf([true])),
}));

const selectedGame: Reader<SelectedGame> = object((game) => ({
	id: game.required('id', string),
	options: game.required('options', present),
}));

const gameState: Reader<GameState> = object((game) => ({
	id: game.required('id', string),
	phase: game.required('phase', string),
	deadline: game.required('deadline', nullable(number)),
	view: game.required('view', present),
}));

const roomBots: Reader<RoomBots> = object((bots) => ({
	max: bots.required('max', number),
	seats: bots.required('seats', number),
	humansOnly: bots.required('humansOnly', arrayOf(string)),
}));

const lastResult: Reader<LastResult> = object((result) => ({
	gameId: result.required('gameId', string),
	scores: result.required('scores', recordOf(number)),
	...result.optional('winners', arrayOf(string)),
	at: result.required('at', number),
	...result.optional('names', recordOf(string)),
}));

const roomSession: Reader<RoomSession> = object((session) => ({
	played: session.required('played', number),
	since: session.required('since', nullable(number)),
	awardsFrom: session.required('awardsFrom', number),
	...session.optional('points', recordOf(number)),
	...session.optional('leaders', arrayOf(string)),
	...session.optional('finalIn', number),
	...session.optional('final', oneOf([true, false])),
	...session.optional('names', recordOf(string)),
}));

const roomMove: Reader<RoomMove> = object((move) => ({
	people: move.required('people', number),
	until: move.required('until', number),
	stay: move.required('stay', arrayOf(string)),
}));

const communityNight: Reader<CommunityNight> = object((night) => ({
	at: night.required('at', number),
	ends: night.required('ends', number),
}));

export const roomView: Reader<RoomView> = object((view) => ({
	id: view.required('id', string),
	code: view.required('code', nullable(string)),
	seq: view.required('seq', number),
	step: view.required('step', number),
	hostId: view.required('hostId', nullable(string)),
	contentLocale: view.required('contentLocale', oneOf(CONTENT_LOCALES)),
	...view.optional('public', oneOf([true])),
	...view.optional('move', roomMove),
	...view.optional('startAt', number),
	players: view.required('players', arrayOf(roomPlayer)),
	selectedGame: view.required('selectedGame', nullable(selectedGame)),
	game: view.required('game', nullable(gameState)),
	lastResult: view.required('lastResult', nullable(lastResult)),
	session: view.required('session', roomSession),
	audience: view.required('audience', roomAudience),
	...view.optional('bots', roomBots),
	...view.optional('communityNight', communityNight),
}));
