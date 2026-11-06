import { describe, expect, it } from 'vitest';
import { createListeners } from './listeners';

describe('createListeners', () => {
	it('calls every listener with each value until it is taken off', () => {
		const listeners = createListeners<number>();
		const a: number[] = [];
		const b: number[] = [];
		const offA = listeners.add((v) => a.push(v));
		listeners.add((v) => b.push(v));
		listeners.emit(1);
		offA();
		listeners.emit(2);
		expect(a).toEqual([1]);
		expect(b).toEqual([1, 2]);
	});

	it('takes off only the one added, when the same function is added twice', () => {
		const listeners = createListeners<number>();
		const seen: number[] = [];
		const listener = (v: number): void => void seen.push(v);
		const off = listeners.add(listener);
		listeners.add(listener);
		off();
		listeners.emit(1);
		expect(seen).toEqual([1]);
	});

	it('lets a listener take itself off while called', () => {
		const listeners = createListeners<number>();
		const seen: number[] = [];
		const off = listeners.add((v) => {
			seen.push(v);
			off();
		});
		listeners.add((v) => seen.push(v * 10));
		listeners.emit(1);
		listeners.emit(2);
		expect(seen).toEqual([1, 10, 20]);
	});

	it('calls none once cleared', () => {
		const listeners = createListeners<number>();
		const seen: number[] = [];
		listeners.add((v) => seen.push(v));
		listeners.clear();
		listeners.emit(1);
		expect(seen).toEqual([]);
	});
});
