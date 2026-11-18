import { describe, expect, it } from 'vitest';
import type { StuntMove } from './list';
import { createShow, SHOW_EVERY, SHOW_LAUNCH_EVERY } from './show';

describe('createShow', () => {
	it('plays each stunt in turn, the first a second in and the next every few seconds, round', () => {
		const played: StuntMove[] = [];
		const moves: StuntMove[] = [{ stunt: 'dizzy' }, { stunt: 'launched', to: 'rim' }];
		const show = createShow(moves, (move) => void played.push(move));
		show(0.9);
		expect(played).toEqual([]);
		show(0.2);
		expect(played).toEqual([{ stunt: 'dizzy' }]);
		show(SHOW_EVERY);
		expect(played).toEqual(moves);
		// A launch is given longer, for its run back.
		show(SHOW_EVERY);
		expect(played).toEqual(moves);
		show(SHOW_LAUNCH_EVERY - SHOW_EVERY);
		expect(played).toEqual([...moves, { stunt: 'dizzy' }]);
	});

	it('plays nothing with none named', () => {
		let played = 0;
		const show = createShow([], () => void played++);
		show(60);
		expect(played).toBe(0);
	});
});
