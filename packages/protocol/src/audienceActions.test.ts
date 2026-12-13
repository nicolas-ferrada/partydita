import { describe, expect, it } from 'vitest';
import {
	ACCEPT_INVITE_ERROR_CODES,
	acceptInvite,
	AUDIENCE_FIRST_ERROR_CODES,
	declineInvite,
	INVITE_ERROR_CODES,
	inviteToPlay,
	moveToAudience,
	raiseHand,
	setAudienceFirst,
	TAKE_SEAT_ERROR_CODES,
	takeSeat,
	type AcceptInviteErrorCode,
	type InviteErrorCode,
	type TakeSeatErrorCode,
} from './audienceActions';
import { blockPlayer, removePlayer } from './roomActions';

const ana = 'a1b2c3d4-0000-4000-8000-000000000001';

describe('the audience’s actions', () => {
	it('each name their type and carry their payload', () => {
		expect(moveToAudience()).toEqual({ type: 'room.to_audience', errors: [] });
		expect(setAudienceFirst(true)).toMatchObject({
			type: 'room.audience_first',
			payload: { on: true },
		});
		expect(setAudienceFirst(false).payload).toEqual({ on: false });
		expect(inviteToPlay(ana)).toMatchObject({ type: 'room.invite', payload: { player: ana } });
		expect(raiseHand(true)).toEqual({ type: 'room.hand', payload: { up: true }, errors: [] });
		expect(raiseHand(false).payload).toEqual({ up: false });
		expect(acceptInvite()).toMatchObject({ type: 'room.accept' });
		expect(takeSeat()).toMatchObject({ type: 'room.take_seat' });
		expect(declineInvite()).toEqual({ type: 'room.decline', errors: [] });
	});

	it('send no payload where the action takes none', () => {
		for (const action of [moveToAudience(), acceptInvite(), takeSeat(), declineInvite()]) {
			expect('payload' in action, action.type).toBe(false);
		}
	});

	it('take only the payload the contract documents', () => {
		// @ts-expect-error: the door option is a switch.
		setAudienceFirst('on');
		// @ts-expect-error: a hand is up or down.
		raiseHand(1);
		// @ts-expect-error: someone in the audience, by id.
		inviteToPlay({ id: ana });
		// @ts-expect-error: the seat taken is the room's to pick.
		takeSeat(3);
		expect(true).toBe(true);
	});

	it('list the codes each may be refused with, apart from any action’s', () => {
		expect(setAudienceFirst(true).errors).toEqual(AUDIENCE_FIRST_ERROR_CODES);
		expect(AUDIENCE_FIRST_ERROR_CODES).toEqual(['public_room', 'not_host', 'bad_option']);
		expect(inviteToPlay(ana).errors).toEqual(INVITE_ERROR_CODES);
		expect(INVITE_ERROR_CODES).toEqual([
			'public_room',
			'not_host',
			'bad_target',
			'game_running',
			'no_seat',
		]);
		expect(acceptInvite().errors).toEqual(ACCEPT_INVITE_ERROR_CODES);
		expect(ACCEPT_INVITE_ERROR_CODES).toEqual(['no_invite', 'game_running', 'no_seat', 'kicked']);
		expect(takeSeat().errors).toEqual(TAKE_SEAT_ERROR_CODES);
		expect(TAKE_SEAT_ERROR_CODES).toEqual(['host_picks', 'game_running', 'no_seat', 'kicked']);
		const invite: InviteErrorCode = 'no_seat';
		// @ts-expect-error: an invitation is never refused as the host picking.
		const picks: InviteErrorCode = 'host_picks';
		expect(INVITE_ERROR_CODES).toContain(invite);
		expect(INVITE_ERROR_CODES).not.toContain(picks);
		const accept: AcceptInviteErrorCode = 'no_invite';
		// @ts-expect-error: accepting is never refused as the host picking.
		const notAccept: AcceptInviteErrorCode = 'host_picks';
		expect(ACCEPT_INVITE_ERROR_CODES).toContain(accept);
		expect(ACCEPT_INVITE_ERROR_CODES).not.toContain(notAccept);
		const seat: TakeSeatErrorCode = 'host_picks';
		// @ts-expect-error: taking a seat needs no invitation.
		const notSeat: TakeSeatErrorCode = 'no_invite';
		expect(TAKE_SEAT_ERROR_CODES).toContain(seat);
		expect(TAKE_SEAT_ERROR_CODES).not.toContain(notSeat);
	});

	it('remove and block someone in the audience by id, as any member', () => {
		expect(removePlayer(ana)).toMatchObject({ type: 'room.remove', payload: { player: ana } });
		expect(blockPlayer(ana)).toMatchObject({ type: 'room.block', payload: { player: ana } });
	});
});
