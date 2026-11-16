// Every game's module, loaded ahead, so that a game opens at once the first time too, rather than
// showing its shape while its module comes: once, one game at a time, each in a moment the page is
// idle, in the order the table lists them. A module loaded stays loaded, and loading one that's
// already in costs nothing, so the game opens with it wherever it comes from. None loads where the
// player asks the browser to save data; and one that fails is let be, quietly: opening its game
// loads it again, and says so if that fails too.
import type { GameRegistry } from './registry';

export interface PreloadOptions {
	readonly registry: GameRegistry;
	/** Settles in a moment the page is idle. */
	readonly idle: () => Promise<void>;
	/** Whether the player asks the browser to save data, read as the loading starts. */
	readonly saveData: () => boolean;
}

/** What starts the loading: only its first call does anything. */
export function createPreload({ registry, idle, saveData }: PreloadOptions): () => void {
	let started = false;
	return () => {
		if (started) return;
		started = true;
		if (saveData()) return;
		void (async () => {
			for (const entry of Object.values(registry)) {
				if (!entry) continue;
				await idle();
				await entry.load().catch(() => undefined);
			}
		})();
	};
}
