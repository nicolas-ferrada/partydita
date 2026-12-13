import type { ActionOutcome } from '@partydita/core';
import {
	AUDIENCE_INVITE_MS,
	type AckMessage,
	type Action,
	type RoomAudience,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	busyIn,
	createAudienceList,
	freshInvite,
	invitesNow,
	refusalOf,
	rowsOf,
	type ListStep,
} from './audienceList';

const ACK: AckMessage = { t: 'ack', cid: 'cid-1' };
const DONE: ActionOutcome = { ok: true, answer: ACK };
const refused = (code: string): ActionOutcome => ({ ok: false, why: 'refused', code });

function audience(extra: Partial<RoomAudience> = {}): RoomAudience {
	return {
		top: [],
		last: null,
		invite: null,
		first: false,
		count: 0,
		hands: [],
		seats: 0,
		hostPicks: false,
		...extra,
	};
}

describe('the rows of the host’s audience list', () => {
	it('lists the hands first come first, then the top without them, each with their points', () => {
		const rows = rowsOf(
			audience({
				count: 5,
				hands: [
					{ id: 'a-mar', name: 'Mar', avatar: 'p:rabbit' },
					{ id: 'a-teo', name: 'Teo', avatar: null },
				],
				top: [
					{ id: 'a-ana', name: 'Ana', points: 40 },
					{ id: 'a-teo', name: 'Teo', points: 25 },
					{ id: 'a-gus', name: 'Gus', points: 10 },
				],
			}),
		);
		expect(rows.hands).toEqual([
			{ id: 'a-mar', name: 'Mar', avatar: 'p:rabbit', points: 0 },
			{ id: 'a-teo', name: 'Teo', avatar: null, points: 25 },
		]);
		expect(rows.top).toEqual([
			{ id: 'a-ana', name: 'Ana', avatar: null, points: 40 },
			{ id: 'a-gus', name: 'Gus', avatar: null, points: 10 },
		]);
	});

	it('has no rows for an empty audience', () => {
		expect(rowsOf(audience())).toEqual({ hands: [], top: [] });
	});

	it('names each one as the room shows them, as while someone streams', () => {
		const rows = rowsOf(audience({ hands: [{ id: 'a-1', name: 'Audience 1', avatar: null }] }));
		expect(rows.hands[0]?.name).toBe('Audience 1');
	});
});

describe('inviting from the host’s audience list', () => {
	it('invites only while no game runs and the room has a seat to give', () => {
		expect(invitesNow({ game: null, audience: audience({ seats: 1 }) })).toEqual({
			invites: true,
		});
		expect(invitesNow({ game: null, audience: audience({ seats: 0 }) })).toEqual({
			invites: false,
			why: 'roomAudience.noSeat',
		});
		const game = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		expect(invitesNow({ game, audience: audience({ seats: 2 }) })).toEqual({
			invites: false,
			why: 'roomAudience.afterGame',
		});
		expect(invitesNow({ game, audience: audience({ seats: 0 }) })).toEqual({
			invites: false,
			why: 'roomAudience.afterGame',
		});
	});

	it('shows the invitation the view names until its time is over on the server’s clock', () => {
		const invite = { id: 'a-mar', name: 'Mar', at: 1_000_000 };
		const view = audience({ invite });
		expect(freshInvite(view, 1_000_000)).toEqual(invite);
		expect(freshInvite(view, 1_000_000 + AUDIENCE_INVITE_MS - 1)).toEqual(invite);
		expect(freshInvite(view, 1_000_000 + AUDIENCE_INVITE_MS)).toBeUndefined();
		expect(freshInvite(audience(), 1_000_000)).toBeUndefined();
	});

	it('shows the invitation while the clock isn’t known yet', () => {
		const invite = { id: 'a-mar', name: 'Mar', at: 1_000_000 };
		expect(freshInvite(audience({ invite }), null)).toEqual(invite);
	});
});

describe('why the room refused the host’s list', () => {
	it('says each reason the room gives', () => {
		expect(refusalOf('not_host')).toBe('member.notHost');
		expect(refusalOf('bad_target')).toBe('roomAudience.gone');
		expect(refusalOf('game_running')).toBe('roomAudience.afterGame');
		expect(refusalOf('no_seat')).toBe('roomAudience.noSeat');
		expect(refusalOf('too_few_players')).toBe('member.tooFew');
		expect(refusalOf('public_room')).toBe('roomAudience.publicRoom');
		expect(refusalOf('rate_limited')).toBe('failure.wait');
	});

	it('says anything else went wrong, as a code this app doesn’t know', () => {
		expect(refusalOf('bad_option')).toBe('failure.unexpected');
		expect(refusalOf('constructor')).toBe('failure.unexpected');
		expect(refusalOf('brand_new')).toBe('failure.unexpected');
	});
});

/** A room that takes each action and answers it once the test says how it went. */
function setUp() {
	const sent: { readonly type: string; readonly payload: unknown }[] = [];
	const waiting: ((outcome: ActionOutcome) => void)[] = [];
	const list = createAudienceList({
		act: (action: Action<string>) => {
			sent.push({ type: action.type, payload: action.payload });
			return new Promise((resolve) => waiting.push(resolve));
		},
	});
	const steps: ListStep[] = [];
	list.subscribe((step) => steps.push(step));
	return {
		list,
		sent,
		steps,
		/** Answers the oldest action still waiting, and lets the list take it in. */
		async answer(outcome: ActionOutcome) {
			const settle = waiting.shift();
			if (!settle) throw new Error('No action waits for an answer');
			settle(outcome);
			await new Promise((resolve) => setTimeout(resolve, 0));
		},
	};
}

describe('the host’s audience list', () => {
	it('starts on the list, with nothing on its way', () => {
		const { list } = setUp();
		expect(list.step).toEqual({ kind: 'list' });
		expect(list.busy).toBe(false);
	});

	it('invites at once, says it’s on its way, and is done once the room answers', async () => {
		const { list, sent, answer } = setUp();
		void list.invite('a-mar');
		expect(sent).toEqual([{ type: 'room.invite', payload: { player: 'a-mar' } }]);
		expect(list.step).toEqual({ kind: 'list', sending: { kind: 'invite', player: 'a-mar' } });
		expect(list.busy).toBe(true);
		await answer(DONE);
		expect(list.step).toEqual({ kind: 'list' });
	});

	it('turns the door option on or off as asked, and shows nothing of its own', async () => {
		const { list, sent, answer } = setUp();
		void list.setFirst(true);
		expect(sent).toEqual([{ type: 'room.audience_first', payload: { on: true } }]);
		expect(list.step).toEqual({ kind: 'list', sending: { kind: 'first', on: true } });
		await answer(DONE);
		void list.setFirst(false);
		expect(sent[1]).toEqual({ type: 'room.audience_first', payload: { on: false } });
		await answer(DONE);
		expect(list.step).toEqual({ kind: 'list' });
	});

	it('asks before blocking, sends nothing until confirmed, and goes back to the list once done', async () => {
		const { list, sent, answer } = setUp();
		list.block('a-mar', 'Mar');
		expect(list.step).toEqual({ kind: 'confirm', player: 'a-mar', name: 'Mar', sending: false });
		expect(sent).toEqual([]);
		void list.confirm();
		expect(sent).toEqual([{ type: 'room.block', payload: { player: 'a-mar' } }]);
		expect(list.step).toEqual({ kind: 'confirm', player: 'a-mar', name: 'Mar', sending: true });
		expect(list.busy).toBe(true);
		await answer(DONE);
		expect(list.step).toEqual({ kind: 'list' });
	});

	it('goes back to the list from asking, with nothing sent', () => {
		const { list, sent } = setUp();
		list.block('a-mar', 'Mar');
		list.cancel();
		expect(list.step).toEqual({ kind: 'list' });
		expect(sent).toEqual([]);
	});

	it('says why the room refused, until the next action', async () => {
		const { list, answer } = setUp();
		void list.invite('a-mar');
		await answer(refused('no_seat'));
		expect(list.step).toEqual({
			kind: 'list',
			note: { kind: 'refused', text: 'roomAudience.noSeat' },
		});
		void list.invite('a-teo');
		expect(list.step).toEqual({ kind: 'list', sending: { kind: 'invite', player: 'a-teo' } });
		await answer(DONE);
		expect(list.step).toEqual({ kind: 'list' });
	});

	it('says why a block was refused on the list', async () => {
		const { list, answer } = setUp();
		list.block('a-mar', 'Mar');
		void list.confirm();
		await answer(refused('bad_target'));
		expect(list.step).toEqual({
			kind: 'list',
			note: { kind: 'refused', text: 'roomAudience.gone' },
		});
	});

	it('offers to try again with no answer, which sends the same action again', async () => {
		const { list, sent, answer } = setUp();
		const retried: Promise<ActionOutcome>[] = [];
		let resolveRetry: (outcome: ActionOutcome) => void = () => {};
		void list.invite('a-mar');
		await answer({
			ok: false,
			why: 'timed_out',
			retry: () => {
				const again = new Promise<ActionOutcome>((resolve) => (resolveRetry = resolve));
				retried.push(again);
				return again;
			},
		});
		expect(list.step).toEqual({
			kind: 'list',
			note: { kind: 'unanswered', sending: false },
		});
		void list.retry();
		expect(retried).toHaveLength(1);
		expect(sent).toHaveLength(1);
		expect(list.step).toEqual({ kind: 'list', note: { kind: 'unanswered', sending: true } });
		expect(list.busy).toBe(true);
		resolveRetry(DONE);
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(list.step).toEqual({ kind: 'list' });
	});

	it('takes one action at a time', async () => {
		const { list, sent, answer } = setUp();
		void list.invite('a-mar');
		void list.invite('a-teo');
		void list.setFirst(true);
		list.block('a-teo', 'Teo');
		expect(sent).toHaveLength(1);
		expect(list.step).toEqual({ kind: 'list', sending: { kind: 'invite', player: 'a-mar' } });
		await answer(DONE);
		list.block('a-teo', 'Teo');
		void list.confirm();
		list.cancel();
		void list.confirm();
		expect(sent).toHaveLength(2);
		expect(list.step).toEqual({ kind: 'confirm', player: 'a-teo', name: 'Teo', sending: true });
	});

	it('tells whether an action is on its way at each step', () => {
		expect(busyIn({ kind: 'list' })).toBe(false);
		expect(busyIn({ kind: 'list', note: { kind: 'refused', text: 'failure.wait' } })).toBe(false);
		expect(busyIn({ kind: 'list', note: { kind: 'unanswered', sending: false } })).toBe(false);
		expect(busyIn({ kind: 'list', note: { kind: 'unanswered', sending: true } })).toBe(true);
		expect(busyIn({ kind: 'list', sending: { kind: 'first', on: false } })).toBe(true);
		expect(busyIn({ kind: 'confirm', player: 'a', name: 'A', sending: false })).toBe(false);
		expect(busyIn({ kind: 'confirm', player: 'a', name: 'A', sending: true })).toBe(true);
	});
});
