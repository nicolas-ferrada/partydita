// Each player's running total of the match's points past the goals, as their face carries it: the
// view's `points`, the blocks over, and the block's `extra` as each result comes, the player's own
// first from their private view. Every number is the server's: this only adds them up to show them.
// As a total grows, its face is paid: the points fly into it and it counts up to its new value.
import type { CambioPrivateView, CambioView } from '@partydita/protocol';

/** How long a face's payout takes, its flight and its count, in milliseconds. */
export const PAY_MS = 420;

/** The share of the payout the points take to fly to the total, before it counts. */
export const FLY_SHARE = 0.4;

/** Each player's total, by id, as the views have it, for the player `you`. */
export function totalsOf(
	view: Pick<CambioView, 'players' | 'block' | 'points' | 'extra'>,
	own: CambioPrivateView,
	you: string,
): Readonly<Record<string, number>> {
	const mine = own !== null && own.block === view.block ? own.results : [];
	return Object.fromEntries(
		view.players.map((id) => {
			const row = view.extra[id] ?? [];
			const length = Math.max(row.length, id === you ? mine.length : 0);
			let total = view.points[id] ?? 0;
			for (let i = 0; i < length; i += 1) {
				const theirs = row[i] ?? null;
				total += theirs ?? (id === you ? (mine[i]?.extra ?? 0) : 0);
			}
			return [id, total];
		}),
	);
}

/**
 * The number a total paid from `from` to `to` shows `elapsed` milliseconds into its payout: `from`
 * while the points fly to it, then one more as each lands, evenly, and `to` once it's over.
 */
export function paidAt(from: number, to: number, elapsed: number): number {
	const counting = (elapsed / PAY_MS - FLY_SHARE) / (1 - FLY_SHARE);
	if (counting <= 0) return from;
	if (counting >= 1) return to;
	return from + Math.floor((to - from) * counting);
}
