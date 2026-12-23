// A chunk of the app's code that a place shows, as state the place draws by: fetched as the place
// asks for it, kept once it came, and where it didn't, why, once the version watch has answered
// (core's `fetchChunk`), for the place to say so (ui's `ChunkFailureNote`). Every place that fetches
// a chunk of its own goes through it, so that each one tells a page a newer build left behind from
// one that couldn't connect.
import { fetchChunk, type ChunkFailure, type VersionCheck } from '@partydita/core';

export interface Chunk<Module> {
	/** The chunk's module, once it came. */
	readonly module: Module | undefined;
	/** Why it didn't come, until it's fetched again. */
	readonly failed: ChunkFailure | undefined;
	/**
	 * Fetches it, as the place first needs it and on "Try again": nothing once it came or while it's
	 * on its way, nor once a newer build took it away, which only the platform's relaunch gets, so
	 * that what says so never turns back into the wait for a fetch that can't work. Settles once it
	 * came or didn't, at once where it's there or gone, and never rejects.
	 */
	fetch(): Promise<void>;
}

/** A chunk that `load`, its dynamic import, fetches, fetched once something asks for it. */
export function createChunk<Module>(
	load: () => Promise<Module>,
	version: VersionCheck,
): Chunk<Module> {
	let module = $state.raw<Module>();
	let failed = $state<ChunkFailure>();
	let fetching: Promise<void> | undefined;
	return {
		get module() {
			return module;
		},
		get failed() {
			return failed;
		},
		fetch() {
			if (module !== undefined || failed === 'outdated') return Promise.resolve();
			if (fetching) return fetching;
			failed = undefined;
			return (fetching = fetchChunk(load, version).then((fetched) => {
				fetching = undefined;
				if (fetched.kind === 'came') module = fetched.module;
				else failed = fetched.kind;
			}));
		},
	};
}
