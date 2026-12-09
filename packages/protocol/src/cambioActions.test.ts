import { describe, expect, it } from 'vitest';
import { cambioFinish, cambioResult } from './cambioActions';

const VIEW = { block: 2, list: ['cuerda', 'infla', 'estaciona', 'infla'] };

describe('cambioResult', () => {
	it('sends the contract’s example: the block, the microgame, its log and what the screen showed', () => {
		const log = [
			[57, 'down'],
			[62, 'up'],
			[113, 'down'],
		] as const;
		expect(cambioResult(VIEW, { i: 0, log, saw: true })).toEqual({
			type: 'game.result',
			payload: { block: 2, i: 0, log, saw: true },
			errors: ['not_in_game', 'wrong_phase', 'stale', 'bad_result'],
		});
	});

	it('sends an empty log, as a microgame the player never touched', () => {
		expect(cambioResult(VIEW, { i: 3, log: [], saw: false })?.payload).toEqual({
			block: 2,
			i: 3,
			log: [],
			saw: false,
		});
	});

	it('sends nothing for a microgame that isn’t one of the block’s', () => {
		for (const i of [-1, 4, 1.5]) expect(cambioResult(VIEW, { i, log: [], saw: false })).toBeNull();
	});
});

describe('cambioFinish', () => {
	it('leaves the podium, as the host', () => {
		expect(cambioFinish()).toEqual({
			type: 'game.finish',
			payload: {},
			errors: ['not_in_game', 'not_host', 'wrong_phase'],
		});
	});
});
