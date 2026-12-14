import { describe, expect, it } from 'vitest';
import { beatMsOf, bpmOf, followBeat, jingleRateOf, type BeatAt } from './beat';

const START = 50_000;

/** A follower, and what it played. */
function follow() {
	const played: string[] = [];
	const at = followBeat({
		beat: () => played.push('beat'),
		jingle: (rate) => played.push(`jingle ×${rate}`),
	});
	return { at, played };
}

/** The stage in `moment` of block `block` at `speed`, started at `startsAt`. */
const stage = (moment: BeatAt['moment'], speed = 10, block = 1, startsAt = START): BeatAt => ({
	view: { block, startsAt, speed },
	moment,
});

/** Every frame from `from` to `to`, 60 a second, in `moment`. */
function framesThrough(
	at: (shown: BeatAt, now: number) => void,
	shown: BeatAt,
	from: number,
	to: number,
) {
	for (let frame = 0; from + (frame * 1000) / 60 < to; frame += 1) {
		at(shown, from + (frame * 1000) / 60);
	}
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

describe('followBeat', () => {
	it('beats at the block’s tempo on the server’s clock, from its start', () => {
		for (const speed of [10, 20]) {
			const { at, played } = follow();
			framesThrough(at, stage('play', speed), START, START + 4000);
			// One on each beat that starts within the 4 s: 6 at ×1.0, 12 at ×2.0.
			expect(played).toHaveLength(speed === 10 ? 6 : 12);
		}
	});

	it('beats through the orders and payoffs too, and not past the block', () => {
		const { at, played } = follow();
		const every = beatMsOf(10);
		at(stage('order'), START);
		at(stage('payoff'), START + every);
		at(stage('after'), START + 2 * every);
		expect(played).toEqual(['beat', 'beat']);
	});

	it('plays the jingle once as each block’s countdown shows, at its speed', () => {
		const { at, played } = follow();
		framesThrough(at, stage('before', 10, 1), START - 3000, START);
		framesThrough(at, stage('before', 15, 2, START + 10_000), START + 9_000, START + 10_000);
		framesThrough(at, stage('before', 20, 3, START + 20_000), START + 19_500, START + 20_000);
		expect(played).toEqual(['jingle ×1', 'jingle ×1.5', 'jingle ×2']);
	});

	it('lets a beat go that a frame finds too late, rather than play it off the beat', () => {
		const { at, played } = follow();
		const every = beatMsOf(10);
		at(stage('play'), START + every / 2);
		at(stage('play'), START + every + every / 2);
		expect(played).toEqual([]);
		at(stage('play'), START + 2 * every + 5);
		expect(played).toEqual(['beat']);
	});

	it('starts over with each block, on its own start', () => {
		const { at, played } = follow();
		at(stage('payoff', 10, 1), START);
		at(stage('order', 20, 2, START + 1000), START + 1000);
		expect(played).toEqual(['beat', 'beat']);
	});
});
