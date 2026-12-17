import { describe, expect, it } from 'vitest';
import {
	ACTION_ERROR_CODES,
	addBot,
	advanceRoom,
	blockPlayer,
	endGame,
	leaveRoom,
	openAwards,
	playAgain,
	readBlob,
	removeBot,
	removePlayer,
	renameInRoom,
	REPORT_REASONS,
	reportPlayer,
	selectGame,
	setLive,
	setRoomAvatar,
	setRoomCharacter,
	setRoomLocale,
	sitAtTable,
	startGame,
	stayInRoom,
	transferHost,
	type AgainErrorCode,
	type OpenAwardsErrorCode,
	type ReadBlobErrorCode,
	type RemovePlayerErrorCode,
	type ReportReason,
	type StartGameErrorCode,
} from './roomActions';

const luna = '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11';

describe('the room’s actions', () => {
	it('each name their type and carry their payload', () => {
		expect(leaveRoom()).toEqual({ type: 'room.leave', errors: [] });
		expect(transferHost(luna)).toMatchObject({ type: 'room.transfer_host', payload: { to: luna } });
		expect(removePlayer(luna)).toMatchObject({ type: 'room.remove', payload: { player: luna } });
		expect(blockPlayer(luna)).toMatchObject({ type: 'room.block', payload: { player: luna } });
		expect(reportPlayer(luna, 'name')).toMatchObject({
			type: 'room.report',
			payload: { player: luna, reason: 'name' },
		});
		expect(renameInRoom('Lu')).toMatchObject({ type: 'room.rename', payload: { name: 'Lu' } });
		expect(setRoomAvatar('p:bee')).toMatchObject({
			type: 'room.set_avatar',
			payload: { avatar: 'p:bee' },
		});
		expect(setRoomAvatar(null).payload).toEqual({ avatar: null });
		expect(setRoomCharacter('pink.bow.white')).toMatchObject({
			type: 'room.set_character',
			payload: { character: 'pink.bow.white' },
		});
		expect(setRoomCharacter(null).payload).toEqual({ character: null });
		expect(setLive(true)).toMatchObject({ type: 'room.live', payload: { on: true } });
		expect(setLive(false).payload).toEqual({ on: false });
		expect(sitAtTable(true)).toEqual({
			type: 'room.sit',
			payload: { on: true },
			errors: ['bad_option'],
		});
		expect(sitAtTable(false).payload).toEqual({ on: false });
		expect(advanceRoom()).toEqual({ type: 'room.advance', errors: ['not_due'] });
		expect(stayInRoom()).toEqual({ type: 'room.stay', errors: ['not_member', 'no_move'] });
	});

	it('send no payload where the action takes none', () => {
		expect('payload' in leaveRoom()).toBe(false);
		expect('payload' in advanceRoom()).toBe(false);
		expect('payload' in stayInRoom()).toBe(false);
	});

	it('list the codes each may be refused with, apart from any action’s', () => {
		expect(transferHost(luna).errors).toEqual([
			'public_room',
			'not_host',
			'bad_target',
			'player_offline',
		]);
		expect(removePlayer(luna).errors).toEqual([
			'public_room',
			'not_host',
			'bad_target',
			'too_few_players',
		]);
		expect(blockPlayer(luna).errors).toEqual(removePlayer(luna).errors);
		expect(reportPlayer(luna, 'other').errors).toEqual(['bad_target', 'bad_reason']);
		expect(renameInRoom('Lu').errors).toContain('blocked_word');
		expect(setRoomAvatar(null).errors).toEqual(['bad_avatar', 'rate_limited']);
		expect(setRoomCharacter(null).errors).toEqual(['bad_character', 'rate_limited']);
		expect(setLive(true).errors).toEqual(['bad_live', 'rate_limited']);
		expect(ACTION_ERROR_CODES).toContain('stale_action');
		const code: RemovePlayerErrorCode = 'too_few_players';
		// @ts-expect-error: removing a player never answers it.
		const other: RemovePlayerErrorCode = 'player_offline';
		expect(removePlayer(luna).errors).toContain(code);
		expect(removePlayer(luna).errors).not.toContain(other);
	});

	it('report only for one of the reasons', () => {
		const reason: ReportReason = 'behavior';
		// @ts-expect-error: not one of the reasons.
		const spam: ReportReason = 'spam';
		expect(REPORT_REASONS).toContain(reason);
		expect(REPORT_REASONS).not.toContain(spam);
	});
});

describe('the room’s actions for games', () => {
	it('each name their type and carry their payload', () => {
		expect(selectGame('quiz')).toMatchObject({
			type: 'room.select_game',
			payload: { gameId: 'quiz' },
		});
		expect(setRoomLocale('en')).toMatchObject({
			type: 'room.set_locale',
			payload: { locale: 'en' },
		});
		expect(startGame()).toMatchObject({ type: 'room.start' });
		expect(endGame()).toMatchObject({ type: 'room.end_game' });
		expect(openAwards()).toMatchObject({ type: 'room.awards' });
		expect(playAgain()).toMatchObject({ type: 'room.again' });
		expect(addBot()).toMatchObject({ type: 'room.add_bot' });
		expect(removeBot('@bot:2')).toMatchObject({
			type: 'room.remove_bot',
			payload: { player: '@bot:2' },
		});
	});

	it('pick a game at its defaults, sending no options', () => {
		expect(selectGame('impostor').payload).toEqual({ gameId: 'impostor' });
		// @ts-expect-error: the awards are started, never picked.
		selectGame('awards');
	});

	it('send no payload where the action takes none', () => {
		for (const action of [startGame(), endGame(), addBot(), openAwards(), playAgain()])
			expect('payload' in action).toBe(false);
	});

	it('list the codes each may be refused with', () => {
		expect(selectGame('quiz').errors).toEqual([
			'public_room',
			'not_host',
			'in_game',
			'unknown_game',
			'bad_options',
		]);
		expect(setRoomLocale('es').errors).toEqual([
			'public_room',
			'not_host',
			'in_game',
			'bad_locale',
		]);
		expect(endGame().errors).toEqual(['public_room', 'not_host', 'no_game']);
		expect(addBot().errors).toEqual([
			'public_room',
			'not_host',
			'in_game',
			'room_full',
			'too_many_bots',
		]);
		expect(removeBot('@bot:1').errors).toEqual([
			'public_room',
			'not_host',
			'in_game',
			'bad_target',
		]);
		const code: StartGameErrorCode = 'too_many_players';
		// @ts-expect-error: starting never answers it.
		const other: StartGameErrorCode = 'bad_options';
		expect(startGame().errors).toContain(code);
		expect(startGame().errors).toContain('no_game_selected');
		expect(startGame().errors).not.toContain(other);
		expect(openAwards().errors).toEqual([
			'not_host',
			'in_game',
			'unknown_game',
			'no_awards_yet',
			'moving',
		]);
		expect(startGame().errors).toContain('moving');
		const early: OpenAwardsErrorCode = 'no_awards_yet';
		// @ts-expect-error: opening the awards never answers it, as it starts nothing picked.
		const unpicked: OpenAwardsErrorCode = 'no_game_selected';
		expect(openAwards().errors).toContain(early);
		expect(openAwards().errors).not.toContain(unpicked);
		expect(playAgain().errors).toEqual([
			'no_game',
			'not_host',
			'spectator',
			'wrong_phase',
			'no_game_selected',
			'unknown_game',
			'not_enough_players',
			'too_many_players',
			'servers_full',
		]);
		const full: AgainErrorCode = 'servers_full';
		// @ts-expect-error: playing again starts from the podium, never from the lobby.
		const lobby: AgainErrorCode = 'in_game';
		expect(playAgain().errors).toContain(full);
		expect(playAgain().errors).not.toContain(lobby);
	});
});

describe('reading a game’s blob', () => {
	it('names it by its id, and lists what the room may answer besides any action’s', () => {
		expect(readBlob('0:1')).toEqual({
			type: 'room.blob',
			payload: { id: '0:1' },
			errors: ['not_allowed', 'unknown_blob'],
		});
		const code: ReadBlobErrorCode = 'unknown_blob';
		expect(readBlob('2:3').errors).toContain(code);
	});
});
