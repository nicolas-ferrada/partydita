// The stream page and a newer build: it checks for one as any page does, and, since nobody can press
// anything inside OBS, reloads itself into it once one is out, never during a game.
import type { StreamStay, StreamStayState } from '@partydita/core';
import type { VersionWatch } from '../version/watch';

export interface NewerBuildOptions {
	readonly version: Pick<VersionWatch, 'subscribe' | 'check'>;
	readonly stay: Pick<StreamStay, 'subscribe' | 'onMessage'>;
	/** Reloads the page into the newer build, as the stream page it is. */
	readonly reload: () => void;
}

/** Whether a game runs in the room the stay shows, as it last had it. */
const playing = (state: StreamStayState): boolean =>
	state.phase === 'in' && state.room.view.game !== null;

/**
 * For as long as the page lives. Besides the version watch's own checks, it asks for one as a game
 * ends, and each time the room welcomes it again, which may follow a deploy, as any page's room
 * does. Once a newer build is out, it reloads at once, or as soon as the game running ends.
 */
export function reloadIntoNewer({ version, stay, reload }: NewerBuildOptions): void {
	let newer = false;
	let inGame = false;
	let reloaded = false;
	let welcomes = 0;
	const reloadIfIdle = (): void => {
		if (!newer || inGame || reloaded) return;
		reloaded = true;
		reload();
	};
	stay.onMessage((message) => {
		if (message.t === 'welcome' && ++welcomes > 1) version.check();
	});
	stay.subscribe((state) => {
		const now = playing(state);
		if (inGame && !now) version.check();
		inGame = now;
		reloadIfIdle();
	});
	version.subscribe((next) => {
		newer = next;
		reloadIfIdle();
	});
}
