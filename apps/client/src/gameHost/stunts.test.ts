import { LAUNCH_SPOTS, STUNTS } from '@partydita/game-kit';
import { LAUNCH_SPOTS as DRAWN_SPOTS, STUNTS as DRAWN } from '@partydita/plaza/stunts';
import { describe, expect, it } from 'vitest';

describe('the stunts the host carries', () => {
	it('are the ones the plaza draws, every one a game may name and no other', () => {
		expect(STUNTS).toEqual(DRAWN);
		expect(LAUNCH_SPOTS).toEqual(DRAWN_SPOTS);
	});
});
