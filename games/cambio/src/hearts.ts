// The strip of hearts beside the stage, from the views: each player's hearts with 3 or more, the
// player first, or the pair's shared ones with 2. The public view's count may lag a moment behind
// the player's own verdicts, which the private view brings first: a failure of theirs it already
// says shows at once, as the heart the room took for it, rather than a moment later.
import type { CambioPrivateView, CambioView } from '@partydita/protocol';

/** One player's place in the strip. */
export interface HeartRow {
	readonly id: string;
	readonly hearts: number;
	/** Out of the game: no hearts left, or fallen in it as the view says. */
	readonly out: boolean;
	readonly you: boolean;
}

/** The strip: each player's hearts, or the pair's. */
export type HeartStrip =
	| { readonly mode: 'last'; readonly max: number; readonly rows: readonly HeartRow[] }
	| {
			readonly mode: 'duo';
			readonly max: number;
			readonly hearts: number;
			readonly players: readonly string[];
	  };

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

/** The strip as the views have it, for the player `you`. */
export function stripOf(
	view: Pick<
		CambioView,
		'mode' | 'players' | 'maxHearts' | 'hearts' | 'shared' | 'out' | 'block' | 'results' | 'sudden'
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
	return {
		mode: 'last',
		max: view.maxHearts,
		rows: ordered.map((id) => {
			const hearts = id === you ? after(view.hearts[id] ?? 0) : (view.hearts[id] ?? 0);
			return { id, hearts, out: hearts === 0 || view.out[id] !== undefined, you: id === you };
		}),
	};
}

/** Hearts by id as the strip shows them, the pair's under `pair`, to tell which ones dropped. */
export function heartsBy(strip: HeartStrip, pair = 'pair'): Readonly<Record<string, number>> {
	return strip.mode === 'duo'
		? { [pair]: strip.hearts }
		: Object.fromEntries(strip.rows.map((row) => [row.id, row.hearts]));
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
