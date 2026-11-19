import { describe, expect, it } from 'vitest';
import { GESTURE_SECONDS } from './avatars/gestures';
import type { FrameScheduler } from './loop';
import { createPreviewPlayer, type Clock, type GestureFrame } from './previewPlay';

/** The screen's refreshes and the page's clock, run when the test says so. */
function fakePage() {
	let time = 1000;
	let id = 0;
	const frames = new Map<number, (now: number) => void>();
	const timers = new Map<number, { at: number; callback: () => void }>();
	const scheduler: FrameScheduler = {
		request(callback) {
			frames.set(++id, callback);
			return id;
		},
		cancel(cancelled) {
			frames.delete(cancelled);
		},
	};
	const clock: Clock = {
		now: () => time,
		after(ms, callback) {
			const timer = ++id;
			timers.set(timer, { at: time + ms, callback });
			return () => timers.delete(timer);
		},
	};
	/** Moves the clock on `ms`, refreshing the screen every `every` ms meanwhile. */
	const pass = (ms: number, every = 1000 / 60): void => {
		const end = time + ms;
		while (time < end) {
			time = Math.min(end, time + every);
			for (const [key, timer] of timers) {
				if (timer.at > time) continue;
				timers.delete(key);
				timer.callback();
			}
			const due = [...frames.values()];
			frames.clear();
			for (const callback of due) callback(time);
		}
	};
	return { scheduler, clock, pass, waiting: () => frames.size + timers.size };
}

function playerOn() {
	const page = fakePage();
	const drawn: (GestureFrame | null)[] = [];
	const player = createPreviewPlayer((frame) => drawn.push(frame), page.scheduler, page.clock);
	return { ...page, drawn, player };
}

describe('createPreviewPlayer', () => {
	it('draws nothing and asks for no frame while no gesture plays', () => {
		const { pass, drawn, waiting } = playerOn();
		pass(5000);
		expect(drawn).toEqual([]);
		expect(waiting()).toBe(0);
	});

	it('draws the gesture on every refresh for its time, then once still, then nothing', () => {
		const { player, pass, drawn, waiting } = playerOn();
		player.play('wave', 0, false);
		pass(GESTURE_SECONDS * 1000 + 500);
		const played = drawn.filter((frame) => frame !== null);
		expect(played.length).toBeGreaterThan(GESTURE_SECONDS * 60 - 3);
		expect(played.length).toBeLessThanOrEqual(GESTURE_SECONDS * 60 + 1);
		expect(played.every((frame) => frame.gesture === 'wave' && !frame.still)).toBe(true);
		const ages = played.map((frame) => frame.age);
		expect(ages).toEqual([...ages].sort((a, b) => a - b));
		expect(Math.max(...ages)).toBeLessThan(GESTURE_SECONDS);
		expect(drawn.at(-1)).toBeNull();
		expect(drawn.filter((frame) => frame === null)).toHaveLength(1);
		expect(waiting()).toBe(0);
		expect(player.now()).toBeNull();
	});

	it('starts the same gesture over when asked again', () => {
		const { player, pass, drawn } = playerOn();
		player.play('cheer', 0, false);
		pass(1000);
		player.play('cheer', 0, false);
		pass(100);
		expect(drawn.at(-1)?.age).toBeLessThan(0.2);
		pass(GESTURE_SECONDS * 1000 - 300);
		expect(drawn.at(-1)).not.toBeNull();
		pass(500);
		expect(drawn.at(-1)).toBeNull();
	});

	it('takes over with another gesture mid-play', () => {
		const { player, pass, drawn } = playerOn();
		player.play('wave', 0, false);
		pass(1000);
		player.play('dance', 0, false);
		pass(100);
		expect(drawn.at(-1)).toMatchObject({ gesture: 'dance' });
		expect(drawn.at(-1)?.age).toBeLessThan(0.2);
		expect(drawn).not.toContain(null);
	});

	it('plays from partway in, as a preview that came while it played', () => {
		const { player, pass, drawn } = playerOn();
		player.play('clap', 2, false);
		pass(100);
		expect(drawn[0]?.age).toBeGreaterThanOrEqual(2);
		pass(500);
		expect(drawn.at(-1)).toBeNull();
		expect(drawn.filter((frame) => frame !== null).length).toBeLessThan(30);
	});

	it('plays nothing already over', () => {
		const { player, pass, drawn, waiting } = playerOn();
		player.play('clap', GESTURE_SECONDS, false);
		player.play('clap', GESTURE_SECONDS + 1, true);
		pass(1000);
		expect(drawn).toEqual([]);
		expect(waiting()).toBe(0);
	});

	it('goes on with one under way when asked for one already over', () => {
		const { player, pass, drawn } = playerOn();
		player.play('wave', 0, false);
		pass(500);
		player.play('clap', GESTURE_SECONDS, false);
		pass(GESTURE_SECONDS * 1000);
		expect(drawn.filter((frame) => frame?.gesture === 'clap')).toEqual([]);
		expect(drawn.at(-1)).toBeNull();
	});

	it('holds the gesture still with less motion: once, and still again at its end, nothing between', () => {
		const { player, pass, drawn, waiting } = playerOn();
		player.play('bow', 0, true);
		expect(drawn).toEqual([{ gesture: 'bow', age: 0, still: true }]);
		pass(GESTURE_SECONDS * 1000 - 50);
		expect(drawn).toHaveLength(1);
		expect(player.now()).toMatchObject({ gesture: 'bow', still: true });
		pass(100);
		expect(drawn).toEqual([{ gesture: 'bow', age: 0, still: true }, null]);
		expect(waiting()).toBe(0);
	});

	it('switches between moving and still without leaving the other going', () => {
		const { player, pass, drawn, waiting } = playerOn();
		player.play('wave', 0, false);
		pass(500);
		player.play('cheer', 0, true);
		const after = drawn.length;
		pass(1000);
		expect(drawn).toHaveLength(after);
		player.play('laugh', 0, false);
		pass(GESTURE_SECONDS * 1000 + 100);
		expect(drawn.at(-1)).toBeNull();
		expect(drawn.filter((frame) => frame === null)).toHaveLength(1);
		expect(waiting()).toBe(0);
	});

	it('stops without drawing, and asks for nothing more', () => {
		const { player, pass, drawn, waiting } = playerOn();
		player.play('wave', 0, false);
		pass(200);
		const before = drawn.length;
		player.stop();
		pass(GESTURE_SECONDS * 1000);
		expect(drawn).toHaveLength(before);
		expect(waiting()).toBe(0);
		player.play('wave', 0, true);
		player.stop();
		pass(GESTURE_SECONDS * 1000);
		expect(drawn).toHaveLength(before + 1);
		expect(waiting()).toBe(0);
	});
});
