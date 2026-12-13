// Why the room socket refused something or closed, and whether the client reconnects by itself.

/** What a code means for the connection. */
export interface CodeOutcome {
	/**
	 * Whether the client reconnects by itself after the socket closes. When it doesn't, the stay is
	 * over: show why, with "Try again" where that can work.
	 */
	readonly reconnect: boolean;
}

/**
 * The room's codes in an `err`, each with whether the client reconnects by itself once the socket
 * closes after it. With a `cid`, an `err` answers that action, and the socket stays open. Without
 * one, it comes just before the server closes the socket, and says why: the codes that end the stay
 * say no. A game's own codes come in `err` too, and are the game's.
 */
export const SOCKET_ERROR_CODES = {
	/** An audience member's sheet of texts doesn't fit. */
	answer_too_long: { reconnect: true },
	/** The audience has no room for one more. Closes with 4003. */
	audience_full: { reconnect: false },
	bad_avatar: { reconnect: true },
	bad_character: { reconnect: true },
	bad_live: { reconnect: true },
	bad_locale: { reconnect: true },
	/** A plaza moment the room doesn't take. */
	bad_moment: { reconnect: true },
	bad_nickname: { reconnect: true },
	blocked_word: { reconnect: true },
	bad_option: { reconnect: true },
	bad_options: { reconnect: true },
	bad_reason: { reconnect: true },
	/** The target isn't valid for that action. */
	bad_target: { reconnect: true },
	/** Seats change hands only in the lobby. */
	game_running: { reconnect: true },
	/** Taking a seat where the host picks who plays. */
	host_picks: { reconnect: true },
	/** A lobby action while a game runs. */
	in_game: { reconnect: true },
	/** Blocked by the host. Closes with 4010, or 4003 when trying to come in. */
	kicked: { reconnect: false },
	/** A plaza gesture the shop sells that the player doesn't own. */
	locked_gesture: { reconnect: true },
	/** The server is in maintenance. Closes with 4013. */
	maintenance: { reconnect: false },
	/** A game can't start while a public room's move is going: try again once it's gone. */
	moving: { reconnect: true },
	no_awards_yet: { reconnect: true },
	no_game: { reconnect: true },
	no_game_selected: { reconnect: true },
	no_invite: { reconnect: true },
	/** "Stay" with no public room's move on its way, or after its time. */
	no_move: { reconnect: true },
	/** A hit on the plaza's piñata while none hangs. */
	no_pinata: { reconnect: true },
	/** No place to give or take. */
	no_seat: { reconnect: true },
	not_due: { reconnect: true },
	not_enough_players: { reconnect: true },
	not_host: { reconnect: true },
	/** A stream screen's owner isn't streaming here. Closes with 4012. */
	not_live: { reconnect: false },
	/** Not a member of this room. On a stream screen, closes with 4003. */
	not_member: { reconnect: false },
	player_offline: { reconnect: true },
	/**
	 * A public room has no host: nobody changes its language, which never does, ends its game, hands
	 * over a role, removes or blocks anyone, sets its door, invites, or cuts someone short in a game.
	 */
	public_room: { reconnect: true },
	rate_limited: { reconnect: true },
	/** Removed by the host: they may come back with the code. Closes with 4010. */
	removed: { reconnect: false },
	/** No place in the room. On coming in, closes with 4003. */
	room_full: { reconnect: false },
	/**
	 * The first one into a room nobody had entered, while the rooms in use fill the server's cap.
	 * Closes with 4003: try again later.
	 */
	servers_full: { reconnect: false },
	spectator: { reconnect: true },
	stale_action: { reconnect: true },
	/** The socket's ticket had already opened one: a ticket opens one socket. Closes with 4003. */
	ticket_used: { reconnect: false },
	too_few_players: { reconnect: true },
	/** The audience has nothing to vote on now. */
	too_late: { reconnect: true },
	too_many_bots: { reconnect: true },
	/** The room has too many sockets. Closes with 4003. */
	too_many_connections: { reconnect: false },
	too_many_players: { reconnect: true },
	unknown_action: { reconnect: true },
	unknown_game: { reconnect: true },
} as const satisfies Readonly<Record<string, CodeOutcome>>;

export type SocketErrorCode = keyof typeof SOCKET_ERROR_CODES;

/** A normal close: an audience member's `room.leave`, or the client's own. */
export const NORMAL_CLOSE = 1000;

/** The codes the server closes the room socket with, each with the reasons it gives. */
export const CLOSE_CODES = {
	[NORMAL_CLOSE]: { reasons: ['left'], reconnect: false },
	/** The connection dropped. */
	1006: { reasons: [], reconnect: true },
	/**
	 * `silent`: nothing came for too long, so the server took the socket for dead. `away`: the member
	 * was away too long and a newcomer took their place: they come in again if there's room.
	 * `session`: the session that opened the socket ended: it comes in again with a ticket from the
	 * renewed session.
	 */
	4000: { reasons: ['silent', 'away', 'session'], reconnect: true },
	/** Refused on coming in, with the `err` code as the reason. */
	4003: {
		reasons: [
			'room_full',
			'kicked',
			'audience_full',
			'too_many_connections',
			'servers_full',
			'ticket_used',
			'not_member',
		],
		reconnect: false,
	},
	/** The socket sent too many messages: a bug in the app. It reconnects with the backoff. */
	4008: { reasons: ['flood'], reconnect: true },
	/**
	 * The player opened this room on another tab or device, which took over. Offer "Play here",
	 * which reconnects and takes it back.
	 */
	4009: { reasons: ['replaced'], reconnect: false },
	/** The host took the player out. `removed` may come back with the code; `kicked` can't. */
	4010: { reasons: ['kicked', 'removed'], reconnect: false },
	/** The player didn't confirm coming into a room where someone streams. Offer to try again. */
	4011: { reasons: ['live_timeout'], reconnect: false },
	/**
	 * `expired`: the room is gone, so go home. `not_live`: a stream screen's owner stopped streaming
	 * here, so it asks where to go again.
	 */
	4012: { reasons: ['not_live', 'expired'], reconnect: false },
	/** The server is in maintenance: the maintenance screen. */
	4013: { reasons: ['maintenance'], reconnect: false },
	/**
	 * A public room moved the player to a fuller one, which the `moved` message before it names: go
	 * there, where they're a member already, rather than back.
	 */
	4014: { reasons: ['moved'], reconnect: false },
} as const satisfies Readonly<
	Record<number, CodeOutcome & { readonly reasons: readonly string[] }>
>;

export type CloseCode = keyof typeof CLOSE_CODES;

/** Whether an `err` code lets the client reconnect by itself. A code this app doesn't know does. */
export function reconnectsAfterError(code: string): boolean {
	return outcomeOf(SOCKET_ERROR_CODES, code)?.reconnect ?? true;
}

/**
 * Whether the client reconnects by itself after the socket closed with a code. Any code not on
 * the list does, as a dropped connection.
 */
export function reconnectsAfterClose(code: number): boolean {
	return outcomeOf(CLOSE_CODES, code)?.reconnect ?? true;
}

function outcomeOf(codes: object, code: string | number): CodeOutcome | undefined {
	// Only its own keys: an `err` code such as `constructor` mustn't find Object's.
	return Object.prototype.hasOwnProperty.call(codes, code)
		? (codes as Record<string | number, CodeOutcome>)[code]
		: undefined;
}
