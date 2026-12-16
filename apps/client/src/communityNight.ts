// The community's game night as the plaza's bubble over Play says it, while the room's view carries
// it (`RoomView.communityNight`): before it starts, when, in the player's own language and time
// zone; from its start to its end, that it's on now; and nothing once it ended, by the server's
// clock. A close hides it on the device for that night and that phase alone, so that the night's
// start shows it once more, and the next night shows it again. The server decides the night and
// when the view carries it: the app only shows it.
import { localeTag, type Locale, type Platform } from '@partydita/core';
import type { CommunityNight } from '@partydita/protocol';

/** Before the night starts, or while it's on. */
export type NightPhase = 'upcoming' | 'now';

/** The bubble over Play: the phase it says, of the night that starts `at`. */
export interface NightBubble {
	readonly phase: NightPhase;
	readonly at: number;
}

/** The night's phase at the server's time `now`: none once it ended, nor before the clock is known. */
export function nightPhase(
	night: CommunityNight | undefined,
	now: number | null,
): NightPhase | undefined {
	if (night === undefined || now === null || now >= night.ends) return undefined;
	return now < night.at ? 'upcoming' : 'now';
}

/** What the device keeps of a close: which night, by its start, and in which phase. */
export function closedMark({ phase, at }: NightBubble): string {
	return `${at}:${phase}`;
}

/** The bubble over Play for `night` in `phase`, unless the device keeps it `closed`. */
export function nightBubble(
	night: CommunityNight | undefined,
	phase: NightPhase | undefined,
	closed: string | undefined,
): NightBubble | undefined {
	if (night === undefined || phase === undefined) return undefined;
	const bubble = { phase, at: night.at };
	return closed === closedMark(bubble) ? undefined : bubble;
}

/**
 * When the night that starts `at` starts, in `locale`'s words, its weekday, day, month, hour and
 * minutes, "Fri, Dec 18, 8:00 PM" or "vie, 18 dic, 20:00", in `timeZone`, the device's unless told.
 */
export function nightWhen(locale: Locale, at: number, timeZone?: string): string {
	return new Intl.DateTimeFormat(localeTag(locale), {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		hour: 'numeric',
		minute: '2-digit',
		...(timeZone === undefined ? {} : { timeZone }),
	}).format(at);
}

/** The preference that keeps the last close, as `closedMark` writes it. */
export const NIGHT_CLOSED_KEY = 'communityNight.closed';

export interface NightCloses {
	/** A store's subscribe: calls `run` with the last close kept, now and on every change. */
	subscribe(run: (closed: string | undefined) => void): () => void;
	/** Hides `bubble`, and remembers it on the device. */
	close(bubble: NightBubble): void;
}

/** Where the device can't keep it, a close lasts as long as the page, and nothing breaks. */
export function createNightCloses(storage: Platform['storage']): NightCloses {
	let closed = storage.available ? storage.get(NIGHT_CLOSED_KEY) : undefined;
	const runs = new Set<(closed: string | undefined) => void>();
	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: string | undefined): void => run(value);
			runs.add(entry);
			entry(closed);
			return () => {
				runs.delete(entry);
			};
		},
		close(bubble) {
			const mark = closedMark(bubble);
			if (mark === closed) return;
			closed = mark;
			if (storage.available) storage.set(NIGHT_CLOSED_KEY, mark);
			for (const run of [...runs]) run(closed);
		},
	};
}
