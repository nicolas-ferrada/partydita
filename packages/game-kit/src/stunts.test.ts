import { describe, expect, it } from 'vitest';
import type { StripCues } from './context';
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
			'tomatoes',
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

	it('may say, as news, when it is over by on the server’s clock, or nothing', () => {
		const asked: unknown[] = [];
		const strip: Pick<StripCues, 'stunt'> = {
			stunt: (stunt, until) => void asked.push([stunt.stunt, until]),
		};
		const struck: StripStunt = { stunt: 'scorched', ids: ['p-ana'] };
		strip.stunt?.(struck, 61_000);
		strip.stunt?.(struck, null);
		strip.stunt?.(struck);
		expect(asked).toEqual([
			['scorched', 61_000],
			['scorched', null],
			['scorched', undefined],
		]);
		// A strip that takes no deadline still meets the contract: it plays it as a reaction.
		const plain: Pick<StripCues, 'stunt'> = { stunt: (stunt) => void asked.push(stunt.stunt) };
		plain.stunt?.(struck, 61_000);
		expect(asked.at(-1)).toBe('scorched');
	});
});
