// What someone in the audience voted, as their screen keeps it: the newest vote on its way, at once,
// else the last the room took; a refused one falls back to the newest still on its way or to the last
// taken, never to one the room refused, its answer heard after "Try again" too.
import type { ActionOutcome } from '@partydita/game-kit';
import type { Action, DilemmaSide } from '@partydita/protocol';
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

const vote = (choice: DilemmaSide, index = 3): Vote => ({ index, choice });

/** The votes after `a` was taken, then `sent` went out, in order. */
const after = (a: Vote, ...sent: readonly Vote[]): VotesState =>
	sent.reduce(voteSent, voteAnswered(voteSent(NO_VOTES, a), a, 'taken'));

describe('votedOn', () => {
	it('gives the newest vote on its way, else the last taken, on the dilemma asked only', () => {
		const a = vote(0);
		expect(votedOn(NO_VOTES, 3)).toBeNull();
		expect(votedOn(after(a), 3)).toBe(0);
		expect(votedOn(after(a, vote(1)), 3)).toBe(1);
		expect(votedOn(after(a), 4)).toBeNull();
		expect(votedOn(voteSent(NO_VOTES, vote(1)), 3)).toBe(1);
	});
});

describe('voteAnswered', () => {
	// Pizza taken, then tacos and pizza again on their way.
	const a = vote(0);
	const b = vote(1);
	const c = vote(0);

	it('falls back to the last taken where two changes on their way are both refused, in either order', () => {
		const both = after(a, b, c);
		for (const kept of [
			voteAnswered(voteAnswered(both, b, 'refused'), c, 'refused'),
			voteAnswered(voteAnswered(both, c, 'refused'), b, 'refused'),
		]) {
			expect(kept).toEqual({ taken: a, pending: [] });
			expect(votedOn(kept, 3)).toBe(0);
		}
	});

	it('falls back to the newest still on its way, never to one refused', () => {
		const waiting = voteAnswered(after(a, b, c), c, 'refused');
		expect(votedOn(waiting, 3)).toBe(1);
		expect(votedOn(voteAnswered(waiting, b, 'refused'), 3)).toBe(0);
	});

	it('takes the newest the room took, whatever came of the others', () => {
		const tacos = voteAnswered(voteAnswered(after(a, b, c), b, 'taken'), c, 'refused');
		expect(tacos).toEqual({ taken: b, pending: [] });
		expect(votedOn(tacos, 3)).toBe(1);
		const again = voteAnswered(voteAnswered(after(a, b, c), b, 'refused'), c, 'taken');
		expect(again.taken).toBe(c);
		// One taken leaves none sent before it on its way, which the room has answered past.
		expect(voteAnswered(after(a, b, c), c, 'taken')).toEqual({ taken: c, pending: [] });
	});

	it('keeps one that got no answer on its way, as "Try again" sends the same', () => {
		expect(votedOn(voteAnswered(after(a, b), b, 'unanswered'), 3)).toBe(1);
	});

	it('never lets an earlier dilemma’s vote stand for this one’s', () => {
		const old = vote(0, 2);
		const sent = voteSent(voteSent(NO_VOTES, old), b);
		expect(sent.pending).toEqual([b]);
		const taken = voteAnswered(voteAnswered(sent, b, 'taken'), old, 'taken');
		expect(votedOn(taken, 3)).toBe(1);
	});
});

describe('createVotes', () => {
	const taken: ActionOutcome = { ok: true, answer: { type: 'ack', cid: 'x' } as never };
	const refused: ActionOutcome = { ok: false, why: 'refused', code: 'too_late' };
	const unanswered = (retry: () => Promise<ActionOutcome>): ActionOutcome =>
		({ ok: false, why: 'timed_out', retry }) as ActionOutcome;

	/** The votes over an act that answers each action as `answers` says, in order, then takes. */
	function votesOver(...answers: ActionOutcome[]) {
		const pending = [...answers];
		return createVotes(() => Promise.resolve(pending.shift() ?? taken));
	}

	/** Casts `side` as a vote on dilemma 3 and sends it through the votes. */
	const cast = (votes: ReturnType<typeof createVotes>, side: DilemmaSide) => {
		const action: Action<string> = {
			type: 'game.pick',
			payload: { index: 3, choice: side },
			errors: [],
		};
		votes.cast(action, vote(side));
		return votes.act(action, {});
	};

	it('shows a vote at once, and keeps it once the room takes it', async () => {
		const votes = votesOver(taken);
		const sent = cast(votes, 1);
		expect(votedOn(votes.state, 3)).toBe(1);
		await sent;
		expect(votes.state).toEqual({ taken: vote(1), pending: [] });
	});

	it('falls back to the last taken where two changes are refused', async () => {
		const votes = votesOver(taken, refused, refused);
		await cast(votes, 0);
		const both = [cast(votes, 1), cast(votes, 0)];
		await Promise.all(both);
		expect(votes.state).toEqual({ taken: vote(0), pending: [] });
	});

	it('hears "Try again": a refused retry falls back to the last taken, a taken one stays', async () => {
		for (const [retried, shown] of [
			[refused, 0],
			[taken, 1],
		] as const) {
			const votes = votesOver(
				taken,
				unanswered(() => Promise.resolve(retried)),
			);
			await cast(votes, 0);
			const outcome = await cast(votes, 1);
			expect(votedOn(votes.state, 3)).toBe(1);
			if (outcome.ok || outcome.why === 'refused') throw new Error('expected no answer');
			await outcome.retry();
			expect(votedOn(votes.state, 3)).toBe(shown);
		}
	});

	it('lets any other action go by as it is, and tells each change to who follows it', async () => {
		const votes = votesOver(refused);
		const seen: (DilemmaSide | null)[] = [];
		const stop = votes.subscribe((state) => seen.push(votedOn(state, 3)));
		const other: Action<string> = { type: 'game.finish', payload: {}, errors: [] };
		expect(await votes.act(other, {})).toBe(refused);
		expect(votes.state).toBe(NO_VOTES);
		await cast(votes, 1);
		stop();
		expect(seen).toEqual([null, 1, 1]);
	});
});
