import { IMPOSTOR_PHASES } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { snapshotOf } from './fixtures';
import { needsHeight } from './height';
import { screenOf } from './screen';

describe('needsHeight', () => {
	it('asks from the clues to the vote, as one ask, and lets go at its result', () => {
		const asks = IMPOSTOR_PHASES.filter((phase) => needsHeight(screenOf(snapshotOf(phase)).game));
		expect(asks).toEqual(['clues', 'discussion', 'vote']);
		expect(needsHeight(null)).toBe(false);
	});
});
