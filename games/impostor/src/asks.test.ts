import type { ActionOutcome, ActOptions } from '@partydita/game-kit';
import { impostorAckRole, impostorCastVote, type Action } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createAsks } from './asks';

/** The room's answers, which the test gives one at a time. */
function fakeRoom() {
	const asked: { action: Action<string>; options: ActOptions | undefined }[] = [];
	const answers: ((outcome: ActionOutcome) => void)[] = [];
	const act = (action: Action<string>, options?: ActOptions): Promise<ActionOutcome> => {
		asked.push({ action, options });
		return new Promise((resolve) => answers.push(resolve));
	};
	const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
	return {
		act,
		asked,
		async answer(outcome: ActionOutcome) {
			answers.shift()?.(outcome);
			await settled();
		},
	};
}

const DONE: ActionOutcome = { ok: true, answer: { t: 'ack', cid: 'c1' } };
const refused = (code: string): ActionOutcome => ({ ok: false, why: 'refused', code });

describe('createAsks', () => {
	it('sends each action with its round and the step the player acted on', () => {
		const room = fakeRoom();
		const asks = createAsks(room.act);
		void asks.send('ack', impostorAckRole(2), 7);
		expect(room.asked).toEqual([
			{ action: expect.objectContaining({ payload: { round: 2 } }), options: { atStep: 7 } },
		]);
		expect(asks.state.waiting).toEqual(['ack']);
	});

	it('says nothing once it’s done', async () => {
		const room = fakeRoom();
		const asks = createAsks(room.act);
		void asks.send('vote', impostorCastVote(2, 'p-dani'), 7);
		await room.answer(DONE);
		expect(asks.state).toEqual({ waiting: [], note: undefined });
	});

	it.each(['stale', 'stale_action'])(
		'ignores one that came too late (%s), saying nothing',
		async (code) => {
			const room = fakeRoom();
			const asks = createAsks(room.act);
			void asks.send('vote', impostorCastVote(2, 'p-dani'), 7);
			await room.answer(refused(code));
			expect(asks.state).toEqual({ waiting: [], note: undefined });
		},
	);

	it('says why the room refused one, on the step it was sent on', async () => {
		const room = fakeRoom();
		const asks = createAsks(room.act);
		void asks.send('vote', impostorCastVote(2, 'p-beto'), 7);
		await room.answer(refused('self_vote'));
		expect(asks.state.note).toEqual({ kind: 'refused', text: 'refused.selfVote', step: 7 });
		void asks.send('vote', impostorCastVote(2, 'p-dani'), 7);
		expect(asks.state.note).toBeUndefined();
	});

	it('says one that got no answer may not have gone through, and sends it again', async () => {
		const room = fakeRoom();
		const asks = createAsks(room.act);
		const again: Promise<ActionOutcome>[] = [];
		void asks.send('ack', impostorAckRole(2), 7);
		await room.answer({
			ok: false,
			why: 'timed_out',
			retry: () => {
				const outcome = Promise.resolve(DONE);
				again.push(outcome);
				return outcome;
			},
		});
		expect(asks.state.note).toEqual({ kind: 'unanswered', step: 7 });
		asks.retry();
		expect(asks.state.waiting).toEqual(['ack']);
		await again[0];
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(asks.state).toEqual({ waiting: [], note: undefined });
		asks.retry();
		expect(again).toHaveLength(1);
	});

	it('tells whoever listens, until they stop', async () => {
		const room = fakeRoom();
		const asks = createAsks(room.act);
		const seen: number[] = [];
		const stop = asks.subscribe((state) => seen.push(state.waiting.length));
		void asks.send('ack', impostorAckRole(2), 7);
		stop();
		await room.answer(DONE);
		expect(seen).toEqual([0, 1]);
	});
});
