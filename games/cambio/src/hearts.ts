// The strip of hearts beside the stage, from the views: each player's hearts with 3 or more, the
// player first, or the pair's shared ones with 2; and as a round of the Zapping, which has no hearts,
// each player's tally in their place: their verdict on each of the round's microgames, which says how
// many it has. The public view's count may lag a moment behind the player's own verdicts, which the
// private view brings first: a failure of theirs it already says shows at once, as the heart the room
// took for it, rather than a moment later, and so does each of their verdicts in a round's tally.
import type { CambioPrivateView, CambioVerdict, CambioView } from '@partydita/protocol';

/** One player's place in the strip. */
export interface HeartRow {
	readonly id: string;
	readonly hearts: number;
	/** Out of the game: no hearts left, or fallen in it as the view says. */
	readonly out: boolean;
	readonly you: boolean;
}

/** One player's place in a Zapping round's strip: their verdict on each of its microgames. */
export interface TallyRow {
	readonly id: string;
	/** In the block's order: 1 passed, 0 failed, null not yet. */
	readonly verdicts: readonly CambioVerdict[];
	readonly you: boolean;
}

/** The strip: each player's hearts, the pair's, or as a round of the Zapping, each one's tally. */
export type HeartStrip =
	| { readonly mode: 'last'; readonly max: number; readonly rows: readonly HeartRow[] }
	| {
			readonly mode: 'duo';
			readonly max: number;
			readonly hearts: number;
			readonly players: readonly string[];
	  }
	| { readonly mode: 'zapping'; readonly rows: readonly TallyRow[] };

/**
 * How many of the player's own failures this block their private view says, which the public view's
 * verdicts don't show yet.
 */
export function unshownFails(
	view: Pick<CambioView, 'block' | 'results'>,
	own: CambioPrivateView,
	you: string,
): number {
	if (own === null || own.block !== view.block) return 0;
	const shown = view.results[you] ?? [];
	return own.results.filter((verdict, i) => verdict?.ok === false && shown[i] !== 0).length;
}

/**
 * The verdicts of `id` on each of the view's block's microgames, the player's own private ones
 * first, where it has them.
 */
function verdictsOf(
	view: Pick<CambioView, 'block' | 'list' | 'results'>,
	own: CambioPrivateView,
	id: string,
): CambioVerdict[] {
	const mine = own !== null && own.block === view.block ? own.results : [];
	return view.list.map((_, i) => {
		const verdict = mine[i];
		if (verdict !== null && verdict !== undefined) return verdict.ok ? 1 : 0;
		return view.results[id]?.[i] ?? null;
	});
}

/** The strip as the views have it, for the player `you`. */
export function stripOf(
	view: Pick<
		CambioView,
		| 'mode'
		| 'players'
		| 'maxHearts'
		| 'hearts'
		| 'shared'
		| 'out'
		| 'block'
		| 'list'
		| 'results'
		| 'sudden'
	>,
	own: CambioPrivateView,
	you: string,
): HeartStrip {
	const fails = unshownFails(view, own, you);
	// A failure costs one heart, or all of them in sudden death: the room's verdict, already given.
	const after = (hearts: number): number =>
		fails === 0 ? hearts : view.sudden ? 0 : Math.max(0, hearts - fails);
	if (view.mode === 'duo') {
		return {
			mode: 'duo',
			max: view.maxHearts,
			hearts: after(view.shared ?? 0),
			players: view.players,
		};
	}
	const ordered = view.players.includes(you)
		? [you, ...view.players.filter((id) => id !== you)]
		: view.players;
	if (view.mode === 'zapping') {
		return {
			mode: 'zapping',
			rows: ordered.map((id) => ({
				id,
				verdicts: verdictsOf(view, id === you ? own : null, id),
				you: id === you,
			})),
		};
	}
	return {
		mode: 'last',
		max: view.maxHearts,
		rows: ordered.map((id) => {
			const hearts = id === you ? after(view.hearts[id] ?? 0) : (view.hearts[id] ?? 0);
			return { id, hearts, out: hearts === 0 || view.out[id] !== undefined, you: id === you };
		}),
	};
}

/**
 * Hearts by id as the strip shows them, the pair's under `pair`, to tell which ones dropped: none in
 * a round of the Zapping.
 */
export function heartsBy(strip: HeartStrip, pair = 'pair'): Readonly<Record<string, number>> {
	switch (strip.mode) {
		case 'duo':
			return { [pair]: strip.hearts };
		case 'last':
			return Object.fromEntries(strip.rows.map((row) => [row.id, row.hearts]));
		case 'zapping':
			return {};
	}
}

/** How many of a round's microgames a tally's player made. */
export function madeOf(row: Pick<TallyRow, 'verdicts'>): number {
	return row.verdicts.filter((verdict) => verdict === 1).length;
}

/** Who lost hearts from `before` to `now`, by id, with how many. */
export function heartsLost(
	before: Readonly<Record<string, number>>,
	now: Readonly<Record<string, number>>,
): Readonly<Record<string, number>> {
	return Object.fromEntries(
		Object.entries(now)
			.map(([id, hearts]): [string, number] => [id, (before[id] ?? hearts) - hearts])
			.filter(([, lost]) => lost > 0),
	);
}
