import { translator, type ActionOutcome } from '@partydita/core';
import {
	ACCEPT_INVITE_ERROR_CODES,
	TAKE_SEAT_ERROR_CODES,
	type AckMessage,
	type Action,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	audienceRefusalOf,
	createAudienceAsks,
	createMoveToAudience,
	type AskState,
} from './audienceAsks';

const ACK: AckMessage = { t: 'ack', cid: 'cid-1' };
const DONE: ActionOutcome = { ok: true, answer: ACK };
const refused = (code: string): ActionOutcome => ({ ok: false, why: 'refused', code });

/**
 * A room that takes each action and answers it once the test says how it went: an action with no
 * answer is sent again with the same id by its `retry`, which the test sees as `again`.
 */
function fakeRoom() {
	const sent: { readonly type: string; readonly payload?: unknown; readonly again?: true }[] = [];
	const waiting: ((outcome: ActionOutcome) => void)[] = [];
	const wait = (): Promise<ActionOutcome> => new Promise((resolve) => waiting.push(resolve));
	const act = (action: Action<string>): Promise<ActionOutcome> => {
		sent.push(
			action.payload === undefined
				? { type: action.type }
				: { type: action.type, payload: action.payload },
		);
		return wait();
	};
	/** No answer: trying again sends the same action again. */
	const unanswered = (type: string, payload?: unknown): ActionOutcome => ({
		ok: false,
		why: 'timed_out',
		retry: () => {
			sent.push({ type, ...(payload === undefined ? {} : { payload }), again: true });
			return wait();
		},
	});
	return {
		act,
		sent,
		unanswered,
		waiting: () => waiting.length,
		/** Answers the oldest action still waiting, and lets the asks take it in. */
		async answer(outcome: ActionOutcome) {
			const settle = waiting.shift();
			if (!settle) throw new Error('No action waits for an answer');
			settle(outcome);
			await new Promise((resolve) => setTimeout(resolve, 0));
		},
	};
}

function audienceAsks() {
	const room = fakeRoom();
	const asks = createAudienceAsks(room.act);
	const states: AskState<unknown>[] = [];
	asks.subscribe((state) => states.push(state));
	return { room, asks, states, last: () => states.at(-1) };
}

describe('what the audience’s card asks the room', () => {
	it('takes a free seat where the audience takes them', async () => {
		const { room, asks, last } = audienceAsks();
		asks.play('take');
		expect(room.sent).toEqual([{ type: 'room.take_seat' }]);
		expect(last()).toEqual({ sending: true, note: undefined });
		await room.answer(DONE);
		expect(last()).toEqual({ sending: false, note: undefined });
	});

	it('raises the hand where the host picks', () => {
		const { room, asks } = audienceAsks();
		asks.play('raise');
		expect(room.sent).toEqual([{ type: 'room.hand', payload: { up: true } }]);
	});

	it('raises the hand instead where the room answers that the host picks, from a view a moment late', async () => {
		const { room, asks, last } = audienceAsks();
		asks.play('take');
		await room.answer(refused('host_picks'));
		expect(room.sent).toEqual([
			{ type: 'room.take_seat' },
			{ type: 'room.hand', payload: { up: true } },
		]);
		expect(last()).toEqual({ sending: true, note: undefined });
		await room.answer(DONE);
		expect(last()).toEqual({ sending: false, note: undefined });
	});

	it('lowers the hand with "Cancel"', () => {
		const { room, asks } = audienceAsks();
		asks.lower();
		expect(room.sent).toEqual([{ type: 'room.hand', payload: { up: false } }]);
	});

	it('takes the host’s invitation with "Play", and turns it down with "No, thanks"', async () => {
		const { room, asks } = audienceAsks();
		asks.accept();
		await room.answer(DONE);
		asks.decline();
		await room.answer(DONE);
		expect(room.sent).toEqual([{ type: 'room.accept' }, { type: 'room.decline' }]);
	});

	it('sends one ask at a time: a press while one is on its way does nothing', async () => {
		const { room, asks } = audienceAsks();
		asks.play('take');
		asks.play('take');
		asks.decline();
		expect(room.sent).toEqual([{ type: 'room.take_seat' }]);
		await room.answer(DONE);
		asks.lower();
		expect(room.sent).toHaveLength(2);
	});

	it.each([
		['no_invite', 'inAudience.noInvite'],
		['game_running', 'inAudience.gameRunning'],
		['no_seat', 'inAudience.noSeat'],
		['kicked', 'inAudience.blocked'],
	] as const)('says why the room refused with %s', async (code, text) => {
		const { room, asks, last } = audienceAsks();
		asks.accept();
		await room.answer(refused(code));
		expect(last()).toEqual({ sending: false, note: { kind: 'refused', text } });
	});

	it('has a text of its own for every refusal of taking the invitation or a seat, but the host’s picking', () => {
		const t = translator('en');
		const codes = new Set<string>([...ACCEPT_INVITE_ERROR_CODES, ...TAKE_SEAT_ERROR_CODES]);
		codes.delete('host_picks');
		for (const code of codes) {
			expect(audienceRefusalOf(code), code).not.toBe('failure.unexpected');
			expect(t(audienceRefusalOf(code)), code).not.toBe(t('failure.unexpected'));
		}
	});

	it('asks to wait after too many asks, and says anything else went wrong', () => {
		expect(audienceRefusalOf('rate_limited')).toBe('failure.wait');
		expect(audienceRefusalOf('not_member')).toBe('failure.unexpected');
		expect(audienceRefusalOf('constructor')).toBe('failure.unexpected');
	});

	it('offers to try again with no answer, which sends the same ask again', async () => {
		const { room, asks, last } = audienceAsks();
		asks.accept();
		await room.answer(room.unanswered('room.accept'));
		expect(last()).toEqual({ sending: false, note: { kind: 'unanswered' } });
		asks.retry();
		expect(room.sent).toEqual([{ type: 'room.accept' }, { type: 'room.accept', again: true }]);
		expect(last()).toEqual({ sending: true, note: undefined });
		await room.answer(DONE);
		expect(last()).toEqual({ sending: false, note: undefined });
	});

	it('raises the hand where a seat sent again finds that the host picks', async () => {
		const { room, asks } = audienceAsks();
		asks.play('take');
		await room.answer(room.unanswered('room.take_seat'));
		asks.retry();
		await room.answer(refused('host_picks'));
		expect(room.sent).toEqual([
			{ type: 'room.take_seat' },
			{ type: 'room.take_seat', again: true },
			{ type: 'room.hand', payload: { up: true } },
		]);
	});

	it('sends nothing again once another ask went after the one with no answer', async () => {
		const { room, asks } = audienceAsks();
		asks.accept();
		await room.answer(room.unanswered('room.accept'));
		asks.decline();
		await room.answer(DONE);
		asks.retry();
		expect(room.sent).toEqual([{ type: 'room.accept' }, { type: 'room.decline' }]);
	});

	it('forgets what it said as the next ask goes', async () => {
		const { room, asks, last } = audienceAsks();
		asks.accept();
		await room.answer(refused('no_invite'));
		asks.play('raise');
		expect(last()).toEqual({ sending: true, note: undefined });
	});
});

describe('"Watch from the audience"', () => {
	function setUp() {
		const room = fakeRoom();
		let moved = 0;
		const move = createMoveToAudience({ act: room.act, onMoved: () => (moved += 1) });
		const states: AskState<unknown>[] = [];
		move.subscribe((state) => states.push(state));
		return { room, move, moved: () => moved, last: () => states.at(-1) };
	}

	it('asks the room to move the player to its audience, and is done once it answers', async () => {
		const { room, move, moved, last } = setUp();
		move.move();
		expect(room.sent).toEqual([{ type: 'room.to_audience' }]);
		expect(last()).toEqual({ sending: true, note: undefined });
		expect(moved()).toBe(0);
		await room.answer(DONE);
		expect(moved()).toBe(1);
		expect(last()).toEqual({ sending: false, note: undefined });
	});

	it('sends it once while it’s on its way', () => {
		const { room, move } = setUp();
		move.move();
		move.move();
		expect(room.sent).toHaveLength(1);
	});

	it('says why the room refused, and stays', async () => {
		const { room, move, moved, last } = setUp();
		move.move();
		await room.answer(refused('rate_limited'));
		expect(last()).toEqual({ sending: false, note: { kind: 'refused', text: 'failure.wait' } });
		move.move();
		await room.answer(refused('not_member'));
		expect(last()).toEqual({
			sending: false,
			note: { kind: 'refused', text: 'failure.unexpected' },
		});
		expect(moved()).toBe(0);
	});

	it('offers to try again with no answer, and is done once the room answers that', async () => {
		const { room, move, moved, last } = setUp();
		move.move();
		await room.answer(room.unanswered('room.to_audience'));
		expect(last()).toEqual({ sending: false, note: { kind: 'unanswered' } });
		move.retry();
		expect(room.sent).toEqual([
			{ type: 'room.to_audience' },
			{ type: 'room.to_audience', again: true },
		]);
		await room.answer(DONE);
		expect(moved()).toBe(1);
	});
});
