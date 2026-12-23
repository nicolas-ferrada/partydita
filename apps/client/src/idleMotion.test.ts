import { BREATH, SWAY, SWAY_RATE } from '@partydita/plaza/pose';
import { describe, expect, it } from 'vitest';
import { BREATH_LOOP, playIdle, SWAY_LOOP } from './idleMotion';

describe('the idle loops', () => {
	it('breathe as the plaza’s avatars do: half a breath each way, as deep', () => {
		expect(BREATH_LOOP.seconds).toBeCloseTo(Math.PI / BREATH.rate, 6);
		expect(BREATH_LOOP.frames).toEqual([
			{ transform: `scale(${1 + BREATH.across}, ${1 - BREATH.up})` },
			{ transform: `scale(${1 - BREATH.across}, ${1 + BREATH.up})` },
		]);
	});

	it('sway as the plaza’s avatars do: half a sway each way, as far', () => {
		expect(SWAY_LOOP.seconds).toBeCloseTo(Math.PI / SWAY_RATE, 6);
		expect(SWAY_LOOP.frames).toEqual([
			{ transform: `rotate(${-SWAY}rad)` },
			{ transform: `rotate(${SWAY}rad)` },
		]);
	});
});

describe('playIdle', () => {
	/** An element that records what it's asked to play, and whether that was stopped. */
	const element = () => {
		const played: { frames: Keyframe[]; options: KeyframeAnimationOptions; stopped: boolean }[] =
			[];
		const animate = (frames: Keyframe[], options: KeyframeAnimationOptions) => {
			const motion = { frames, options, stopped: false };
			played.push(motion);
			return { cancel: () => (motion.stopped = true) };
		};
		return { played, target: { animate } as unknown as HTMLElement };
	};

	it('plays a loop to and fro for as long as the element is there', () => {
		const { played, target } = element();
		const stop = playIdle(target, BREATH_LOOP, false);
		expect(played).toEqual([
			{
				frames: BREATH_LOOP.frames,
				options: {
					duration: BREATH_LOOP.seconds * 1000,
					iterations: Infinity,
					direction: 'alternate',
					easing: 'ease-in-out',
				},
				stopped: false,
			},
		]);
		stop?.();
		expect(played[0]?.stopped).toBe(true);
	});

	it('holds still with less motion', () => {
		const { played, target } = element();
		expect(playIdle(target, SWAY_LOOP, true)).toBeUndefined();
		expect(played).toEqual([]);
	});
});
