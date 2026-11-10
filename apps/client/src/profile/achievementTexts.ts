// What an achievement says, by its id, as the production client words it: its name and its hint,
// and one this app doesn't know as a new one, with no hint; and its group's heading.
import type { Locale, Translate } from '@partydita/core';
import { readAchievementId } from '@partydita/protocol';
import type { ListedGame } from '../gameHost/registry';
import type { AchievementGroupId } from './achievements';

/** An achievement's name, or "A new achievement" for one this app doesn't know. */
export function achievementName(t: Translate, id: string): string {
	const known = readAchievementId(id);
	return known === null ? t('achievements.unknown') : t(`achievements.${known}.name`);
}

/** What an achievement takes, or null for one this app doesn't know. */
export function achievementHint(t: Translate, id: string): string | null {
	const known = readAchievementId(id);
	return known === null ? null : t(`achievements.${known}.hint`);
}

/**
 * A group's heading: "The whole pack", a game's name in `locale`, as the registry's `games` name
 * it, "Daily Trivia", or, for those this app doesn't know or a game it doesn't list, "More
 * achievements".
 */
export function achievementGroupTitle(
	t: Translate,
	locale: Locale,
	games: readonly ListedGame[],
	group: AchievementGroupId | null,
): string {
	if (group === 'pack') return t('achievements.group.pack');
	if (group === 'daily') return t('achievements.group.daily');
	const game = group === null ? undefined : games.find(({ id }) => id === group);
	return game ? game.entry.name[locale] : t('achievements.group.more');
}
