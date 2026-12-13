// How many play in public rooms now, in each language, which a public room's panel shows beside its
// way to a room in each: asked as the ways show, and again every so often while they stay. Counts
// that don't come, whatever the reason, the server's maintenance and an older server without them
// included, show none: the ways show without them, and nothing says why.
import type { Session, Translate } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { getPublicPeople, type PublicPeople } from '@partydita/protocol';
import { createStore } from './gameHost/store';

/** How long counts stand before they're asked again, while the ways show. */
export const PEOPLE_REFRESH_MS = 30_000;

/** How many play in public rooms now, in each language, or none while they aren't known. */
export type PeopleCounts = PublicPeople['people'];

/** How many play in public rooms in a language now, in full, as screen readers hear the count. */
export function playingNow(t: Translate, count: number): string {
	if (count === 0) return t('room.playingNowNone');
	return count === 1 ? t('room.playingNowOne') : t('room.playingNow', { count });
}

export interface PeopleWatch extends Readable<PeopleCounts | undefined> {
	/**
	 * Asks for the counts now, and again every `PEOPLE_REFRESH_MS`, until the function returned,
	 * which drops them. Counts asked before are dropped as it starts: they'd be stale.
	 */
	watch(): () => void;
}

export interface PeopleWatchOptions {
	readonly session: Pick<Session, 'send'>;
	readonly timers: Pick<typeof globalThis, 'setInterval' | 'clearInterval'>;
}

/** For as long as the page lives. */
export function createPeopleWatch({ session, timers }: PeopleWatchOptions): PeopleWatch {
	const store = createStore<PeopleCounts | undefined>(undefined);
	// Each watch gets the next number, and so does each stop: what an older one hears is dropped.
	let generation = 0;

	const ask = async (mine: number): Promise<void> => {
		let counts: PeopleCounts | undefined;
		try {
			counts = (await session.send(getPublicPeople())).people;
		} catch {
			counts = undefined;
		}
		if (mine === generation) store.set(counts);
	};

	return {
		subscribe: (run) => store.subscribe(run),
		get state() {
			return store.state;
		},
		watch() {
			const mine = ++generation;
			store.set(undefined);
			void ask(mine);
			const timer = timers.setInterval(() => void ask(mine), PEOPLE_REFRESH_MS);
			return () => {
				timers.clearInterval(timer);
				if (mine !== generation) return;
				generation += 1;
				store.set(undefined);
			};
		},
	};
}
