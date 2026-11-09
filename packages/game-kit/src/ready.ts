// How many of those a step waits for said they're ready, as "Ready · 2/4" counts them: the people at
// the table who are here, and anyone who said it before stepping away, so that the count never reads
// "3/2" nor drops as one who's ready goes. The server moves on by itself; this only reads its view
// and who's here.
import type { GameSeat } from './context';

/** "Ready · 2/4": of those the step waits for, how many said they're ready. */
export interface ReadyCount {
	readonly ready: number;
	readonly total: number;
}

/**
 * Who's ready of the seated `players`, by the view's `ready`. A bot counts where the game's bots
 * say they're ready too (`bots`); where they never do, the room doesn't wait for them, and they
 * count in neither. One with no seat at the table, as the audience's seat, which never says it, or
 * one who left, counts in neither.
 */
export function readyOf(
	view: { readonly players: readonly string[]; readonly ready: readonly string[] },
	seatOf: (id: string) => GameSeat | undefined,
	{ bots }: { readonly bots: boolean },
): ReadyCount {
	const counted = view.players.filter((id) => {
		const seat = seatOf(id);
		return seat !== undefined && (bots || !seat.bot);
	});
	const ready = counted.filter((id) => view.ready.includes(id));
	const here = counted.filter((id) => seatOf(id)?.away === false || view.ready.includes(id));
	return { ready: ready.length, total: here.length };
}
