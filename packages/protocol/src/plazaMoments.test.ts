import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import {
	buildMoment,
	isPlazaGesture,
	isPlazaPhrase,
	MOMENT_ERROR_CODES,
	PLAZA_GESTURES,
	PLAZA_PHRASES,
	plazaMessage,
	toys,
	type Moment,
} from './plazaMoments';
import { SOCKET_ERROR_CODES } from './socketCodes';

const beto = 'c71d2a90-1b3e-4f0a-8e55-0d9a3c4b7e21';
const read = (value: unknown) => plazaMessage(value, 'message');

describe('buildMoment', () => {
	it('builds each gesture and phrase on the lists, and a hit', () => {
		for (const gesture of PLAZA_GESTURES) {
			expect(buildMoment({ kind: 'gesture', gesture })).toEqual({ kind: 'gesture', gesture });
		}
		for (const phrase of PLAZA_PHRASES) {
			expect(buildMoment({ kind: 'phrase', phrase })).toEqual({ kind: 'phrase', phrase });
		}
		expect(buildMoment({ kind: 'hit' })).toEqual({ kind: 'hit' });
	});

	it('builds no gesture or phrase off the lists, nor a kind the room doesn’t take', () => {
		const off = [
			{ kind: 'gesture', gesture: 'moonwalk' },
			{ kind: 'gesture', gesture: 'Bow' },
			{ kind: 'phrase', phrase: 'Hello!' },
			{ kind: 'phrase', phrase: 'wave' },
			{ kind: 'chat', text: 'hi' },
		];
		for (const sent of off) expect(buildMoment(sent as unknown as Moment)).toBeNull();
	});

	it('leaves out whatever else a moment carries', () => {
		const sent = { kind: 'gesture', gesture: 'wave', text: 'hi' } as unknown as Moment;
		expect(buildMoment(sent)).toEqual({ kind: 'gesture', gesture: 'wave' });
		expect(buildMoment({ kind: 'hit', power: 1 } as unknown as Moment)).toEqual({ kind: 'hit' });
	});

	it('rounds a kick as the room takes it: the place to the centimetre, a whole degree, the power to the hundredth', () => {
		expect(
			buildMoment({ kind: 'kick', ball: [1.23456, -0.004], dir: 359.6, power: 0.456 }),
		).toEqual({ kind: 'kick', ball: [1.23, 0], dir: 0, power: 0.46 });
		expect(buildMoment({ kind: 'kick', ball: [0, 0], dir: -90, power: 0 })).toEqual({
			kind: 'kick',
			ball: [0, 0],
			dir: 270,
			power: 0,
		});
	});

	it('keeps a kick’s power within 0 and 1, as the contract documents it', () => {
		const power = (sent: number) => {
			const built = buildMoment({ kind: 'kick', ball: [0, 0], dir: 0, power: sent });
			return built?.kind === 'kick' ? built.power : undefined;
		};
		expect(power(1.4)).toBe(1);
		expect(power(-0.2)).toBe(0);
		expect(power(0.999)).toBe(1);
	});

	it('builds no kick with a number that isn’t finite', () => {
		const kicks = [
			{ ball: [Number.NaN, 0], dir: 0, power: 1 },
			{ ball: [0, Infinity], dir: 0, power: 1 },
			{ ball: [0, 0], dir: Number.NaN, power: 1 },
			{ ball: [0, 0], dir: 0, power: Number.NaN },
		] as const;
		for (const kick of kicks) expect(buildMoment({ kind: 'kick', ...kick })).toBeNull();
	});
});

describe('PLAZA_GESTURES', () => {
	it('lists the five free ones first, then the two the shop sells', () => {
		expect(PLAZA_GESTURES).toEqual(['wave', 'clap', 'dance', 'laugh', 'cheer', 'bow', 'cumbia']);
	});
});

describe('isPlazaGesture and isPlazaPhrase', () => {
	it('know the lists’ ids alone', () => {
		expect(PLAZA_GESTURES.every(isPlazaGesture)).toBe(true);
		expect(PLAZA_PHRASES.every(isPlazaPhrase)).toBe(true);
		expect(isPlazaGesture('hello')).toBe(false);
		expect(isPlazaPhrase('wave')).toBe(false);
		expect(isPlazaGesture('constructor')).toBe(false);
	});
});

describe('plazaMessage', () => {
	it('reads each kind of moment the room passes on, with who made it', () => {
		const messages = [
			{ t: 'plaza', id: beto, kind: 'gesture', gesture: 'wave' },
			{ t: 'plaza', id: beto, kind: 'phrase', phrase: 'good_game' },
			{ t: 'plaza', id: beto, kind: 'kick', ball: [1.5, -2], dir: 90, power: 0.5 },
			{ t: 'plaza', id: beto, kind: 'hit', hits: 3, of: 12 },
			{ t: 'plaza', id: beto, kind: 'break', next: 1793551000000 },
		];
		for (const message of messages) expect(read(message)).toEqual(message);
	});

	it('keeps a gesture or a phrase it doesn’t know, for the client to ignore', () => {
		const message = { t: 'plaza', id: beto, kind: 'gesture', gesture: 'moonwalk' };
		expect(read(message)).toEqual(message);
	});

	it('ignores a kind it doesn’t know', () => {
		expect(read({ t: 'plaza', id: beto, kind: 'swing', seat: 2 })).toBeNull();
		expect(read({ t: 'plaza', id: beto, kind: 'constructor' })).toBeNull();
	});

	it('keeps only what the contract defines of each kind', () => {
		expect(read({ t: 'plaza', id: beto, kind: 'phrase', phrase: 'hello', text: 'Hi' })).toEqual({
			t: 'plaza',
			id: beto,
			kind: 'phrase',
			phrase: 'hello',
		});
	});

	it('refuses a moment off-shape, with the protocol’s failure', () => {
		const offShape = [
			{ t: 'plaza', kind: 'gesture', gesture: 'wave' },
			{ t: 'plaza', id: beto, gesture: 'wave' },
			{ t: 'plaza', id: beto, kind: 'gesture' },
			{ t: 'plaza', id: beto, kind: 'phrase', phrase: 3 },
			{ t: 'plaza', id: beto, kind: 'kick', ball: [1], dir: 0, power: 1 },
			{ t: 'plaza', id: beto, kind: 'kick', ball: [1, 2], power: 1 },
			{ t: 'plaza', id: beto, kind: 'hit', hits: 3 },
			{ t: 'plaza', id: beto, kind: 'break' },
		];
		for (const message of offShape) expect(() => read(message)).toThrow(ProtocolError);
	});
});

describe('toys', () => {
	it('reads the piñata, broken or not, and the ball’s last kick, with when it came', () => {
		const whole = { pinata: { hits: 2, of: 12 } };
		expect(toys(whole, 'toys')).toEqual(whole);
		const kicked = {
			pinata: { hits: 12, of: 12, next: 1793551000000 },
			kick: { ball: [1, 2], dir: 45, power: 0.3, at: 1793550999000 },
		};
		expect(toys(kicked, 'toys')).toEqual(kicked);
	});

	it('refuses toys off-shape', () => {
		const offShape = [
			{},
			{ pinata: { hits: 2 } },
			{ pinata: { hits: 2, of: 12 }, kick: { ball: [1, 2], dir: 45, power: 0.3 } },
		];
		for (const value of offShape) expect(() => toys(value, 'toys')).toThrow(ProtocolError);
	});
});

describe('MOMENT_ERROR_CODES', () => {
	it('are each a code of the room’s socket, which never ends the stay by itself with a cid', () => {
		for (const code of MOMENT_ERROR_CODES) expect(code in SOCKET_ERROR_CODES).toBe(true);
	});

	it('say when a gesture the shop sells isn’t the player’s', () => {
		expect(MOMENT_ERROR_CODES).toContain('locked_gesture');
	});
});
