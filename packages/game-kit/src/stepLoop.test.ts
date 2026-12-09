import { describe, expect, it } from 'vitest';
import { MAX_GAP_MS, startStepLoop, STEP_MS, stepsIn, type Frames } from './stepLoop';

/** The page's frames, each run only when the test says the screen draws one, at its time. */
function fakeFrames() {
	let next = 1;
	const asked = new Map<number, (time: number) => void>();
	const frames: Frames = {
		request(run) {
			const id = next;
			next += 1;
			asked.set(id, run);
			return id;
		},
		cancel: (id) => void asked.delete(id),
	};
	return {
		frames,
		/** The screen draws a frame at `time`: whatever asked for one runs. */
		draw(time: number) {
			const runs = [...asked.values()];
			asked.clear();
			for (const run of runs) run(time);
		},
		get waiting() {
			return asked.size;
		},
	};
}

/** A loop on fake frames, with the steps it ran and the alphas it drew at. */
function loop() {
	const screen = fakeFrames();
	const steps: number[] = [];
	const alphas: number[] = [];
	const running = startStepLoop({
		step: (step) => void steps.push(step),
		draw: (alpha) => void alphas.push(alpha),
		frames: screen.frames,
	});
	return { screen, steps, alphas, running };
}

describe('stepsIn', () => {
	it('holds a step for each sixtieth of a second, and how far into the next it is', () => {
		expect(stepsIn(0)).toEqual({ steps: 0, alpha: 0 });
		expect(stepsIn(STEP_MS * 2.5).steps).toBe(2);
		expect(stepsIn(STEP_MS * 2.5).alpha).toBeCloseTo(0.5);
		expect(stepsIn(1000).steps).toBe(60);
	});

	it('counts a whole step a rounding short of its time', () => {
		expect(stepsIn(1000 - 1e-10)).toEqual({ steps: 60, alpha: 0 });
		expect(stepsIn(STEP_MS * 7 - 1e-12).steps).toBe(7);
	});
});

describe('startStepLoop', () => {
	it.each([30, 60, 120, 144])('runs exactly 60 steps a second at %i frames a second', (fps) => {
		const { screen, steps, alphas, running } = loop();
		for (let frame = 0; frame <= fps * 3; frame += 1) {
			screen.draw((frame * 1000) / fps);
			if (frame % fps === 0) expect(running.steps).toBe((frame / fps) * 60);
		}
		expect(steps).toEqual(Array.from({ length: 180 }, (_, step) => step));
		// Drawn once a frame, between a step and the next.
		expect(alphas).toHaveLength(fps * 3 + 1);
		for (const alpha of alphas) {
			expect(alpha).toBeGreaterThanOrEqual(0);
			expect(alpha).toBeLessThan(1);
		}
	});

	it('runs as many steps as a frame’s time holds, and draws once after them', () => {
		const { screen, alphas, running } = loop();
		screen.draw(1000);
		expect(running.steps).toBe(0);
		// Two steps and a half.
		screen.draw(1000 + STEP_MS * 2.5);
		expect(running.steps).toBe(2);
		expect(alphas.at(-1)).toBeCloseTo(0.5);
		screen.draw(1000 + STEP_MS * 3);
		expect(running.steps).toBe(3);
		expect(alphas.at(-1)).toBeCloseTo(0);
	});

	it('counts a long gap, as a tab in the background, as no more than its longest', () => {
		const { screen, running } = loop();
		screen.draw(0);
		screen.draw(STEP_MS);
		expect(running.steps).toBe(1);
		screen.draw(STEP_MS + 60_000);
		expect(running.steps).toBe(1 + (MAX_GAP_MS * 60) / 1000);
		// And it goes on from there, a step a sixtieth of a second.
		screen.draw(STEP_MS * 2 + 60_000);
		expect(running.steps).toBe(2 + (MAX_GAP_MS * 60) / 1000);
	});

	it('takes a frame from before the last as no time', () => {
		const { screen, running } = loop();
		screen.draw(1000);
		screen.draw(900);
		screen.draw(900 + STEP_MS);
		expect(running.steps).toBe(1);
	});

	it('runs no step and draws nothing once stopped, in its frame either', () => {
		const screen = fakeFrames();
		const steps: number[] = [];
		let draws = 0;
		const running = startStepLoop({
			step: (step) => {
				steps.push(step);
				if (step === 1) running.stop();
			},
			draw: () => (draws += 1),
			frames: screen.frames,
		});
		screen.draw(0);
		screen.draw(STEP_MS * 5);
		expect(steps).toEqual([0, 1]);
		expect(draws).toBe(1);
		expect(screen.waiting).toBe(0);
	});

	it('goes on after a step that throws', () => {
		const screen = fakeFrames();
		const running = startStepLoop({
			step: (step) => {
				if (step === 0) throw new Error('a bad step');
			},
			draw: () => {},
			frames: screen.frames,
		});
		screen.draw(0);
		expect(() => screen.draw(STEP_MS)).toThrow('a bad step');
		screen.draw(STEP_MS * 3);
		expect(running.steps).toBe(3);
	});
});
