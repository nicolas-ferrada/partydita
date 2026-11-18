import { describe, expect, it } from 'vitest';
import type { StripMoment } from './context';
import type { StripStunt } from './stunts';
import { followMoments } from './moments';

/** A game as a screen draws it, reduced to what its moments read: the phase, the round and who won. */
interface Fake {
	readonly phase: 'play' | 'result';
	readonly round: number;
	readonly winner: string;
}

const play = (round: number): Fake => ({ phase: 'play', round, winner: 'p-ana' });
const result = (round: number, winner = 'p-ana'): Fake => ({ phase: 'result', round, winner });

/** The moment a result brings as it comes, as a game reads it: none after nothing, nor again. */
const between = (before: Fake | null, now: Fake | null) => {
	if (!before || now?.phase !== 'result') return null;
	if (before.phase === 'result' && before.round === now.round) return null;
	return { round: now.round, focus: now.winner };
};

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

function setUp() {
	const asked: StripMoment[] = [];
	const gives: (() => void)[] = [];
	const held: boolean[] = [];
	const follow = followMoments(
		between,
		{
			moment: (moment) => {
				asked.push(moment);
				return new Promise<void>((resolve) => gives.push(resolve));
			},
		},
		({ focus, round }) => ({ title: `${focus} won`, detail: `round ${round}` }),
		(on) => void held.push(on),
	);
	return { asked, gives, held, follow };
}

describe('followMoments', () => {
	it('asks for the round’s moment once, until the phase’s end, and holds the screen meanwhile', async () => {
		const { asked, gives, held, follow } = setUp();
		follow(play(2), 50_000);
		follow(result(2), 60_000);
		expect(asked).toEqual([
			{ focus: 'p-ana', title: 'p-ana won', detail: 'round 2', until: 60_000 },
		]);
		expect(held).toEqual([true]);
		// The same phase again, as the room opens again, or its deadline drawn again, asks for none.
		follow(result(2), 60_000);
		expect(asked).toHaveLength(1);
		gives.shift()?.();
		await settled();
		expect(held).toEqual([true, false]);
	});

	it('asks for the stunts the round’s moment plays at the table, with it', () => {
		const asked: StripMoment[] = [];
		const stunts: StripStunt[] = [
			{ stunt: 'launched', ids: ['p-ana'], to: 'fountain' },
			{ stunt: 'blownBack', ids: ['p-beto', 'p-caro'] },
		];
		const follow = followMoments(
			(before: Fake | null, now: Fake | null) =>
				before && now?.phase === 'result' ? { round: now.round, focus: now.winner, stunts } : null,
			{
				moment: (moment) => {
					asked.push(moment);
					return Promise.resolve();
				},
			},
			() => ({ title: 'caught', detail: '' }),
			() => {},
		);
		follow(play(2), null);
		follow(result(2), 60_000);
		expect(asked).toEqual([{ focus: 'p-ana', title: 'caught', detail: '', until: 60_000, stunts }]);
	});

	it('never plays a round’s moment twice, whatever comes between', () => {
		const { asked, follow } = setUp();
		follow(play(2), null);
		follow(result(2), null);
		follow(null, null);
		follow(play(2), null);
		follow(result(2, 'p-beto'), null);
		expect(asked).toHaveLength(1);
		follow(play(3), null);
		follow(result(3, 'p-beto'), null);
		expect(asked.map(({ focus }) => focus)).toEqual(['p-ana', 'p-beto']);
	});

	it('asks for none on a screen that comes in on the result, and holds nothing back', () => {
		const { asked, held, follow } = setUp();
		follow(result(2), 60_000);
		expect(asked).toEqual([]);
		expect(held).toEqual([]);
	});

	it('lets go of what it holds only as the latest moment gives the screen back', async () => {
		const { gives, held, follow } = setUp();
		follow(play(2), null);
		follow(result(2), null);
		follow(play(3), null);
		follow(result(3), null);
		gives.shift()?.();
		await settled();
		expect(held).toEqual([true, true]);
		gives.shift()?.();
		await settled();
		expect(held).toEqual([true, true, false]);
	});
});
