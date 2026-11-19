import { describe, expect, it } from 'vitest';
import { plazaStuntsIn } from './plazaStunts';

describe('plazaStuntsIn', () => {
	it('reads the stunts the address names, in its order, a launch into the fountain unless it says', () => {
		expect(plazaStuntsIn('?room=PERF&plazaStunts=scorched,launched,launched:rim,dizzy')).toEqual([
			{ stunt: 'scorched' },
			{ stunt: 'launched', to: 'fountain' },
			{ stunt: 'launched', to: 'rim' },
			{ stunt: 'dizzy' },
		]);
	});

	it('names every stunt with all, a launch to each spot', () => {
		expect(plazaStuntsIn('?plazaStunts=all')).toEqual([
			{ stunt: 'launched', to: 'fountain' },
			{ stunt: 'launched', to: 'rim' },
			{ stunt: 'blownBack' },
			{ stunt: 'scorched' },
			{ stunt: 'floated' },
			{ stunt: 'dizzy' },
			{ stunt: 'pie' },
			{ stunt: 'crickets' },
			{ stunt: 'tomatoes' },
			{ stunt: 'watermelon' },
		]);
	});

	it('leaves out what the plaza draws no stunt for, and an address that names none', () => {
		expect(plazaStuntsIn('?plazaStunts=cartwheel,floated,launched:moon')).toEqual([
			{ stunt: 'floated' },
		]);
		expect(plazaStuntsIn('?plazaStunts=')).toEqual([]);
		expect(plazaStuntsIn('?room=PERF')).toEqual([]);
	});
});
