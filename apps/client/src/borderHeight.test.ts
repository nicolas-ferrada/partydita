import { afterEach, describe, expect, it } from 'vitest';
import { borderHeight } from './borderHeight';

/** A resize observer that reports what the test says, as the browser's would. */
class FakeObserver {
	static last: FakeObserver | undefined;
	observed: unknown[] = [];
	disconnected = false;
	constructor(readonly report: (entries: unknown[]) => void) {
		FakeObserver.last = this;
	}
	observe(element: unknown): void {
		this.observed.push(element);
	}
	disconnect(): void {
		this.disconnected = true;
	}
}

const realObserver = globalThis.ResizeObserver;
afterEach(() => {
	globalThis.ResizeObserver = realObserver;
});

/** An element whose laid-out box is `height` tall. */
const elementOf = (height: number) =>
	({ getBoundingClientRect: () => ({ height }) }) as unknown as HTMLElement;

describe('borderHeight', () => {
	it('gives the border box the observer reports, and stops with the element', () => {
		globalThis.ResizeObserver = FakeObserver as unknown as typeof ResizeObserver;
		const heights: number[] = [];
		const element = elementOf(10);
		const stop = borderHeight((height) => heights.push(height))(element);
		const observer = FakeObserver.last!;
		expect(observer.observed).toEqual([element]);
		observer.report([{ borderBoxSize: [{ blockSize: 64 }] }]);
		expect(heights).toEqual([64]);
		stop?.();
		expect(observer.disconnected).toBe(true);
	});

	it('reads the element where the observer has no border box, as Safari before 15.4', () => {
		globalThis.ResizeObserver = FakeObserver as unknown as typeof ResizeObserver;
		const heights: number[] = [];
		borderHeight((height) => heights.push(height))(elementOf(48));
		FakeObserver.last!.report([{ contentRect: { height: 40 } }]);
		expect(heights).toEqual([48]);
	});
});
