// What the card after a game says, in the production client's words, each part only where the news
// says so, with the server's numbers as they came: what the player's game gave them, and who else
// went up a level, one by name or several joined as a podium joins them. What a Daily Trivia gave
// the player is said the same way, on its result.
import { namesList } from '@partydita/game-kit/names';
import { rankOf, type Progress } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { achievementName } from './achievementTexts';
import { raisedLevel, type LevelUp } from './afterGameNews';
import { rankName } from './level';
import { coinsOf } from './numbers';

/** What the card says of the player's own game, each part null where the news doesn't say it. */
export interface MineLines {
	/** "+12 XP". */
	readonly xp: string;
	/**
	 * The coins it gave, by a coin: "+6" for the eyes, and "6 coins" for screen readers, where the
	 * server says it gave any.
	 */
	readonly coins: { readonly text: string; readonly label: string } | null;
	/** "You reached level 5!", on a level up. */
	readonly levelUp: string | null;
	/** "×2 for the Daily Trivia: +12 XP", where the server says the Daily Trivia doubled some. */
	readonly daily: string | null;
	/** "New rank: Silver! Your photo gets a new frame.", where the level up changed the rank. */
	readonly newRank: string | null;
	/** "You're a Founder now!", where the server says the game made the player one. */
	readonly founder: string | null;
	/** Where the player could keep it by signing in, as a guest. */
	readonly guest: string | null;
	/** "Achievement: Detective", each one the game unlocked, in the server's order. */
	readonly achievements: readonly { readonly id: string; readonly text: string }[];
	/** The XP into the level the bar fills from: none after a level up. */
	readonly was: number;
}

/** What the card says of what the player's game gave them; `guest` where they could keep it. */
export function mineLines(i18n: Pick<I18n, 't'>, progress: Progress, guest: boolean): MineLines {
	const up = raisedLevel(progress);
	const rank = rankOf(progress.level);
	return {
		xp: i18n.t('afterGame.xp', { xp: progress.xp }),
		coins:
			progress.coins === undefined || progress.coins <= 0
				? null
				: {
						text: i18n.t('afterGame.coins', { count: progress.coins }),
						label: coinsOf(i18n, progress.coins),
					},
		levelUp: up ? i18n.t('afterGame.levelUp', { level: progress.level }) : null,
		daily: progress.daily === undefined ? null : i18n.t('afterGame.daily', { xp: progress.daily }),
		newRank:
			up && rank !== rankOf(progress.levelFrom)
				? i18n.t('afterGame.newRank', { rank: rankName(i18n, rank) })
				: null,
		founder: progress.founder === true ? i18n.t('afterGame.founder') : null,
		guest: guest ? i18n.t('afterGame.guest') : null,
		achievements: progress.unlocked.map((id) => ({
			id,
			text: i18n.t('afterGame.achievement', { name: achievementName(i18n, id) }),
		})),
		// Only where the bar starts its fill, as the production client's, never shown as a number.
		was: up ? 0 : progress.into - progress.xp,
	};
}

/** "Beto reached level 8", or "Ana, Beto and Caro leveled up"; null with nobody. */
export function othersLine(i18n: Pick<I18n, 't'>, others: readonly LevelUp[]): string | null {
	const [one] = others;
	if (one === undefined) return null;
	if (others.length === 1) {
		return i18n.t('afterGame.otherLevelUp', { name: one.name, level: one.level });
	}
	const names = namesList(
		others.map(({ name }) => name),
		i18n.t('afterGame.and'),
	);
	return i18n.t('afterGame.othersLevelUp', { names });
}
