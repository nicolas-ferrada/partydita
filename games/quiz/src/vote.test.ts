// What someone in the audience voted, as their screen keeps it: the newest vote on its way, at once,
// else the last the room took; a refused one falls back to the newest still on its way or to the last
// taken, never to one the room refused, its answer heard after "Try again" too.
import type { ActionOutcome } from '@partydita/game-kit';
import type { Action } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	createVotes,
	NO_VOTES,
	voteAnswered,
	votedOn,
	voteSent,
	type Vote,
	type VotesState,
} from './vote';

const vote = (choice: number, index = 3): Vote => ({ index, choice });

/** The votes after `a` was taken, then `sent` went out, in order. */
const after = (a: Vote, ...sent: readonly Vote[]): VotesState =>
	sent.reduce(voteSent, voteAnswered(voteSent(NO_VOTES, a), a, 'taken'));

describe('votedOn', () => {
	it('gives the newest vote on its way, else the last taken, on the question asked only', () => {
		const a = vote(2);
		const b = vote(0);
		expect(votedOn(NO_VOTES, 3)).toBeNull();
		expect(votedOn(after(a), 3)).toBe(2);
		expect(votedOn(after(a, b), 3)).toBe(0);
		expect(votedOn(after(a), 4)).toBeNull();
		expect(votedOn(voteSent(NO_VOTES, vote(1)), 3)).toBe(1);
	});
});

describe('voteAnswered', () => {
	const a = vote(2);
	const b = vote(0);
	const c = vote(3);

	it('falls back to the last taken where two changes on their way are both refused, in either order', () => {
		const both = after(a, b, c);
		expect(votedOn(voteAnswered(voteAnswered(both, b, 'refused'), c, 'refused'), 3)).toBe(2);
		expect(votedOn(voteAnswered(voteAnswered(both, c, 'refused'), b, 'refused'), 3)).toBe(2);
	});

	it('falls back to the newest still on its way, never to one refused', () => {
		// C refused while B waits: B shows, then A once B is refused too.
		const waiting = voteAnswered(after(a, b, c), c, 'refused');
		expect(votedOn(waiting, 3)).toBe(0);
		expect(votedOn(voteAnswered(waiting, b, 'refused'), 3)).toBe(2);
	});

	it('takes the newest the room took, whatever came of the others', () => {
		expect(votedOn(voteAnswered(voteAnswered(after(a, b, c), b, 'taken'), c, 'refused'), 3)).toBe(
			0,
		);
		expect(votedOn(voteAnswered(voteAnswered(after(a, b, c), b, 'refused'), c, 'taken'), 3)).toBe(
			3,
		);
		// One taken leaves none sent before it on its way, which the room has answered past.
		expect(votedOn(voteAnswered(after(a, b, c), c, 'taken'), 3)).toBe(3);
	});

	it('keeps one that got no answer on its way, as "Try again" sends the same', () => {
		expect(votedOn(voteAnswered(after(a, b), b, 'unanswered'), 3)).toBe(0);
	});

	it('never lets an earlier question’s vote stand for this one’s', () => {
		const old = vote(1, 2);
		const sent = voteSent(voteSent(NO_VOTES, old), b);
		// The earlier question's vote leaves what's on its way for this one.
		expect(sent.pending).toEqual([b]);
		const taken = voteAnswered(voteAnswered(sent, b, 'taken'), old, 'taken');
		expect(votedOn(taken, 3)).toBe(0);
	});
});

describe('createVotes', () => {
	/** An answer the room gives, now. */
	const taken: ActionOutcome = { ok: true, answer: { type: 'ack', cid: 'x' } as never };
	const refused: ActionOutcome = { ok: false, why: 'refused', code: 'too_late' };
	const unanswered = (retry: () => Promise<ActionOutcome>): ActionOutcome =>
		({ ok: false, why: 'timed_out', retry }) as ActionOutcome;

	const answer = (choice: number): Action<string> => ({
		type: 'game.answer',
		payload: { index: 3, choice },
		errors: [],
	});

	/** The votes over an act that answers each action as `answers` says, in order. */
	function votesOver(...answers: ActionOutcome[]) {
		const pending = [...answers];
		const act = (): Promise<ActionOutcome> => Promise.resolve(pending.shift() ?? taken);
		return createVotes(act);
	}

	/** Casts `choice` as a vote on question 3 and sends it through the votes. */
	const cast = (votes: ReturnType<typeof createVotes>, choice: number) => {
		const action = answer(choice);
		votes.cast(action, vote(choice));
		return votes.act(action, {});
	};

	it('shows a vote at once, and keeps it once the room takes it', async () => {
		const votes = votesOver(taken);
		const sent = cast(votes, 2);
		expect(votedOn(votes.state, 3)).toBe(2);
		await sent;
		expect(votes.state).toEqual({ taken: vote(2), pending: [] });
	});

	it('falls back to the last taken where two changes are refused', async () => {
		const votes = votesOver(taken, refused, refused);
		await cast(votes, 2);
		const both = [cast(votes, 0), cast(votes, 3)];
		expect(votedOn(votes.state, 3)).toBe(3);
		await Promise.all(both);
		expect(votedOn(votes.state, 3)).toBe(2);
	});

	it('hears "Try again": a refused retry falls back to the last taken, a taken one stays', async () => {
		for (const [retried, shown] of [
			[refused, 2],
			[taken, 0],
		] as const) {
			const votes = votesOver(
				taken,
				unanswered(() => Promise.resolve(retried)),
			);
			await cast(votes, 2);
			const outcome = await cast(votes, 0);
			expect(votedOn(votes.state, 3)).toBe(0);
			if (outcome.ok || outcome.why === 'refused') throw new Error('expected no answer');
			await outcome.retry();
			expect(votedOn(votes.state, 3)).toBe(shown);
		}
	});

	it('lets any other action go by as it is, and tells each change to who follows it', async () => {
		const votes = votesOver(refused);
		const seen: (number | null)[] = [];
		const stop = votes.subscribe((state) => seen.push(votedOn(state, 3)));
		const other: Action<string> = { type: 'game.report', payload: {}, errors: [] };
		expect(await votes.act(other, {})).toBe(refused);
		expect(votes.state).toBe(NO_VOTES);
		await cast(votes, 1);
		stop();
		expect(seen).toEqual([null, 1, 1]);
	});
});
