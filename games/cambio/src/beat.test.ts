import { describe, expect, it } from 'vitest';
import {
	BEAT_LATE_MS,
	beatMsOf,
	beatsLeft,
	bpmOf,
	followBeat,
	FUSE_BEATS,
	fuseLit,
	fuseRateOf,
	fuseTicks,
	jingleRateOf,
	SHORT_PLAY_MS,
	type BeatAt,
} from './beat';
import { momentAt, playEndOf, playStartOf } from './block';
import { msOf, schedule, type MicrogameId, type Slot } from './sim';

const START = 50_000;

/** A follower, and what it played. */
function follow() {
	const played: string[] = [];
	const at = followBeat({
		beat: () => played.push('beat'),
		fuse: (left) => played.push(`fuse ${left}`),
		hit: () => played.push('hit'),
		jingle: (rate) => played.push(`jingle ×${rate}`),
	});
	return { at, played };
}

/** A block of `list` at `speed`, started at `startsAt`: its slots, and the stage at any time. */
function blockOf(list: readonly MicrogameId[], speed = 10, block = 1, startsAt = START) {
	const slots = schedule(list, 1, speed);
	const view = { block, startsAt, speed };
	const stage = (now: number): BeatAt => {
		const moment = momentAt(slots, startsAt, now);
		return { view, moment, slot: 'i' in moment ? (slots[moment.i] ?? null) : null };
	};
	return { slots, view, stage };
}

/** Every frame from `from` to `to`, 60 a second, as the stage shows it then. */
function framesThrough(
	at: (shown: BeatAt, now: number) => void,
	stage: (now: number) => BeatAt,
	from: number,
	to: number,
) {
	for (let frame = 0; from + (frame * 1000) / 60 < to; frame += 1) {
		const now = from + (frame * 1000) / 60;
		at(stage(now), now);
	}
}

/** Every time something played, as a frame on time plays it: exactly on its moment. */
function times(
	slots: readonly Slot[],
	startsAt: number,
	speed: number,
): { readonly at: number; readonly what: string }[] {
	const heard: { at: number; what: string }[] = [];
	const played: string[] = [];
	const follower = followBeat({
		beat: () => played.push('beat'),
		fuse: (left) => played.push(`fuse ${left}`),
		hit: () => played.push('hit'),
		jingle: () => played.push('jingle'),
	});
	const end = startsAt + msOf(slots[slots.length - 1]?.end ?? 0);
	for (let now = startsAt; now < end; now += 1) {
		const moment = momentAt(slots, startsAt, now);
		const slot = 'i' in moment ? (slots[moment.i] ?? null) : null;
		const before = played.length;
		follower({ view: { block: 1, startsAt, speed }, moment, slot }, now);
		for (const what of played.slice(before)) heard.push({ at: now, what });
	}
	return heard;
}

describe('the beat’s tempo', () => {
	it('follows the view’s speed: twice as fast at ×2.0 as at ×1.0', () => {
		expect(bpmOf(20)).toBe(2 * bpmOf(10));
		expect(beatMsOf(20)).toBeCloseTo(beatMsOf(10) / 2);
		expect(bpmOf(15)).toBeCloseTo(1.5 * bpmOf(10));
		for (let speed = 10; speed < 20; speed += 1) {
			expect(bpmOf(speed + 1)).toBeGreaterThan(bpmOf(speed));
		}
	});

	it('plays the jingle higher as the speed rises: as it is at ×1.0, an octave up at ×2.0', () => {
		expect(jingleRateOf(10)).toBe(1);
		expect(jingleRateOf(20)).toBe(2);
		expect(jingleRateOf(13)).toBeGreaterThan(jingleRateOf(12));
	});
});

describe('the fuse', () => {
	it('burns in the last three beats before the change, and not before them or after it', () => {
		const change = 10_000;
		for (const speed of [10, 15, 20]) {
			const every = beatMsOf(speed);
			expect(fuseLit(change, speed, change - FUSE_BEATS * every - 1)).toBe(false);
			expect(fuseLit(change, speed, change - FUSE_BEATS * every)).toBe(true);
			expect(fuseLit(change, speed, change - 1)).toBe(true);
			expect(fuseLit(change, speed, change)).toBe(false);
		}
	});

	it('counts the beats left back from the change, its own the last', () => {
		const every = beatMsOf(10);
		expect(beatsLeft(10_000, 10, 10_000 - 3 * every)).toBe(3);
		expect(beatsLeft(10_000, 10, 10_000 - 2.5 * every)).toBe(3);
		expect(beatsLeft(10_000, 10, 10_000 - every)).toBe(1);
		expect(beatsLeft(10_000, 10, 10_000)).toBe(0);
		expect(beatsLeft(10_000, 10, 10_200)).toBe(0);
	});

	it('ticks rising as it burns down, each tick higher than the one before', () => {
		expect(fuseRateOf(3)).toBe(1);
		expect(fuseRateOf(2)).toBeGreaterThan(fuseRateOf(3));
		expect(fuseRateOf(1)).toBeGreaterThan(fuseRateOf(2));
		expect(fuseRateOf(1)).toBeLessThan(2);
	});

	it('only burns, ticking no louder, where a microgame plays about 2.5 s or less', () => {
		expect(fuseTicks(SHORT_PLAY_MS)).toBe(false);
		expect(fuseTicks(SHORT_PLAY_MS + 100)).toBe(true);
		// A 4 s microgame's play: ticks up to ×1.5, only burns from ×1.6.
		const playOf = (speed: number): number => {
			const [slot] = schedule(['infla'], 1, speed);
			return slot === undefined ? 0 : msOf(slot.play + slot.ticks) - msOf(slot.play);
		};
		expect(fuseTicks(playOf(10))).toBe(true);
		expect(fuseTicks(playOf(15))).toBe(true);
		expect(fuseTicks(playOf(16))).toBe(false);
		expect(fuseTicks(playOf(20))).toBe(false);
	});
});

describe('followBeat', () => {
	it('lands each change on a beat, its hit as its play ends', () => {
		for (const speed of [10, 13, 20]) {
			const { slots } = blockOf(['infla', 'tronco', 'apila'], speed);
			const heard = times(slots, START, speed);
			const hits = heard.filter(({ what }) => what === 'hit').map(({ at }) => at);
			expect(hits).toEqual(slots.map((slot) => Math.ceil(playEndOf(slot, START))));
		}
	});

	it('beats evenly up to each change, the last three as the fuse, rising to it', () => {
		const { slots } = blockOf(['infla', 'tronco'], 10);
		const heard = times(slots, START, 10);
		const every = beatMsOf(10);
		for (const slot of slots) {
			const change = playEndOf(slot, START);
			const from = START + msOf(slot.at);
			const mine = heard.filter(({ at }) => at >= from && at <= change);
			// Each one a whole number of beats before the change.
			for (const { at } of mine) {
				const beats = (change - at) / every;
				expect(Math.abs(beats - Math.round(beats))).toBeLessThan(1 / every + 1e-6);
			}
			expect(mine.slice(-4).map(({ what }) => what)).toEqual(['fuse 3', 'fuse 2', 'fuse 1', 'hit']);
			expect(mine.slice(0, -4).every(({ what }) => what === 'beat')).toBe(true);
		}
	});

	it('plays a 4 s microgame’s first beat as its play starts, 6 beats before its change', () => {
		const { slots } = blockOf(['infla', 'cuerda'], 10);
		const heard = times(slots, START, 10);
		for (const slot of slots) {
			const from = START + msOf(slot.at);
			const change = playEndOf(slot, START);
			const mine = heard.filter(({ at }) => at >= from && at <= change);
			expect(mine).toHaveLength(7);
			expect(mine[0]?.at).toBe(Math.ceil(playStartOf(slot, START)));
		}
	});

	it('rests from each change to the next microgame’s first beat, in its payoff and order', () => {
		const { slots } = blockOf(['infla', 'cuerda'], 10);
		const [first, second] = slots;
		if (first === undefined || second === undefined) throw new Error('Two microgames.');
		const heard = times(slots, START, 10);
		const change = playEndOf(first, START);
		const between = heard.filter(({ at }) => at > change && at < playStartOf(second, START));
		expect(between).toEqual([]);
	});

	it('only beats in place of the fuse where the play is short, still hitting the change', () => {
		const { slots } = blockOf(['infla'], 20);
		const heard = times(slots, START, 20).map(({ what }) => what);
		expect(heard.filter((what) => what.startsWith('fuse'))).toEqual([]);
		expect(heard.at(-1)).toBe('hit');
		expect(heard.slice(0, -1).every((what) => what === 'beat')).toBe(true);
	});

	it('plays the jingle once as each block’s countdown shows, at its speed', () => {
		const { at, played } = follow();
		const one = blockOf(['infla'], 10, 1);
		const two = blockOf(['infla'], 15, 2, START + 10_000);
		const three = blockOf(['infla'], 20, 3, START + 20_000);
		framesThrough(at, one.stage, START - 3000, START);
		framesThrough(at, two.stage, START + 9_000, START + 10_000);
		framesThrough(at, three.stage, START + 19_500, START + 20_000);
		expect(played).toEqual(['jingle ×1', 'jingle ×1.5', 'jingle ×2']);
	});

	it('beats on the server’s clock, the same frames or not', () => {
		const { slots, stage } = blockOf(['infla', 'carril'], 10);
		const { at, played } = follow();
		framesThrough(at, stage, START, START + msOf(slots[1]?.end ?? 0));
		const exact = times(slots, START, 10).map(({ what }) => what);
		expect(played).toEqual(exact);
	});

	it('lets a beat go that a frame finds too late, rather than play it off the beat', () => {
		const { slots, stage } = blockOf(['infla'], 10);
		const [slot] = slots;
		if (slot === undefined) throw new Error('A microgame.');
		const change = playEndOf(slot, START);
		const every = beatMsOf(10);
		const { at, played } = follow();
		at(stage(change - 5 * every + BEAT_LATE_MS), change - 5 * every + BEAT_LATE_MS);
		at(stage(change + BEAT_LATE_MS + 10), change + BEAT_LATE_MS + 10);
		expect(played).toEqual([]);
		at(stage(change - 4 * every + 5), change - 4 * every + 5);
		expect(played).toEqual(['beat']);
	});

	it('plays nothing past the block, nor before it but the jingle', () => {
		const { slots, stage } = blockOf(['infla'], 10);
		const { at, played } = follow();
		const end = START + msOf(slots[0]?.end ?? 0);
		framesThrough(at, stage, end, end + 3000);
		expect(played).toEqual([]);
	});

	it('starts over with each block, on its own schedule', () => {
		const { at, played } = follow();
		const one = blockOf(['infla'], 10, 1);
		const two = blockOf(['infla'], 20, 2, START + 10_000);
		const [first] = one.slots;
		const [second] = two.slots;
		if (first === undefined || second === undefined) throw new Error('A microgame each.');
		const change = playEndOf(first, START);
		at(one.stage(change), change);
		const start = playStartOf(second, START + 10_000);
		at(two.stage(start), start);
		expect(played).toEqual(['hit', 'beat']);
	});
});
