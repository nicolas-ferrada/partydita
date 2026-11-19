import { GESTURE_SECONDS } from '@partydita/plaza/gestures';
import { describe, expect, it } from 'vitest';
import { nextPlay, playAge } from './previewGesture';

const SECOND = 1000;

describe('nextPlay', () => {
	it('plays nothing until a gesture is asked', () => {
		expect(nextPlay(null, null, 0, 0)).toBeNull();
	});

	it('plays a gesture asked from when it was asked', () => {
		expect(nextPlay(null, 'wave', 1, 5 * SECOND)).toEqual({
			gesture: 'wave',
			key: 1,
			since: 5 * SECOND,
		});
	});

	it('goes on as it was while the same gesture is asked with the same key', () => {
		const wave = nextPlay(null, 'wave', 1, 0);
		expect(nextPlay(wave, 'wave', 1, SECOND)).toBe(wave);
		expect(playAge(nextPlay(wave, 'wave', 1, SECOND), SECOND)).toBe(1);
	});

	it('plays the same gesture over from the start when asked again with a new key', () => {
		const wave = nextPlay(null, 'wave', 1, 0);
		const again = nextPlay(wave, 'wave', 2, SECOND);
		expect(again).toEqual({ gesture: 'wave', key: 2, since: SECOND });
		expect(playAge(again, SECOND)).toBe(0);
	});

	it('plays another gesture asked mid-play from its start', () => {
		const wave = nextPlay(null, 'wave', 1, 0);
		const dance = nextPlay(wave, 'dance', 1, SECOND);
		expect(dance).toEqual({ gesture: 'dance', key: 1, since: SECOND });
		expect(playAge(dance, 1.5 * SECOND)).toBe(0.5);
	});

	it('replays a gesture that had ended, asked again', () => {
		const cheer = nextPlay(null, 'cheer', 1, 0);
		expect(playAge(cheer, 10 * SECOND)).toBeNull();
		expect(playAge(nextPlay(cheer, 'cheer', 2, 10 * SECOND), 10 * SECOND)).toBe(0);
	});

	it('leaves the gesture under way to end when none is asked', () => {
		const bow = nextPlay(null, 'bow', 1, 0);
		expect(nextPlay(bow, null, 1, SECOND)).toBe(bow);
		expect(nextPlay(bow, null, 2, SECOND)).toBe(bow);
	});
});

describe('playAge', () => {
	it('is how far in the gesture is, for its time, then over', () => {
		const clap = nextPlay(null, 'clap', 1, 2 * SECOND);
		expect(playAge(clap, 2 * SECOND)).toBe(0);
		expect(playAge(clap, 3 * SECOND)).toBe(1);
		expect(playAge(clap, 2 * SECOND + GESTURE_SECONDS * SECOND - 1)).toBeCloseTo(
			GESTURE_SECONDS,
			2,
		);
		expect(playAge(clap, 2 * SECOND + GESTURE_SECONDS * SECOND)).toBeNull();
		expect(playAge(null, 0)).toBeNull();
	});

	it('is at its start on a clock read a hair before it was asked', () => {
		expect(playAge(nextPlay(null, 'laugh', 1, SECOND), SECOND - 1)).toBe(0);
	});
});
