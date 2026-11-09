// The round's best, as the production client tells it for its win sound, and as the strip's joy and
// the round's moment name it: the most points anyone scored in the round, once anyone scored, and
// who made it. The server counts every point; this only reads its result.
import type { TuttiFruttiRoundResult } from '@partydita/protocol';
import { gainedOf } from './result';

type Points = Pick<TuttiFruttiRoundResult, 'points'>;

/** Whether `id` scored the most in the round, a tie included: nobody does when nobody scored. */
export function madeBest(result: Points, id: string): boolean {
	const best = Math.max(0, ...Object.values(result.points));
	return best > 0 && gainedOf(result, id) === best;
}

/**
 * Those of `players`, the table, who made the round's best, in the room's order. Nobody, where the
 * audience's seat or someone who left scored more than anyone at the table.
 */
export function bestAtTable(players: readonly string[], result: Points): readonly string[] {
	return players.filter((id) => madeBest(result, id));
}
