// What the round's result highlights, as the production client does: its clearest buts, as the
// result names them, then the one the table missed most, each the revealed but it names. The server
// picks them; this only finds the buts they are.
import type { RatedBut, RateRoundResult, RateView } from '@partydita/protocol';

/** One of the round's highlights: a clearest clue, or the but the table missed most. */
export interface Highlight {
	readonly kind: 'clear' | 'missed';
	readonly but: RatedBut;
}

/**
 * The round's highlights, the clearest buts first, in the result's order, then the one missed
 * most. One the round's revealed buts don't hold is left out.
 */
export function highlightsOf(
	view: Pick<RateView, 'rated'>,
	result: Pick<RateRoundResult, 'clear' | 'missed'>,
): readonly Highlight[] {
	const named = (kind: Highlight['kind'], id: number): Highlight[] => {
		const but = view.rated.find((each) => each.id === id);
		return but === undefined ? [] : [{ kind, but }];
	};
	return [
		...result.clear.flatMap((id) => named('clear', id)),
		...(result.missed === null ? [] : named('missed', result.missed)),
	];
}
