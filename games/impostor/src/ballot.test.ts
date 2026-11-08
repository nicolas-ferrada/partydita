import { describe, expect, it } from 'vitest';
import { ballotOf, shownVote, suspectOf, suspicionsOn } from './ballot';
import { ANA, BETO, CARO, DANI } from './fixtures';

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

describe('shownVote', () => {
	const heard = { round: 2, myVote: ANA };
	const tap = (id: string) => ({ id, ballot: '2:false', heard });
	const now = (change: Partial<Parameters<typeof shownVote>[1]> = {}) => ({
		ballot: '2:false',
		heard,
		failed: false,
		server: ANA,
		...change,
	});

	it('shows the player’s tap at once, while its vote is on its way', () => {
		expect(shownVote(tap(CARO), now())).toBe(CARO);
		expect(shownVote(null, now())).toBe(ANA);
	});

	it('shows the vote the server holds once a change was refused or got no answer', () => {
		// Ana's vote held, the change to Caro refused, as for asking too fast.
		expect(shownVote(tap(CARO), now({ failed: true }))).toBe(ANA);
	});

	it('shows the server’s once a newer private view came, as after reconnecting', () => {
		expect(shownVote(tap(CARO), now({ heard: { round: 2, myVote: ANA } }))).toBe(ANA);
		expect(shownVote(tap(CARO), now({ heard: { round: 2, myVote: CARO }, server: CARO }))).toBe(
			CARO,
		);
	});

	it('starts each ballot clean, a runoff or the next round', () => {
		expect(shownVote(tap(CARO), now({ ballot: '2:true', server: null }))).toBeNull();
		expect(shownVote(tap(CARO), now({ ballot: '3:false', server: null }))).toBeNull();
	});
});
