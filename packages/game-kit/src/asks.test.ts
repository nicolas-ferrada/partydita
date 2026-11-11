import type { ActionOutcome, ActOptions } from '@partydita/core';
import { STALE_ERROR_CODES, type Action } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createAsks, isLate, isStale } from './asks';

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** The room's answers, which the test gives to each action asked, in any order. */
function fakeRoom() {
	const asked: { action: Action<string>; options: ActOptions | undefined }[] = [];
	const answers: (((outcome: ActionOutcome) => void) | undefined)[] = [];
	const act = (action: Action<string>, options?: ActOptions): Promise<ActionOutcome> => {
		asked.push({ action, options });
		return new Promise((resolve) => answers.push(resolve));
	};
	return {
		act,
		asked,
		/** Answers the action asked `which`-th, from 0: the first one still waiting by default. */
		async answer(outcome: ActionOutcome, which = answers.findIndex(Boolean)) {
			const resolve = answers[which];
			answers[which] = undefined;
			resolve?.(outcome);
			await settled();
		},
	};
}

/** What a game asks for in these tests. */
type Kind = 'ack' | 'vote' | 'mark';

/** A game's action on `round`, at `target` where it names one. */
const action = (type: string, round: number, target?: string): Action<string> => ({
	type: `game.${type}`,
	payload: target === undefined ? { round } : { round, target },
	errors: [],
});

/** The game's own text for a refusal's code. */
const refusalOf = (code: string): string => `refused: ${code}`;

const newAsks = (room: ReturnType<typeof fakeRoom>) =>
	createAsks<Kind, string>(room.act, refusalOf);

const DONE: ActionOutcome = { ok: true, answer: { t: 'ack', cid: 'c1' } };
const refused = (code: string): ActionOutcome => ({ ok: false, why: 'refused', code });

/** No answer, with a retry that records it was pressed and goes through. */
function unanswered(name: string, retried: string[]): ActionOutcome {
	return {
		ok: false,
		why: 'timed_out',
		retry: () => {
			retried.push(name);
			return Promise.resolve(DONE);
		},
	};
}

describe('createAsks', () => {
	it('sends each action with the step the player acted on', () => {
		const room = fakeRoom();
		const asks = newAsks(room);
		void asks.send('ack', action('ack', 2), 7);
		expect(room.asked).toEqual([
			{ action: expect.objectContaining({ payload: { round: 2 } }), options: { atStep: 7 } },
		]);
		expect(asks.state.waiting).toEqual(['ack']);
	});

	it('sends one without the step where the game says its round guards it', async () => {
		const room = fakeRoom();
		const asks = newAsks(room);
		void asks.send('mark', action('mark', 2), 7, { atStep: false });
		expect(room.asked).toEqual([
			{ action: expect.objectContaining({ payload: { round: 2 } }), options: {} },
		]);
		await room.answer(refused('too_early'));
		expect(asks.state.note).toEqual({
			kind: 'refused',
			ask: 'mark',
			text: 'refused: too_early',
			step: 7,
		});
	});

	it('settles with how it went, for a game that follows it itself', async () => {
		const room = fakeRoom();
		const asks = newAsks(room);
		const done = asks.send('vote', action('vote', 2, 'p-dani'), 7);
		const blocked = asks.send('mark', action('mark', 2), 7);
		await room.answer(DONE, 0);
		await room.answer(refused('blocked_word'), 1);
		expect(await done).toEqual(DONE);
		expect(await blocked).toEqual(refused('blocked_word'));
	});

	it('says nothing once it’s done', async () => {
		const room = fakeRoom();
		const asks = newAsks(room);
		void asks.send('vote', action('vote', 2, 'p-dani'), 7);
		await room.answer(DONE);
		expect(asks.state).toEqual({ waiting: [], note: undefined });
	});

	it.each(['stale', 'stale_action', 'too_late', 'wrong_phase'])(
		'ignores one its moment passed by (%s), saying nothing, in every game',
		async (code) => {
			const room = fakeRoom();
			const asks = newAsks(room);
			void asks.send('vote', action('vote', 2, 'p-dani'), 7);
			await room.answer(refused(code));
			expect(asks.state).toEqual({ waiting: [], note: undefined });
			// What was said before of its kind is over with it.
			void asks.send('vote', action('vote', 2, 'p-beto'), 7);
			await room.answer(refused('self_vote'));
			void asks.send('vote', action('vote', 2, 'p-dani'), 7);
			await room.answer(refused(code));
			expect(asks.state).toEqual({ waiting: [], note: undefined });
		},
	);

	it('still says why for any other code, as one the game doesn’t know', async () => {
		for (const code of ['self_vote', 'not_host', 'spectator', 'a_newer_code']) {
			const room = fakeRoom();
			const asks = newAsks(room);
			void asks.send('vote', action('vote', 2, 'p-dani'), 7);
			await room.answer(refused(code));
			expect(asks.state.note, code).toEqual({
				kind: 'refused',
				ask: 'vote',
				text: `refused: ${code}`,
				step: 7,
			});
		}
	});

	it('says nothing of a refusal the game keeps quiet, as one the screen already shows', async () => {
		const room = fakeRoom();
		const asks = createAsks<Kind, string>(room.act, refusalOf, { quiet: ['not_your_turn'] });
		void asks.send('vote', action('vote', 2, 'p-beto'), 7);
		void asks.send('mark', action('mark', 2, 'p-dani'), 7);
		await room.answer(refused('self_vote'), 0);
		await room.answer(refused('not_your_turn'), 1);
		// What was said of another kind stays, as when it goes through.
		expect(asks.state).toEqual({
			waiting: [],
			note: { kind: 'refused', ask: 'vote', text: 'refused: self_vote', step: 7 },
		});
		void asks.send('vote', action('vote', 2, 'p-dani'), 7);
		await room.answer(refused('not_your_turn'));
		expect(asks.state).toEqual({ waiting: [], note: undefined });
		// Any other code still says why.
		void asks.send('vote', action('vote', 2, 'p-beto'), 7);
		await room.answer(refused('self_vote'));
		expect(asks.state.note).toMatchObject({ kind: 'refused', text: 'refused: self_vote' });
	});

	it('says why the room refused one, in the game’s words, on the step it was sent on', async () => {
		const room = fakeRoom();
		const asks = newAsks(room);
		void asks.send('vote', action('vote', 2, 'p-beto'), 7);
		await room.answer(refused('self_vote'));
		expect(asks.state.note).toEqual({
			kind: 'refused',
			ask: 'vote',
			text: 'refused: self_vote',
			step: 7,
		});
		void asks.send('vote', action('vote', 2, 'p-dani'), 7);
		expect(asks.state.note).toBeUndefined();
	});

	it('says one that got no answer may not have gone through, and sends it again', async () => {
		const room = fakeRoom();
		const asks = newAsks(room);
		const again: Promise<ActionOutcome>[] = [];
		void asks.send('ack', action('ack', 2), 7);
		await room.answer({
			ok: false,
			why: 'timed_out',
			retry: () => {
				const outcome = Promise.resolve(DONE);
				again.push(outcome);
				return outcome;
			},
		});
		expect(asks.state.note).toEqual({ kind: 'unanswered', ask: 'ack', step: 7 });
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
		const asks = newAsks(room);
		const seen: number[] = [];
		const stop = asks.subscribe((state) => seen.push(state.waiting.length));
		void asks.send('ack', action('ack', 2), 7);
		stop();
		await room.answer(DONE);
		expect(seen).toEqual([0, 1]);
	});
});

describe('createAsks: an action a newer one of its kind replaced', () => {
	it('offers no retry for a vote the player changed, which then got no answer', async () => {
		const room = fakeRoom();
		const asks = newAsks(room);
		const retried: string[] = [];
		void asks.send('vote', action('vote', 2, 'p-ana'), 7);
		void asks.send('vote', action('vote', 2, 'p-dani'), 7);
		await room.answer(unanswered('ana', retried), 0);
		expect(asks.state).toEqual({ waiting: ['vote'], note: undefined });
		asks.retry();
		expect(retried).toEqual([]);
		expect(room.asked).toHaveLength(2);
		await room.answer(DONE, 1);
		expect(asks.state).toEqual({ waiting: [], note: undefined });
	});

	it('shows the newer vote’s own outcome, whatever the older one says after it', async () => {
		const room = fakeRoom();
		const asks = newAsks(room);
		const retried: string[] = [];
		void asks.send('vote', action('vote', 2, 'p-ana'), 7);
		void asks.send('vote', action('vote', 2, 'p-beto'), 7);
		await room.answer(refused('self_vote'), 1);
		const said = { kind: 'refused', ask: 'vote', text: 'refused: self_vote', step: 7 };
		expect(asks.state).toEqual({ waiting: ['vote'], note: said });
		await room.answer(unanswered('ana', retried), 0);
		expect(asks.state).toEqual({ waiting: [], note: said });
		asks.retry();
		expect(retried).toEqual([]);
	});

	it('says nothing of an older vote that went through after the newer one failed', async () => {
		const room = fakeRoom();
		const asks = newAsks(room);
		const retried: string[] = [];
		void asks.send('vote', action('vote', 2, 'p-ana'), 7);
		void asks.send('vote', action('vote', 2, 'p-dani'), 7);
		await room.answer(unanswered('dani', retried), 1);
		await room.answer(DONE, 0);
		expect(asks.state).toEqual({
			waiting: [],
			note: { kind: 'unanswered', ask: 'vote', step: 7 },
		});
		asks.retry();
		expect(retried).toEqual(['dani']);
	});

	it('takes the one that settled off what’s waiting, and retries the newer one', async () => {
		const room = fakeRoom();
		const asks = newAsks(room);
		const retried: string[] = [];
		void asks.send('vote', action('vote', 2, 'p-ana'), 7);
		void asks.send('vote', action('vote', 2, 'p-dani'), 7);
		await room.answer(DONE, 0);
		expect(asks.state.waiting).toEqual(['vote']);
		await room.answer(unanswered('dani', retried), 1);
		expect(asks.state).toEqual({
			waiting: [],
			note: { kind: 'unanswered', ask: 'vote', step: 7 },
		});
		asks.retry();
		expect(retried).toEqual(['dani']);
		expect(asks.state.waiting).toEqual(['vote']);
	});

	it.each<Kind>(['ack', 'vote', 'mark'])('holds for every kind of action: %s', async (kind) => {
		const room = fakeRoom();
		const asks = newAsks(room);
		const retried: string[] = [];
		for (let i = 0; i < 3; i++) void asks.send(kind, action(kind, 2), 7);
		await room.answer(unanswered('oldest', retried), 0);
		await room.answer(refused('wrong_phase'), 1);
		expect(asks.state).toEqual({ waiting: [kind], note: undefined });
		asks.retry();
		expect(retried).toEqual([]);
	});

	it('keeps what was said of one kind when another kind’s action goes through', async () => {
		const room = fakeRoom();
		const asks = newAsks(room);
		void asks.send('vote', action('vote', 2, 'p-beto'), 7);
		void asks.send('mark', action('mark', 2, 'p-dani'), 7);
		await room.answer(refused('self_vote'), 0);
		await room.answer(DONE, 1);
		expect(asks.state.note).toEqual({
			kind: 'refused',
			ask: 'vote',
			text: 'refused: self_vote',
			step: 7,
		});
	});
});

describe('isStale', () => {
	it('tells the codes that say an action came too late', () => {
		for (const code of STALE_ERROR_CODES) expect(isStale(code)).toBe(true);
		expect(isStale('wrong_phase')).toBe(false);
	});
});

describe('isLate', () => {
	it('tells the codes of a press its moment passed by, and no other', () => {
		for (const code of [...STALE_ERROR_CODES, 'too_late', 'wrong_phase'])
			expect(isLate(code), code).toBe(true);
		for (const code of ['not_host', 'spectator', 'too_soon', 'rate_limited', 'constructor'])
			expect(isLate(code), code).toBe(false);
	});
});
