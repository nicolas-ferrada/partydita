// A player's level as the screens say it: "Level 7 · Silver", the level as the server sent it and
// the name of its rank, by the ranks the API documents. Apart from the profile's other pieces, so
// that the account screen, which the entry carries, says it with nothing else of theirs.
import type { MessageKey } from '@partydita/core';
import { rankOf, type Rank } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';

/** Each rank's name. */
const RANK_NAMES = {
	bronze: 'profile.rank.bronze',
	silver: 'profile.rank.silver',
	gold: 'profile.rank.gold',
	platinum: 'profile.rank.platinum',
	diamond: 'profile.rank.diamond',
} as const satisfies Readonly<Record<Rank, MessageKey>>;

/** A rank's name in the language on screen: "Silver". */
export function rankName(i18n: Pick<I18n, 't'>, rank: Rank): string {
	return i18n.t(RANK_NAMES[rank]);
}

/** "Level 7 · Silver": the level, and its rank's name. */
export function levelLine(i18n: Pick<I18n, 't'>, level: number): string {
	return i18n.t('profile.level', { level, rank: rankName(i18n, rankOf(level)) });
}
