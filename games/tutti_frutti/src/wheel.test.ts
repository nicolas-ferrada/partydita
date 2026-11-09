import { describe, expect, it } from 'vitest';
import {
	highlightAt,
	landedAt,
	WHEEL_LANDED_MS,
	WHEEL_PAUSES_MS,
	WHEEL_SPIN_MS,
	wheelOf,
} from './wheel';

const candidatesOf = (count: number) =>
	Array.from({ length: count }, (_, at) => ({ id: `player_${at + 1}` }));

/** Enough of the phase left for the whole spin and a beat on where it lands. */
const ROOM = WHEEL_SPIN_MS + WHEEL_LANDED_MS;

const NOW = 1_000_000;

describe('wheelOf', () => {
	it('takes the spin’s whole length from its pauses', () => {
		expect(WHEEL_SPIN_MS).toBe(WHEEL_PAUSES_MS.reduce((sum, pause) => sum + pause, 0));
	});

	it('spins with time left on the phase’s deadline for its whole spin and a beat', () => {
		const candidates = candidatesOf(3);
		const wheel = wheelOf({ candidates, drawn: 'player_2', deadline: NOW + ROOM, now: NOW });
		expect(wheel).toEqual({ landing: 1, spins: true });
	});

	it('holds still on the drawn one when the phase is too short to spin', () => {
		const candidates = candidatesOf(3);
		for (const left of [ROOM - 1, WHEEL_SPIN_MS, 0, -500]) {
			const wheel = wheelOf({ candidates, drawn: 'player_3', deadline: NOW + left, now: NOW });
			expect(wheel, String(left)).toEqual({ landing: 2, spins: false });
		}
	});

	it('holds still without a deadline, or before the server’s clock is known', () => {
		const candidates = candidatesOf(3);
		expect(wheelOf({ candidates, drawn: 'player_1', deadline: null, now: NOW }).spins).toBe(false);
		expect(wheelOf({ candidates, drawn: 'player_1', deadline: NOW + ROOM, now: null }).spins).toBe(
			false,
		);
	});

	it('holds still with fewer than two candidates', () => {
		const wheel = wheelOf({
			candidates: candidatesOf(1),
			drawn: 'player_1',
			deadline: NOW + ROOM * 2,
			now: NOW,
		});
		expect(wheel).toEqual({ landing: 0, spins: false });
	});

	it('holds still when the player asks for less motion', () => {
		const candidates = candidatesOf(4);
		const wheel = wheelOf({
			candidates,
			drawn: 'player_4',
			deadline: NOW + ROOM * 2,
			now: NOW,
			still: true,
		});
		expect(wheel).toEqual({ landing: 3, spins: false });
	});

	it('lands nowhere, still, when the drawn one isn’t among the candidates', () => {
		const candidates = candidatesOf(3);
		const wheel = wheelOf({ candidates, drawn: 'player_9', deadline: NOW + ROOM, now: NOW });
		expect(wheel).toEqual({ landing: null, spins: false });
		expect(highlightAt(wheel, candidates.length, 0)).toBeNull();
	});
});

describe('highlightAt', () => {
	it('always lands on the drawn one, one candidate further at each step', () => {
		for (let count = 2; count <= 12; count += 1) {
			const candidates = candidatesOf(count);
			for (let landing = 0; landing < count; landing += 1) {
				const wheel = wheelOf({
					candidates,
					drawn: `player_${landing + 1}`,
					deadline: NOW + ROOM,
					now: NOW,
				});
				const said = `${landing} of ${count}`;
				expect(highlightAt(wheel, count, WHEEL_PAUSES_MS.length), said).toBe(landing);
				for (let step = 1; step <= WHEEL_PAUSES_MS.length; step += 1) {
					const before = highlightAt(wheel, count, step - 1) ?? -1;
					expect(highlightAt(wheel, count, step), `${said}, step ${step}`).toBe(
						(before + 1) % count,
					);
				}
			}
		}
	});

	it('shows where it lands at once while it holds still', () => {
		const candidates = candidatesOf(5);
		const wheel = wheelOf({ candidates, drawn: 'player_4', deadline: NOW, now: NOW });
		expect(highlightAt(wheel, candidates.length, 0)).toBe(3);
	});
});

describe('landedAt', () => {
	it('lands with the spin’s last step, and has landed at once while it holds still', () => {
		const candidates = candidatesOf(3);
		const spinning = wheelOf({ candidates, drawn: 'player_1', deadline: NOW + ROOM, now: NOW });
		expect(landedAt(spinning, WHEEL_PAUSES_MS.length - 1)).toBe(false);
		expect(landedAt(spinning, WHEEL_PAUSES_MS.length)).toBe(true);
		const still = wheelOf({ candidates, drawn: 'player_1', deadline: NOW, now: NOW });
		expect(landedAt(still, 0)).toBe(true);
	});
});
