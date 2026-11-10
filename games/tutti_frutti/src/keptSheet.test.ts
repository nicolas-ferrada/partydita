import { FORGETFUL, type GameMemory } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { INPUT_OPENS_AT } from './fixtures';
import { keptSheets } from './keptSheet';

/** A memory that keeps what it's given, as a device's storage. */
function memoryOf(
	start: Record<string, string> = {},
): GameMemory & { readonly held: Map<string, string> } {
	const held = new Map(Object.entries(start));
	return { held, get: (key) => held.get(key), set: (key, value) => void held.set(key, value) };
}

const ROUND = { round: 2, inputOpensAt: INPUT_OPENS_AT };

describe('the audience’s kept sheet', () => {
	it('comes back for its round, as a reload finds it', () => {
		const memory = memoryOf();
		keptSheets(memory).keep(ROUND, { animal: 'Moose', color: '' });
		expect(keptSheets(memory).of(ROUND)).toEqual({ animal: 'Moose', color: '' });
	});

	it('is another round’s for any other, the same round of another game or a Zapping’s included', () => {
		const memory = memoryOf();
		const kept = keptSheets(memory);
		kept.keep(ROUND, { animal: 'Moose' });
		expect(kept.of({ ...ROUND, round: 3 })).toBeNull();
		expect(kept.of({ ...ROUND, inputOpensAt: INPUT_OPENS_AT + 90_000 })).toBeNull();
	});

	it('keeps only the latest sheet, which replaces the one before', () => {
		const memory = memoryOf();
		const kept = keptSheets(memory);
		kept.keep(ROUND, { animal: 'Moose' });
		kept.keep(ROUND, { animal: 'Mule', color: 'Mauve' });
		expect(kept.of(ROUND)).toEqual({ animal: 'Mule', color: 'Mauve' });
		const next = { round: 3, inputOpensAt: INPUT_OPENS_AT + 90_000 };
		kept.keep(next, { animal: 'Puma' });
		expect(kept.of(ROUND)).toBeNull();
		expect(kept.of(next)).toEqual({ animal: 'Puma' });
		expect(memory.held.size).toBe(1);
	});

	it('goes once forgotten, as the round’s writing ends', () => {
		const memory = memoryOf();
		const kept = keptSheets(memory);
		kept.keep(ROUND, { animal: 'Moose' });
		kept.forget();
		expect(kept.of(ROUND)).toBeNull();
		expect(keptSheets(memory).of(ROUND)).toBeNull();
		expect([...memory.held.values()].join('')).not.toContain('Moose');
	});

	it('writes nothing to forget where nothing is kept, nor the same sheet twice', () => {
		const writes: string[] = [];
		const memory = memoryOf();
		const counted: GameMemory = {
			get: memory.get,
			set: (key, value) => (writes.push(value), memory.set(key, value)),
		};
		const kept = keptSheets(counted);
		kept.forget();
		expect(writes).toEqual([]);
		kept.keep(ROUND, { animal: 'Moose' });
		kept.keep(ROUND, { animal: 'Moose' });
		expect(writes).toHaveLength(1);
	});

	it('reads anything off its shape as nothing kept', () => {
		for (const stored of [
			'',
			'not json',
			'[]',
			'{"round":2}',
			'{"round":2,"opens":1000000,"answers":{"animal":7}}',
		]) {
			const kept = keptSheets(memoryOf({ audienceSheet: stored }));
			expect(kept.of(ROUND), stored).toBeNull();
		}
	});

	it('keeps nothing where the device keeps nothing', () => {
		const kept = keptSheets(FORGETFUL);
		kept.keep(ROUND, { animal: 'Moose' });
		expect(kept.of(ROUND)).toBeNull();
	});
});
