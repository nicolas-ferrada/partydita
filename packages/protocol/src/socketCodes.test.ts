import { describe, expect, it } from 'vitest';
import {
	CLOSE_CODES,
	NORMAL_CLOSE,
	reconnectsAfterClose,
	reconnectsAfterError,
	SOCKET_ERROR_CODES,
	type CloseCode,
	type SocketErrorCode,
} from './socketCodes';

const flags = (codes: Readonly<Record<string, { readonly reconnect: boolean }>>) =>
	Object.fromEntries(Object.entries(codes).map(([code, { reconnect }]) => [code, reconnect]));

describe('the socket’s error codes', () => {
	it('list every code, each with whether to reconnect: only those that end the stay say no', () => {
		expect(flags(SOCKET_ERROR_CODES)).toEqual({
			answer_too_long: true,
			audience_full: false,
			bad_avatar: true,
			bad_character: true,
			bad_live: true,
			bad_locale: true,
			bad_moment: true,
			bad_nickname: true,
			blocked_word: true,
			bad_option: true,
			bad_options: true,
			bad_reason: true,
			bad_target: true,
			game_running: true,
			host_picks: true,
			in_game: true,
			kicked: false,
			locked_gesture: true,
			maintenance: false,
			moving: true,
			no_awards_yet: true,
			no_game: true,
			no_game_selected: true,
			no_invite: true,
			no_move: true,
			no_pinata: true,
			no_seat: true,
			not_due: true,
			not_enough_players: true,
			not_host: true,
			not_live: false,
			not_member: false,
			player_offline: true,
			public_room: true,
			rate_limited: true,
			removed: false,
			room_full: false,
			servers_full: false,
			spectator: true,
			stale_action: true,
			ticket_used: false,
			too_few_players: true,
			too_late: true,
			too_many_bots: true,
			too_many_connections: false,
			too_many_players: true,
			unknown_action: true,
			unknown_game: true,
		});
	});

	it('tell whether a code lets the client reconnect, yes for one this app doesn’t know', () => {
		expect(reconnectsAfterError('kicked')).toBe(false);
		expect(reconnectsAfterError('rate_limited')).toBe(true);
		expect(reconnectsAfterError('something_new')).toBe(true);
		expect(reconnectsAfterError('constructor')).toBe(true);
		const code: SocketErrorCode = 'too_many_connections';
		// @ts-expect-error: an HTTP code, never a socket's.
		const http: SocketErrorCode = 'too_many_tickets';
		expect(Object.keys(SOCKET_ERROR_CODES)).toContain(code);
		expect(Object.keys(SOCKET_ERROR_CODES)).not.toContain(http);
	});
});

describe('the socket’s close codes', () => {
	it('list every code, each with whether to reconnect', () => {
		expect(flags(CLOSE_CODES)).toEqual({
			1000: false,
			1006: true,
			4000: true,
			4003: false,
			4008: true,
			4009: false,
			4010: false,
			4011: false,
			4012: false,
			4013: false,
			4014: false,
		});
	});

	it('give each code’s reasons, and refuse on coming in with an error code that ends the stay', () => {
		expect(NORMAL_CLOSE).toBe(1000);
		expect(CLOSE_CODES[NORMAL_CLOSE].reasons).toEqual(['left']);
		expect(CLOSE_CODES[4012].reasons).toEqual(['not_live', 'expired']);
		for (const reason of CLOSE_CODES[4003].reasons) {
			expect(reconnectsAfterError(reason), reason).toBe(false);
		}
		for (const reason of CLOSE_CODES[4010].reasons) {
			expect(reconnectsAfterError(reason), reason).toBe(false);
		}
	});

	it('never come back to a public room that moved the player to a fuller one', () => {
		expect(CLOSE_CODES[4014].reasons).toEqual(['moved']);
		expect(reconnectsAfterClose(4014)).toBe(false);
	});

	it('come back after the session that opened the socket ended, as after one gone silent', () => {
		expect(CLOSE_CODES[4000].reasons).toEqual(['silent', 'away', 'session']);
		expect(reconnectsAfterClose(4000)).toBe(true);
	});

	it('refuse on coming in when the servers are full, or for a ticket that already opened one', () => {
		for (const code of ['servers_full', 'ticket_used'] as const) {
			expect(CLOSE_CODES[4003].reasons, code).toContain(code);
			expect(reconnectsAfterError(code), code).toBe(false);
		}
	});

	it('tell whether a code lets the client reconnect, yes for one not on the list', () => {
		expect(reconnectsAfterClose(4009)).toBe(false);
		expect(reconnectsAfterClose(4000)).toBe(true);
		expect(reconnectsAfterClose(1006)).toBe(true);
		expect(reconnectsAfterClose(1001)).toBe(true);
		expect(reconnectsAfterClose(1012)).toBe(true);
		const code: CloseCode = 4013;
		// @ts-expect-error: not a code the server closes with.
		const other: CloseCode = 4001;
		expect(reconnectsAfterClose(code)).toBe(false);
		expect(Object.keys(CLOSE_CODES)).not.toContain(String(other));
	});
});
