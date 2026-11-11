import { FOUNDERS_LEVEL, RANKS } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { communityLine } from './communityLine';

const at = (level: number, founder = false) => ({ founder, level: { level } });
const SILVER = RANKS[1].from;

describe('communityLine', () => {
	it('is the plain link under the silver rank, and while the profile loads', () => {
		expect(communityLine(undefined)).toEqual({ label: 'community.join' });
		expect(communityLine(at(1))).toEqual({ label: 'community.join' });
		expect(communityLine(at(SILVER - 1))).toEqual({ label: 'community.join' });
	});

	it('shows off the rank from the silver rank up', () => {
		const rank = { label: 'community.rank', hint: 'community.rankHint' };
		expect(communityLine(at(SILVER))).toEqual(rank);
		for (const { from } of RANKS.slice(2)) expect(communityLine(at(from))).toEqual(rank);
	});

	it('names the founder’s badge too, for a founder at any rank', () => {
		const founder = { label: 'community.rank', hint: 'community.founderHint' };
		expect(communityLine(at(1, true))).toEqual(founder);
		expect(communityLine(at(FOUNDERS_LEVEL, true))).toEqual(founder);
		expect(communityLine(at(20, true))).toEqual(founder);
	});
});
