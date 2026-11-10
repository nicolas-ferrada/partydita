// What an achievement says, by its id, as the production client words it: its name and its hint,
// and one this app doesn't know as a new one, with no hint; and its group's heading.
import { readAchievementId } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import type { GameRegistry } from '../gameHost/registry';
import type { AchievementGroupId } from './achievements';
import { gameTitle } from './numbers';

/** An achievement's name, or "A new achievement" for one this app doesn't know. */
export function achievementName(i18n: Pick<I18n, 't'>, id: string): string {
	const known = readAchievementId(id);
	return known === null ? i18n.t('achievements.unknown') : i18n.t(`achievements.${known}.name`);
}

/** What an achievement takes, or null for one this app doesn't know. */
export function achievementHint(i18n: Pick<I18n, 't'>, id: string): string | null {
	const known = readAchievementId(id);
	return known === null ? null : i18n.t(`achievements.${known}.hint`);
}

/**
 * A group's heading: "The whole pack", a game's name as the registry names it, or "Another game" for
 * one it doesn't have, "Daily Trivia", or "More achievements" for those this app doesn't know.
 */
export function achievementGroupTitle(
	i18n: Pick<I18n, 'locale' | 't'>,
	games: GameRegistry,
	group: AchievementGroupId | null,
): string {
	if (group === null) return i18n.t('achievements.group.more');
	if (group === 'pack') return i18n.t('achievements.group.pack');
	if (group === 'daily') return i18n.t('achievements.group.daily');
	return gameTitle(i18n, games, group);
}
