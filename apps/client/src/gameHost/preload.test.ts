import { describe, expect, it } from 'vitest';
import { createPreload } from './preload';
import type { GameRegistry } from './registry';

/** A promise and the hands that settle it. */
function deferred<T = void>() {
	let resolve!: (value: T) => void;
	let reject!: (error: unknown) => void;
	const promise = new Promise<T>((yes, no) => {
		resolve = yes;
		reject = no;
	});
	return { promise, resolve, reject };
}

/** Lets every promise that's settled run what follows it. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * A registry of `ids`, each game's load waiting until the test settles it, with what's happened so
 * far: an idle moment, and each load as it starts.
 */
function games(ids: readonly string[]) {
	const said: string[] = [];
	const loads = new Map<string, ReturnType<typeof deferred<unknown>>>();
	const registry = Object.fromEntries(
		ids.map((id) => [
			id,
			{
				load: () => {
					said.push(`load ${id}`);
					const load = deferred<unknown>();
					loads.set(id, load);
					return load.promise;
				},
			},
		]),
	) as unknown as GameRegistry;
	const idle = () => {
		said.push('idle');
		return Promise.resolve();
	};
	return { registry, idle, said, loads };
}

describe('createPreload', () => {
	it('loads nothing until it starts', async () => {
		const { registry, idle, said } = games(['impostor', 'quiz']);
		createPreload({ registry, idle, saveData: () => false });
		await settle();
		expect(said).toEqual([]);
	});

	it('loads each game in turn, in an idle moment, the next once the one before has come', async () => {
		const { registry, idle, said, loads } = games(['impostor', 'quiz', 'rate']);
		createPreload({ registry, idle, saveData: () => false })();
		await settle();
		expect(said).toEqual(['idle', 'load impostor']);
		loads.get('impostor')?.resolve({});
		await settle();
		expect(said).toEqual(['idle', 'load impostor', 'idle', 'load quiz']);
		loads.get('quiz')?.resolve({});
		await settle();
		loads.get('rate')?.resolve({});
		await settle();
		expect(said).toEqual(['idle', 'load impostor', 'idle', 'load quiz', 'idle', 'load rate']);
	});

	it('starts once, however often it is asked', async () => {
		const { registry, idle, said, loads } = games(['impostor']);
		const preload = createPreload({ registry, idle, saveData: () => false });
		preload();
		preload();
		await settle();
		loads.get('impostor')?.resolve({});
		await settle();
		preload();
		await settle();
		expect(said).toEqual(['idle', 'load impostor']);
	});

	it('goes on past a game that fails to load, quietly', async () => {
		const { registry, idle, said, loads } = games(['impostor', 'quiz']);
		createPreload({ registry, idle, saveData: () => false })();
		await settle();
		loads.get('impostor')?.reject(new Error('offline'));
		await settle();
		expect(said).toEqual(['idle', 'load impostor', 'idle', 'load quiz']);
	});

	it('loads nothing where the player asks the browser to save data', async () => {
		const { registry, idle, said } = games(['impostor', 'quiz']);
		createPreload({ registry, idle, saveData: () => true })();
		await settle();
		expect(said).toEqual([]);
	});
});
