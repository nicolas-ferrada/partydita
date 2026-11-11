import { describe, expect, it } from 'vitest';
import { audienceBallotOf, ballotOf, ballotOptionOf, suspectOf, suspicionsOn } from './ballot';
import { ANA, audienceOf, BETO, CARO, DANI, seatedView, snapshotOf } from './fixtures';
import { screenOf } from './screen';

const players = [ANA, BETO, CARO, DANI];

describe('ballotOf', () => {
	it('lets the player vote for every seated player but themselves, in the room’s order', () => {
		expect(ballotOf({ players, runoff: false, candidates: null }, BETO)).toEqual([ANA, CARO, DANI]);
	});

	it('lets them vote only among the tied in a runoff, still in the room’s order', () => {
		expect(ballotOf({ players, runoff: true, candidates: [ANA, BETO] }, BETO)).toEqual([ANA]);
		expect(ballotOf({ players, runoff: true, candidates: [DANI, ANA] }, BETO)).toEqual([ANA, DANI]);
	});
});

describe('ballotOptionOf', () => {
	it('names a first ballot’s option among every seated player, in the room’s order', () => {
		const view = { players, candidates: null };
		expect(ballotOptionOf(view, { runoff: false }, 0)).toBe(ANA);
		expect(ballotOptionOf(view, { runoff: false }, 3)).toBe(DANI);
	});

	it('names a runoff’s option among its candidates, in their order', () => {
		const view = { players, candidates: [DANI, ANA] };
		expect(ballotOptionOf(view, { runoff: true }, 0)).toBe(DANI);
		expect(ballotOptionOf(view, { runoff: true }, 1)).toBe(ANA);
	});

	it('names a first ballot’s option among the players, though the runoff’s candidates are out', () => {
		expect(ballotOptionOf({ players, candidates: [DANI, ANA] }, { runoff: false }, 0)).toBe(ANA);
	});

	it('names nobody past the options, nor before them', () => {
		expect(ballotOptionOf({ players, candidates: null }, { runoff: false }, 4)).toBeUndefined();
		expect(ballotOptionOf({ players, candidates: null }, { runoff: false }, -1)).toBeUndefined();
	});
});

describe('suspicionsOn', () => {
	it('counts how many point at each player, never who', () => {
		const counts = suspicionsOn({
			players,
			suspicions: { [DANI]: ANA, [BETO]: ANA, [ANA]: CARO },
		});
		expect([...counts]).toEqual([
			[CARO, 1],
			[ANA, 2],
		]);
	});

	it('takes no mark from a name that isn’t one of the marks', () => {
		expect(suspicionsOn({ players: ['constructor'], suspicions: {} }).size).toBe(0);
	});
});

describe('suspectOf', () => {
	it('says whom the player points at, or nobody', () => {
		expect(suspectOf({ suspicions: { [BETO]: DANI } }, BETO)).toBe(DANI);
		expect(suspectOf({ suspicions: { [ANA]: DANI } }, BETO)).toBeNull();
		expect(suspectOf({ suspicions: {} }, 'constructor')).toBeNull();
	});
});

describe('audienceBallotOf', () => {
	const ballotIn = (...args: Parameters<typeof audienceOf>) =>
		audienceBallotOf(screenOf(audienceOf(...args)));

	it('keys the ballot the audience votes on by the game, its round, a runoff and when it closes', () => {
		const first = ballotIn('vote', { deadline: 90_000 });
		expect(first?.game).toBe('impostor');
		const runoff = ballotIn('vote', {
			deadline: 90_000,
			view: { ...seatedView('vote'), runoff: true, candidates: [ANA, DANI] },
		});
		const later = ballotIn('vote', { deadline: 190_000 });
		const keys = [first, runoff, later].map((ballot) => ballot?.key);
		expect(new Set(keys).size).toBe(3);
	});

	it('has none in any other phase, as the vote’s result, nor for a member of the room', () => {
		for (const phase of ['discussion', 'vote_result', 'impostor_guess', 'round_result'] as const) {
			expect(ballotIn(phase), phase).toBeNull();
		}
		expect(audienceBallotOf(screenOf(snapshotOf('vote', { view: seatedView('vote') })))).toBeNull();
	});
});
