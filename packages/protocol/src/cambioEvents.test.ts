import { describe, expect, it } from 'vitest';
import { readCambioEvent } from './cambioEvents';
import { ProtocolError } from './parse';

describe('readCambioEvent', () => {
	it('reads a block’s start', () => {
		expect(readCambioEvent({ type: 'block_started', data: { block: 3 } })).toEqual({
			type: 'block_started',
			data: { block: 3 },
		});
	});

	it('reads a heart lost, the player’s own or the pair’s', () => {
		const own = { by: 'u2', block: 2, i: 1, hearts: 2 };
		const pair = { by: 'u1', block: 4, i: 0, shared: 1 };
		expect(readCambioEvent({ type: 'heart_lost', data: own })?.data).toEqual(own);
		expect(readCambioEvent({ type: 'heart_lost', data: pair })?.data).toEqual(pair);
	});

	it('reads the podium’s start', () => {
		const data = { scores: { u1: 17, u2: 9 }, winners: ['u1'], reason: 'completed' };
		expect(readCambioEvent({ type: 'game_over', data })?.data).toEqual(data);
	});

	it('leaves any other event to its reader', () => {
		expect(readCambioEvent({ type: 'player_joined', data: {} })).toBeNull();
		expect(readCambioEvent({ type: 'constructor', data: {} })).toBeNull();
	});

	it('refuses one off the API’s shape', () => {
		expect(() => readCambioEvent({ type: 'heart_lost', data: { by: 'u1' } })).toThrow(
			ProtocolError,
		);
	});
});
