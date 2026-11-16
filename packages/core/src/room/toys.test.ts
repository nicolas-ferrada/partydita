import type { PlazaMessage, ServerMessage, Toys, Welcome } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { toysAfter } from './toys';

const SOL = 'p-c71d2a90';
const NOW = 1_793_551_000_000;
const TOYS: Toys = {
	pinata: { hits: 3, of: 12 },
	kick: { ball: [1, 2], dir: 90, power: 0.5, at: NOW - 4_000 },
};

const welcome = (toys?: Toys) => ({ t: 'welcome', toys }) as unknown as Welcome;
/** A plaza message without its type and who made it, for each kind. */
type MomentOf<M> = M extends PlazaMessage ? Omit<M, 't' | 'id'> : never;

/** A moment from Sol, as the room passes it on. */
const plaza = (moment: MomentOf<PlazaMessage>) =>
	({ t: 'plaza', id: SOL, ...moment }) as PlazaMessage;

describe('toysAfter', () => {
	it('takes a welcome’s toys whole, and none from one without them, as the audience’s', () => {
		expect(toysAfter(null, welcome(TOYS), NOW)).toEqual(TOYS);
		expect(toysAfter(TOYS, welcome(), NOW)).toBeNull();
	});

	it('keeps a kick as the ball’s last, from when it came on the server’s clock', () => {
		const kick = plaza({ kind: 'kick', ball: [4, -1], dir: 180, power: 1 });
		expect(toysAfter(TOYS, kick, NOW)).toEqual({
			pinata: TOYS.pinata,
			kick: { ball: [4, -1], dir: 180, power: 1, at: NOW },
		});
	});

	it('takes the piñata’s count from each hit, as the room has it', () => {
		const broken: Toys = { pinata: { hits: 12, of: 12, next: NOW } };
		expect(toysAfter(broken, plaza({ kind: 'hit', hits: 1, of: 10 }), NOW)).toEqual({
			pinata: { hits: 1, of: 10 },
		});
	});

	it('leaves the piñata broken until its next, all its hits taken', () => {
		expect(toysAfter(TOYS, plaza({ kind: 'break', next: NOW + 60_000 }), NOW)).toEqual({
			...TOYS,
			pinata: { hits: 12, of: 12, next: NOW + 60_000 },
		});
	});

	it('changes nothing for a gesture, a phrase or any other message', () => {
		const others: ServerMessage[] = [
			plaza({ kind: 'gesture', gesture: 'wave' }),
			plaza({ kind: 'phrase', phrase: 'hello' }),
			{ t: 'presence', online: [SOL] },
		];
		for (const message of others) expect(toysAfter(TOYS, message, NOW)).toBe(TOYS);
	});

	it('makes none up before a welcome brought them, nor plays a kick with no clock', () => {
		expect(toysAfter(null, plaza({ kind: 'hit', hits: 1, of: 12 }), NOW)).toBeNull();
		const kick = plaza({ kind: 'kick', ball: [0, 0], dir: 0, power: 1 });
		expect(toysAfter(TOYS, kick, null)).toBe(TOYS);
	});
});
