// What an event's clock says of the question on screen, for the times it shows.
import type { EventView } from '@partydita/protocol';

/** Whether the question is still read alone, its options not yet open. */
export function isReading({ phase, opensAt }: EventView, now: number | null): boolean {
	return phase === 'question' && opensAt !== null && now !== null && now < opensAt;
}

/** Whether answering is over by the clock, though the server hasn't shown the answer yet. */
export function isClosed({ phase, closesAt }: EventView, now: number | null): boolean {
	return phase === 'question' && closesAt !== null && now !== null && now >= closesAt;
}

/** The whole seconds left to answer, as a countdown shows them: 0 only once it's over. */
export function secondsLeft({ closesAt }: EventView, now: number | null): number | null {
	if (closesAt === null || now === null) return null;
	return Math.max(0, Math.ceil((closesAt - now) / 1000));
}

/** The share of the time to answer that's left, from 1 as it opens to 0. */
export function shareLeft({ opensAt, closesAt }: EventView, now: number | null): number {
	if (opensAt === null || closesAt === null || now === null || closesAt <= opensAt) return 1;
	return Math.min(1, Math.max(0, (closesAt - now) / (closesAt - opensAt)));
}
