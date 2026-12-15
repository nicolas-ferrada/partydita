// The line one who watches a game reads where its controls would be, so that nothing there looks
// pressable. On its own, the game's own line, which says in its own words when they play. As a round
// of a match, only that they watch, in the words of the table's chip, which says they play at the
// match's next round: the game's own words would count its own questions, hands or rounds instead.
import type { ScreenRoom } from './reading';
import type { KitTranslate } from './texts';

export function watchingLineOf(
	screen: Pick<ScreenRoom, 'asRound'>,
	own: string,
	kit: KitTranslate,
): string {
	return screen.asRound ? kit('table.watching') : own;
}
