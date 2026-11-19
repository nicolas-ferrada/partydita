import { describe, expect, it } from 'vitest';
import { LAUNCH_SPOTS, STUNTS, type StripStunt } from './stunts';

describe('the stunts a game names', () => {
	it('are a closed list, a launch to the fountain or onto its rim', () => {
		expect(STUNTS).toEqual([
			'launched',
			'blownBack',
			'scorched',
			'floated',
			'dizzy',
			'pie',
			'crickets',
			'watermelon',
		]);
		expect(LAUNCH_SPOTS).toEqual(['fountain', 'rim']);
	});

	it('name whom each is for, and only a launch says where to', () => {
		const asked: StripStunt[] = [
			{ stunt: 'launched', ids: ['p-ana'], to: 'rim' },
			{ stunt: 'scorched', ids: ['p-beto', 'p-caro'] },
		];
		expect(asked.map(({ stunt }) => stunt)).toEqual(['launched', 'scorched']);
		// @ts-expect-error A launch says where to.
		const nowhere: StripStunt = { stunt: 'launched', ids: ['p-ana'] };
		// @ts-expect-error Only the list's stunts.
		const unknown: StripStunt = { stunt: 'cartwheel', ids: ['p-ana'] };
		expect([nowhere, unknown]).toHaveLength(2);
	});
});
