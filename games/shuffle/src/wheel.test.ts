import type { ServerClock, Timers } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import {
	elapsedSince,
	FLIP_PAUSES_MS,
	FLIPS,
	flipsAt,
	flipSound,
	LANDING_POP,
	landedAt,
	nextFlipIn,
	roomToPop,
	shownAt,
	SPIN_MS,
	turnAt,
	turnFrames,
	turnWheel,
	wheelOf,
	type Wheel,
} from './wheel';

/** When each flip comes, from the spin: the pauses added up. */
const FLIP_AT = FLIP_PAUSES_MS.map((_, at) =>
	FLIP_PAUSES_MS.slice(0, at + 1).reduce((sum: number, pause) => sum + pause, 0),
);

/** A wheel of `count` games, landing on the one at `pick`. */
const wheelWith = (count: number, pick: number): Wheel => ({
	games: Array.from({ length: count }, (_, at) => `game_${at}`),
	pick,
});

describe('the wheel’s games', () => {
	it('are the games that can come up, in the wheel’s order, landing on the pick', () => {
		expect(wheelOf(['impostor', 'rate', 'quiz'], 'rate')).toEqual({
			games: ['impostor', 'rate', 'quiz'],
			pick: 1,
		});
	});

	it('take the pick after them where they don’t list it', () => {
		expect(wheelOf(['impostor', 'rate'], 'quiz')).toEqual({
			games: ['impostor', 'rate', 'quiz'],
			pick: 2,
		});
		expect(wheelOf([], 'quiz')).toEqual({ games: ['quiz'], pick: 0 });
	});
});

describe('the flips', () => {
	it('take the production client’s pauses, slower and slower, landing 1395 ms after the spin', () => {
		expect(FLIP_PAUSES_MS).toEqual([70, 75, 85, 95, 110, 130, 155, 185, 220, 270]);
		expect(FLIPS).toBe(10);
		expect(SPIN_MS).toBe(1_395);
		expect(FLIP_AT.at(-1)).toBe(SPIN_MS);
	});

	it('come at each pause’s end, from the spin on the server’s clock', () => {
		expect(flipsAt(-50)).toBe(0);
		expect(flipsAt(0)).toBe(0);
		FLIP_AT.forEach((at, before) => {
			expect(flipsAt(at - 1), `${at - 1} ms`).toBe(before);
			expect(flipsAt(at), `${at} ms`).toBe(before + 1);
		});
		expect(flipsAt(SPIN_MS + 10_000)).toBe(FLIPS);
	});

	it('have all landed where the time isn’t known', () => {
		expect(flipsAt(null)).toBe(FLIPS);
		expect(elapsedSince(1_000, null)).toBeNull();
		expect(elapsedSince(1_000, 1_250)).toBe(250);
	});

	it('land with the last', () => {
		for (let flips = 0; flips < FLIPS; flips += 1)
			expect(landedAt(flips), String(flips)).toBe(false);
		expect(landedAt(FLIPS)).toBe(true);
	});

	it('say how long until the next, and nothing once it landed', () => {
		expect(nextFlipIn(-50)).toBe(120);
		expect(nextFlipIn(0)).toBe(70);
		expect(nextFlipIn(69)).toBe(1);
		expect(nextFlipIn(70)).toBe(75);
		FLIP_AT.slice(0, -1).forEach((at, before) => {
			expect(nextFlipIn(at), `${at} ms`).toBe(FLIP_PAUSES_MS[before + 1]);
		});
		expect(nextFlipIn(SPIN_MS - 1)).toBe(1);
		expect(nextFlipIn(SPIN_MS)).toBeNull();
		expect(nextFlipIn(SPIN_MS + 500)).toBeNull();
	});
});

describe('the name shown', () => {
	it('walks forward through the wheel as the production client’s, landing on the pick', () => {
		const wheel = wheelWith(7, 3);
		const shown = [0, 1, 6, 7, 9, 10].map((flips) => shownAt(wheel, flips));
		expect(shown).toEqual([0, 1, 6, 0, 2, 3]);
	});

	it('lands on the pick for every place in the wheel, a game a flip', () => {
		for (let count = 1; count <= 8; count += 1) {
			for (let pick = 0; pick < count; pick += 1) {
				const wheel = wheelWith(count, pick);
				expect(shownAt(wheel, FLIPS), `${pick} of ${count}`).toBe(pick);
				for (let flips = 0; flips < FLIPS; flips += 1) {
					const now = shownAt(wheel, flips);
					expect(now, `${pick} of ${count}, flip ${flips}`).toBeGreaterThanOrEqual(0);
					expect(shownAt(wheel, flips + 1), `${pick} of ${count}, flip ${flips}`).toBe(
						(now + 1) % count,
					);
				}
			}
		}
	});

	it('is the pick from the start with less motion', () => {
		const wheel = wheelWith(7, 4);
		for (let flips = 0; flips <= FLIPS; flips += 1) expect(shownAt(wheel, flips, true)).toBe(4);
	});
});

describe('the wheel’s turn', () => {
	/** The slice under the pointer, its turn read back. */
	const underPointer = (wheel: Wheel, turn: number): number => {
		const count = wheel.games.length;
		const slices = Math.round(turn / (360 / count));
		return ((slices % count) + count) % count;
	};

	it('has the game shown under the pointer at every flip, and the pick’s once it landed', () => {
		for (let count = 1; count <= 8; count += 1) {
			for (let pick = 0; pick < count; pick += 1) {
				const wheel = wheelWith(count, pick);
				for (let flips = 0; flips <= FLIPS; flips += 1) {
					expect(underPointer(wheel, turnAt(wheel, flips)), `${pick} of ${count}, ${flips}`).toBe(
						shownAt(wheel, flips),
					);
				}
			}
		}
	});

	it('turns a slice clockwise a flip', () => {
		const wheel = wheelWith(5, 2);
		for (let flips = 0; flips < FLIPS; flips += 1)
			expect(turnAt(wheel, flips + 1) - turnAt(wheel, flips)).toBeCloseTo(72);
	});

	it('runs from the spin to the landing, a frame at each flip', () => {
		const wheel = wheelWith(7, 3);
		const frames = turnFrames(wheel);
		expect(frames).toHaveLength(FLIPS + 1);
		expect(frames[0]).toEqual({ transform: `rotate(${turnAt(wheel, 0)}deg)`, offset: 0 });
		FLIP_AT.forEach((at, before) => {
			expect(frames[before + 1]).toEqual({
				transform: `rotate(${turnAt(wheel, before + 1)}deg)`,
				offset: at / SPIN_MS,
			});
		});
		expect(frames.at(-1)?.offset).toBe(1);
	});
});

describe('a flip’s sound', () => {
	it('pops softly, and sounds the reveal as the wheel lands', () => {
		expect(flipSound(0, 1, false)).toBe('pop');
		expect(flipSound(8, 9, false)).toBe('pop');
		expect(flipSound(9, 10, false)).toBe('reveal');
	});

	it('pops once for several flips at once, and lands with the reveal alone', () => {
		expect(flipSound(2, 6, false)).toBe('pop');
		expect(flipSound(3, 10, false)).toBe('reveal');
	});

	it('doesn’t pop with less motion, and still sounds the landing', () => {
		expect(flipSound(0, 1, true)).toBeNull();
		expect(flipSound(2, 6, true)).toBeNull();
		expect(flipSound(9, 10, true)).toBe('reveal');
	});

	it('is nothing without a flip', () => {
		expect(flipSound(4, 4, false)).toBeNull();
		expect(flipSound(10, 10, false)).toBeNull();
	});
});

describe('the room a card leaves for its beat', () => {
	it('is what its beat grows on each side, so that at the peak it fills its place', () => {
		for (const to of [LANDING_POP, 1.1, 1.3, 2]) {
			const room = roomToPop(to);
			expect((1 - 2 * room) * to, String(to)).toBeCloseTo(1, 12);
		}
	});

	it('is none for a card that doesn’t grow', () => {
		expect(roomToPop(1)).toBe(0);
	});
});

describe('the wheel turning on a screen', () => {
	const SPIN_AT = 50_000;

	/** The server's clock, which the test moves on, and the page's timers, which run on it. */
	function fakeTime(start: number) {
		let now = start;
		let next = 1;
		const due = new Map<number, { at: number; run: () => void }>();
		const clock: ServerClock = { now: () => now };
		const timers: Timers = {
			setTimeout(run, ms) {
				const id = next++;
				due.set(id, { at: now + ms, run });
				return id;
			},
			clearTimeout(id) {
				due.delete(id);
			},
		};
		/** Moves the clock on by `ms`, running each timer as it comes due. */
		const pass = (ms: number): void => {
			const end = now + ms;
			for (;;) {
				const [id, first] = [...due].sort(([, a], [, b]) => a.at - b.at)[0] ?? [];
				if (id === undefined || !first || first.at > end) break;
				due.delete(id);
				now = Math.max(now, first.at);
				first.run();
			}
			now = end;
		};
		/** Moves the clock without running anything, as a page that was busy. */
		const jump = (ms: number): void => {
			now += ms;
		};
		return { clock, timers, pass, jump, pending: () => due.size };
	}

	/** Turns the wheel from `from` flips, the clock at `elapsed` ms after the spin, noting its sounds. */
	function turnFrom(from: number, elapsed: number, still = false) {
		const time = fakeTime(SPIN_AT + elapsed);
		const flips: [number, number][] = [];
		const sounds: string[] = [];
		const stop = turnWheel({
			from,
			spinAt: SPIN_AT,
			clock: time.clock,
			timers: time.timers,
			onflip(before, after) {
				flips.push([before, after]);
				const sound = flipSound(before, after, still);
				if (sound) sounds.push(sound);
			},
		});
		return { ...time, flips, sounds, stop };
	}

	it('flips at each pause’s end from the spin, popping, and lands with the reveal', () => {
		const wheel = turnFrom(0, 0);
		wheel.pass(SPIN_MS + 1_000);
		expect(wheel.flips).toEqual(FLIP_AT.map((_, at) => [at, at + 1]));
		expect(wheel.sounds).toEqual([...Array<string>(FLIPS - 1).fill('pop'), 'reveal']);
		expect(wheel.pending()).toBe(0);
	});

	it('is silent where it comes in after the landing: nothing turns', () => {
		const wheel = turnFrom(flipsAt(SPIN_MS + 200), SPIN_MS + 200);
		wheel.pass(5_000);
		expect(wheel.flips).toEqual([]);
		expect(wheel.sounds).toEqual([]);
		expect(wheel.pending()).toBe(0);
	});

	it('turns from where it is as it comes in mid-spin', () => {
		const wheel = turnFrom(flipsAt(600), 600);
		wheel.pass(SPIN_MS);
		expect(wheel.flips).toEqual([
			[6, 7],
			[7, 8],
			[8, 9],
			[9, 10],
		]);
		expect(wheel.sounds).toEqual(['pop', 'pop', 'pop', 'reveal']);
	});

	it('doesn’t pop with less motion, and lands with the reveal at its moment', () => {
		const wheel = turnFrom(0, 0, true);
		wheel.pass(SPIN_MS - 1);
		expect(wheel.sounds).toEqual([]);
		wheel.pass(1);
		expect(wheel.sounds).toEqual(['reveal']);
	});

	it('catches up at once on a screen behind the clock', () => {
		const wheel = turnFrom(2, 400);
		expect(wheel.flips).toEqual([[2, 4]]);
		expect(wheel.sounds).toEqual(['pop']);
	});

	it('pops once for the flips a busy page missed', () => {
		const wheel = turnFrom(0, 0);
		wheel.pass(100);
		expect(wheel.flips).toEqual([[0, 1]]);
		wheel.jump(500);
		wheel.pass(0);
		expect(wheel.flips[1]).toEqual([1, 6]);
		expect(wheel.sounds).toEqual(['pop', 'pop']);
	});

	it('stops when told', () => {
		const wheel = turnFrom(0, 0);
		wheel.pass(200);
		wheel.stop();
		expect(wheel.pending()).toBe(0);
		wheel.pass(SPIN_MS);
		expect(wheel.flips).toEqual([
			[0, 1],
			[1, 2],
		]);
	});
});
