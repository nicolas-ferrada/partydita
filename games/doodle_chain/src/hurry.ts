// Whether a turn hurries: once more than half of the persons playing who are here delivered, the
// server brings its clock forward, which the header's timer follows by itself. This only tells the
// screen to say so. Bots never count: the room never waits for them.
import type { GameSeat } from '@partydita/game-kit';

/** Whether more than half of the persons here among `players` are among `delivered`. */
export function hurries(
	players: readonly string[],
	delivered: readonly string[],
	seatOf: (id: string) => GameSeat | undefined,
): boolean {
	const here = players.filter((id) => {
		const seat = seatOf(id);
		return seat !== undefined && !seat.bot && !seat.away;
	});
	const done = here.filter((id) => delivered.includes(id)).length;
	return here.length > 0 && done * 2 > here.length;
}
