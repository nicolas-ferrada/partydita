// The round's best, as the production client tells it for its win sound, and as the strip's joy
// names it: the most points anyone scored in the round, once anyone scored, and who made it. The
// server counts every point; this only reads its result.
import type { RateRoundResult } from '@partydita/protocol';

/** Whether `id` scored the most in the round, a tie included: nobody does when nobody scored. */
export function madeBest(result: Pick<RateRoundResult, 'points'>, id: string): boolean {
	const best = Math.max(0, ...Object.values(result.points));
	return best > 0 && result.points[id] === best;
}
