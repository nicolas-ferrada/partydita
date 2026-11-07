import { afterEach, describe, expect, it, vi } from 'vitest';
import { recordFirstTier, type TierGlobals } from './firstTier.ts';

/** A page whose canvas the test adds and retiers, and whose observers it runs. */
function fakePage() {
	let tier: string | null | undefined;
	const observers = new Set<() => void>();
	vi.stubGlobal('document', {
		querySelector: (selector: string) =>
			selector === 'canvas' && tier !== undefined ? { getAttribute: () => tier ?? null } : null,
	});
	vi.stubGlobal(
		'MutationObserver',
		class {
			readonly #callback: () => void;
			constructor(callback: () => void) {
				this.#callback = callback;
			}
			observe() {
				observers.add(this.#callback);
			}
			disconnect() {
				observers.delete(this.#callback);
			}
		},
	);
	return {
		observers,
		/** Sets the canvas's tier, or adds it with none, and runs the observers as a mutation does. */
		mutate(next: string | null) {
			tier = next;
			for (const observer of [...observers]) observer();
		},
	};
}

const recorded = (): string | undefined => (globalThis as unknown as TierGlobals).firstTier;

afterEach(() => {
	vi.unstubAllGlobals();
	delete (globalThis as unknown as { firstTier?: string }).firstTier;
});

describe('recordFirstTier', () => {
	it('keeps the tier at once where the canvas already says it', () => {
		const page = fakePage();
		page.mutate('low');
		recordFirstTier('canvas');
		expect(recorded()).toBe('low');
		expect(page.observers.size).toBe(0);
	});

	it('waits for the canvas and its tier, and then stops watching', () => {
		const page = fakePage();
		recordFirstTier('canvas');
		expect(recorded()).toBeUndefined();
		page.mutate(null);
		expect(recorded()).toBeUndefined();
		page.mutate('low');
		expect(recorded()).toBe('low');
		expect(page.observers.size).toBe(0);
	});

	it('keeps the first tier, not a later one', () => {
		const page = fakePage();
		recordFirstTier('canvas');
		page.mutate('low');
		page.mutate('medium');
		expect(recorded()).toBe('low');
	});
});
