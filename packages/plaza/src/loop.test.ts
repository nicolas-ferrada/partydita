import { describe, expect, it } from 'vitest';
import { createLoop, type FrameScheduler } from './loop';

/** A scheduler that runs its frames when the test says so. */
function manualScheduler() {
	let id = 0;
	const waiting = new Map<number, (now: number) => void>();
	const scheduler: FrameScheduler = {
		request(callback) {
			waiting.set(++id, callback);
			return id;
		},
		cancel(cancelled) {
			waiting.delete(cancelled);
		},
	};
	const refresh = (now: number): void => {
		const due = [...waiting.values()];
		waiting.clear();
		for (const callback of due) callback(now);
	};
	return { scheduler, refresh, waiting: () => waiting.size };
}

describe('createLoop', () => {
	it('draws nothing until it starts', () => {
		const { scheduler, refresh } = manualScheduler();
		const frames: number[] = [];
		createLoop((now) => frames.push(now), scheduler);
		refresh(16);
		expect(frames).toEqual([]);
	});

	it('draws a frame on every refresh while it runs', () => {
		const { scheduler, refresh } = manualScheduler();
		const frames: number[] = [];
		const loop = createLoop((now) => frames.push(now), scheduler);
		loop.start();
		refresh(16);
		refresh(33);
		expect(frames).toEqual([16, 33]);
		expect(loop.running).toBe(true);
	});

	it('draws nothing at all once stopped, and leaves no frame waiting', () => {
		const { scheduler, refresh, waiting } = manualScheduler();
		const frames: number[] = [];
		const loop = createLoop((now) => frames.push(now), scheduler);
		loop.start();
		refresh(16);
		loop.stop();
		refresh(33);
		refresh(50);
		expect(frames).toEqual([16]);
		expect(waiting()).toBe(0);
		expect(loop.running).toBe(false);
	});

	it('stops from inside a frame', () => {
		const { scheduler, refresh } = manualScheduler();
		const frames: number[] = [];
		const loop = createLoop((now) => {
			frames.push(now);
			loop.stop();
		}, scheduler);
		loop.start();
		refresh(16);
		refresh(33);
		expect(frames).toEqual([16]);
	});

	it('runs once however many times it starts', () => {
		const { scheduler, refresh } = manualScheduler();
		const frames: number[] = [];
		const loop = createLoop((now) => frames.push(now), scheduler);
		loop.start();
		loop.start();
		refresh(16);
		expect(frames).toEqual([16]);
	});

	it('goes on after a stop and a start', () => {
		const { scheduler, refresh } = manualScheduler();
		const frames: number[] = [];
		const loop = createLoop((now) => frames.push(now), scheduler);
		loop.start();
		refresh(16);
		loop.stop();
		refresh(33);
		loop.start();
		refresh(50);
		expect(frames).toEqual([16, 50]);
	});
});
