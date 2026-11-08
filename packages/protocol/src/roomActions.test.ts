import { describe, expect, it } from 'vitest';
import {
	ACTION_ERROR_CODES,
	advanceRoom,
	blockPlayer,
	leaveRoom,
	removePlayer,
	renameInRoom,
	REPORT_REASONS,
	reportPlayer,
	setRoomAvatar,
	transferHost,
	type RemovePlayerErrorCode,
	type ReportReason,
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
		expect(advanceRoom()).toEqual({ type: 'room.advance', errors: ['not_due'] });
	});

	it('send no payload where the action takes none', () => {
		expect('payload' in leaveRoom()).toBe(false);
		expect('payload' in advanceRoom()).toBe(false);
	});

	it('list the codes each may be refused with, apart from any action’s', () => {
		expect(transferHost(luna).errors).toEqual(['not_host', 'bad_target', 'player_offline']);
		expect(blockPlayer(luna).errors).toEqual(removePlayer(luna).errors);
		expect(reportPlayer(luna, 'other').errors).toEqual(['bad_target', 'bad_reason']);
		expect(renameInRoom('Lu').errors).toContain('blocked_word');
		expect(setRoomAvatar(null).errors).toEqual(['bad_avatar', 'rate_limited']);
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
