import { describe, expect, it } from 'vitest';
import { layCues, NO_CUES, sameCues } from './cues';

describe('layCues', () => {
	it('draws nobody pointing and nobody’s turn from no cues', () => {
		expect(layCues([])).toEqual(NO_CUES);
		expect(layCues([NO_CUES, NO_CUES])).toEqual(NO_CUES);
	});

	it('draws a game’s cues as they are', () => {
		const cues = { pointing: { ana: 'beto' }, turn: 'cata' };
		expect(layCues([cues])).toEqual(cues);
	});

	it('lays a round’s cues over the game’s that plays it, keeping what the round leaves out', () => {
		const match = { pointing: { ana: 'beto', cata: 'beto' }, turn: 'ana' };
		const round = { pointing: { ana: 'cata', beto: 'ana' }, turn: null };
		expect(layCues([match, round])).toEqual({
			pointing: { ana: 'cata', beto: 'ana', cata: 'beto' },
			turn: 'ana',
		});
		expect(layCues([match, { pointing: {}, turn: 'beto' }])).toEqual({
			pointing: match.pointing,
			turn: 'beto',
		});
	});
});

describe('sameCues', () => {
	it('tells cues apart by who points at whom and whose turn it is', () => {
		const cues = { pointing: { ana: 'beto' }, turn: 'cata' };
		expect(sameCues(cues, { pointing: { ana: 'beto' }, turn: 'cata' })).toBe(true);
		expect(sameCues(cues, { pointing: { ana: 'cata' }, turn: 'cata' })).toBe(false);
		expect(sameCues(cues, { pointing: { ana: 'beto', beto: 'ana' }, turn: 'cata' })).toBe(false);
		expect(sameCues(cues, { pointing: { ana: 'beto' }, turn: null })).toBe(false);
	});
});
