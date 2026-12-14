// Each player's points in the microgame that ended last, as the strip shows them side by side, one
// by each face: from that microgame's payoff until the next one's play starts, and the block's last
// one's through the wait after it and the countdown to the next block. The view brings each as its
// result comes, and the block's last ones once it closed, in `last.extra`; the player's own private
// view brings theirs first.
import type { CambioPrivateView, CambioView } from '@partydita/protocol';
import type { Moment } from './block';

/** A microgame of a block, by the block's number and its index in it. */
export interface Ended {
	readonly block: number;
	readonly i: number;
}

/**
 * The microgame whose points show at `moment` of the block on screen, `shown`, the latest view being
 * `view`, or null while one plays, before a block's first one ends, and before the game's first block.
 */
export function endedAt(
	shown: Pick<CambioView, 'block' | 'list'>,
	view: Pick<CambioView, 'last'>,
	moment: Moment,
): Ended | null {
	switch (moment.kind) {
		case 'payoff':
			return { block: shown.block, i: moment.i };
		case 'order':
			return moment.i > 0 ? { block: shown.block, i: moment.i - 1 } : null;
		case 'after':
			return { block: shown.block, i: shown.list.length - 1 };
		case 'before': {
			const last = view.last;
			if (last === null) return null;
			const length = Math.max(0, ...Object.values(last.extra).map((row) => row.length));
			return length > 0 ? { block: last.block, i: length - 1 } : null;
		}
		case 'play':
			return null;
	}
}

/**
 * Each player's points in the `ended` microgame, by id, where they're known: from the latest view's
 * `extra` while its block is that one, or its `last.extra` once that one closed; the player `you`'s
 * from their private view where the public one doesn't say it yet.
 */
export function extrasOf(
	view: Pick<CambioView, 'block' | 'extra' | 'last'>,
	own: CambioPrivateView,
	you: string,
	ended: Ended,
): Readonly<Record<string, number>> {
	const { block, i } = ended;
	const rows =
		view.block === block ? view.extra : view.last?.block === block ? view.last.extra : null;
	if (rows === null) return {};
	const extras: Record<string, number> = {};
	for (const [id, row] of Object.entries(rows)) {
		const extra = row[i] ?? null;
		if (extra !== null) extras[id] = extra;
	}
	const mine = own !== null && own.block === block ? (own.results[i] ?? null) : null;
	if (mine !== null && extras[you] === undefined) extras[you] = mine.extra;
	return extras;
}
