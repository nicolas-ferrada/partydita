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
 * far: an idle moment, and each load as it starts. `marks` gives a game its registry line's marks,
 * as the one that plays rounds or one with a line on the wheel.
 */
function games(ids: readonly string[], marks: Readonly<Record<string, object>> = {}) {
	const said: string[] = [];
	const loads = new Map<string, ReturnType<typeof deferred<unknown>>>();
	const registry = Object.fromEntries(
		ids.map((id) => [
			id,
			{
				...marks[id],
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

	it('loads the game that plays rounds first, then the games on its wheel, then the rest', async () => {
		const wheel = { wheel: { en: '', es: '', pt: '' } };
		const { registry, idle, said, loads } = games(['awards', 'quiz', 'shuffle', 'rate'], {
			quiz: wheel,
			shuffle: { playsRounds: true },
			rate: wheel,
		});
		createPreload({ registry, idle, saveData: () => false })();
		for (const id of ['shuffle', 'quiz', 'rate', 'awards']) {
			await settle();
			loads.get(id)?.resolve({});
		}
		await settle();
		expect(said.filter((step) => step !== 'idle')).toEqual([
			'load shuffle',
			'load quiz',
			'load rate',
			'load awards',
		]);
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
