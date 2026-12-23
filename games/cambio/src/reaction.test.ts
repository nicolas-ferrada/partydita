import { describe, expect, it } from 'vitest';
import { growsIn, poseOf, reactionOf } from './reaction';
import { MICROGAME } from './sim';

const PLAYING = { out: false, passed: null, hurt: false, grows: false } as const;

describe('reactionOf', () => {
	it('strains while what grows by itself grows, and is at ease otherwise as it plays', () => {
		expect(reactionOf({ ...PLAYING, grows: true })).toBe('effort');
		expect(reactionOf(PLAYING)).toBe('calm');
	});

	it('takes the blow while the world holds still after a miss, and then plays on', () => {
		expect(reactionOf({ ...PLAYING, hurt: true })).toBe('miss');
		expect(reactionOf({ ...PLAYING, hurt: false, grows: true })).toBe('effort');
	});

	it('jumps for joy as it ends passed, and takes the blow as it ends failed', () => {
		expect(reactionOf({ ...PLAYING, passed: true, grows: true })).toBe('joy');
		expect(reactionOf({ ...PLAYING, passed: false, grows: true })).toBe('miss');
		// Ended right on a miss past the goal: the scene shows it still.
		expect(reactionOf({ ...PLAYING, passed: true, hurt: true })).toBe('miss');
	});

	it('stays out while out of the game, whatever the microgame does', () => {
		expect(reactionOf({ ...PLAYING, out: true, grows: true })).toBe('out');
		expect(reactionOf({ ...PLAYING, out: true, passed: true })).toBe('out');
	});
});

describe('growsIn', () => {
	it('grows the balloon, the stick and the charge after a moment’s wait, and nothing else', () => {
		const infla = MICROGAME.infla.init(1, 1, 10);
		const puente = MICROGAME.puente.init(1, 1, 10);
		const salto = MICROGAME.salto.init(1, 1, 10);
		expect(growsIn({ id: 'infla', state: infla, before: infla })).toBe(false);
		expect(growsIn({ id: 'puente', state: puente, before: puente })).toBe(false);
		expect(growsIn({ id: 'salto', state: salto, before: salto })).toBe(false);
		const blown = { ...infla, rest: 0 };
		const grown = { ...puente, rest: 0 };
		const charged = { ...salto, rest: 0 };
		expect(growsIn({ id: 'infla', state: blown, before: blown })).toBe(true);
		expect(growsIn({ id: 'puente', state: grown, before: grown })).toBe(true);
		expect(growsIn({ id: 'salto', state: charged, before: charged })).toBe(true);
		// Not while a stick falls or is walked on, nor in the air, nor after a miss.
		for (const state of [
			{ ...grown, falling: 3 },
			{ ...grown, walking: 3 },
			{ ...grown, hurt: 3 },
		]) {
			expect(growsIn({ id: 'puente', state, before: state })).toBe(false);
		}
		const flying = { ...charged, air: 3 };
		expect(growsIn({ id: 'salto', state: flying, before: flying })).toBe(false);
		const carril = MICROGAME.carril.init(1, 1, 10);
		expect(growsIn({ id: 'carril', state: carril, before: carril })).toBe(false);
	});
});

describe('poseOf', () => {
	it('smiles at ease, and in La cuerda is delighted to jump', () => {
		expect(poseOf('calm', 'infla')).toEqual({
			face: 'happy',
			knocked: false,
			cheer: false,
			grey: false,
		});
		expect(poseOf('calm', 'carril').face).toBe('happy');
		expect(poseOf('calm', 'apila').face).toBe('happy');
		expect(poseOf('calm', 'cuerda').face).toBe('joy');
	});

	it('strains with its eyes shut', () => {
		expect(poseOf('effort', 'infla')).toMatchObject({ face: 'effort', knocked: false });
	});

	it('cheers on a pass, its eyes curved shut', () => {
		expect(poseOf('joy', 'carril')).toEqual({
			face: 'joy',
			knocked: false,
			cheer: true,
			grey: false,
		});
	});

	it('crosses its eyes on a miss, its hat knocked off', () => {
		expect(poseOf('miss', 'cuerda')).toEqual({
			face: 'ko',
			knocked: true,
			cheer: false,
			grey: false,
		});
	});

	it('watches grey once out, its eyes crossed and its hat on', () => {
		expect(poseOf('out', 'infla')).toEqual({
			face: 'ko',
			knocked: false,
			cheer: false,
			grey: true,
		});
	});
});
