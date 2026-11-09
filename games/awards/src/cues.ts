// What the ceremony asks of the strip over it, for news this screen saw (`news.ts`). Through each
// drumroll, nothing, since who takes the award is the server's until it's revealed: nobody stands out
// and nobody points. At each reveal, the winners at the table show joy for an award to be proud of,
// and surprise for one that teases, never meanly; and as the night's table comes, the MVP's winners
// at the table show joy. The audience's seat and one who left aren't at the table. The screen says
// all of it in 2D too.
import type { StripCues, StripReaction } from '@partydita/game-kit';
import { teases } from './look';
import type { News } from './news';

/** A reaction that the ceremony's news brings. */
export interface TableReaction {
	readonly ids: readonly string[];
	readonly reaction: StripReaction;
}

/** One reaction for those of `ids` at the table, in their order, or none when there's nobody. */
const reacting = (
	ids: readonly string[],
	atTable: (id: string) => boolean,
	reaction: StripReaction,
): TableReaction[] => {
	const at = ids.filter(atTable);
	return at.length > 0 ? [{ ids: at, reaction }] : [];
};

/** The reactions that `news` brings, of those `atTable` says sit at the table. */
export function reactionsIn(
	{ revealed, table }: News,
	atTable: (id: string) => boolean,
): readonly TableReaction[] {
	if (revealed !== null) {
		return reacting(revealed.winners, atTable, teases(revealed.id) ? 'surprise' : 'joy');
	}
	return table === null ? [] : reacting(table.mvps, atTable, 'joy');
}

/**
 * Follows the screen's news on the strip: give it the news each time it comes, with who sits at the
 * table, and the strip shows each reaction once. It asks for nothing else.
 */
export function cueStrip(
	strip: Pick<StripCues, 'react'>,
): (news: News, atTable: (id: string) => boolean) => void {
	return (news, atTable) => {
		for (const { ids, reaction } of reactionsIn(news, atTable)) strip.react(ids, reaction);
	};
}
