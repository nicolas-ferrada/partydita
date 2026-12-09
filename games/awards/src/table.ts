// The night's table as the screen lays it out, as the production client's: each row in the server's
// order, which sorts it, numbered by its position in it, never a shared place; the awards each row
// took of those this ceremony gave, by their look and their game, of which it shows the first few
// icons and how many more; the games and wins under each one's name; and the night's champion, as
// the view names them. Every number is the view's, and so is who won the night.
import { namesList, type GameTranslate, type Standing } from '@partydita/game-kit';
import type { Award, AwardsRow } from '@partydita/protocol';
import { gameOf, lookOf, type AwardLook } from './look';
import type { Play } from './play';
import type { en } from './texts/en';

/** The icons a row shows of the awards it took, as the production client's: the rest is "+N". */
export const ICONS_SHOWN = 3;

/** An award a row took, as the table shows it: its icon and title, and the game it's about. */
export interface AwardMark extends Pick<AwardLook, 'icon' | 'teases' | 'title'> {
	readonly id: string;
	readonly game: string;
}

/**
 * Everyone on the table, in the server's order, with their night's points and their position in
 * that order as their place, from 1: two with the same points still take two places.
 */
export function placesOf(table: readonly AwardsRow[]): readonly Standing[] {
	return table.map(({ id, points }, at) => ({ id, total: points, place: at + 1, tied: false }));
}

/**
 * The awards `row` took, in its order, of the ceremony's `awards`: an id the ceremony didn't give
 * isn't one to show.
 */
export function awardsOf(
	row: Pick<AwardsRow, 'awards'>,
	awards: readonly Award[],
): readonly Award[] {
	return row.awards.flatMap((id) => awards.find((award) => award.id === id) ?? []);
}

/**
 * The awards `row` took of the ceremony's `awards`, in its order, as the table shows them in the
 * language of `t`, with the other games named as `games` names them.
 */
export function marksOf(
	row: Pick<AwardsRow, 'awards'>,
	awards: readonly Award[],
	{ t, games }: Pick<Play, 't' | 'games'>,
): readonly AwardMark[] {
	return awardsOf(row, awards).map((award) => {
		const { icon, teases, title } = lookOf(t, award);
		return { id: award.id, icon, teases, title, game: gameOf(t, games, award.game) };
	});
}

/** The first of a row's `awards` it shows as icons, and how many more it took. */
export function iconsOf<T>(awards: readonly T[]): {
	readonly shown: readonly T[];
	readonly more: number;
} {
	return { shown: awards.slice(0, ICONS_SHOWN), more: Math.max(0, awards.length - ICONS_SHOWN) };
}

/** "7 games · 4 wins" under a name, as the production client words each count. */
export function lineOf(t: GameTranslate<typeof en>, { played, wins }: AwardsRow): string {
	const games = played === 1 ? t('tableGamesOne') : t('tableGames', { count: played });
	const won =
		wins === 0
			? t('tableWinsNone')
			: wins === 1
				? t('tableWinsOne')
				: t('tableWins', { count: wins });
	return t('tableLine', { games, wins: won });
}

/**
 * Who won the night, as the night's table heads it and its postcard says it: the view's champion,
 * by name, several sharing it, or "You" where it's the player alone; null where the view names none,
 * as when nobody scored or from a ceremony from before the night had a champion. `you` is left out
 * for the postcard, which others see.
 */
export function championOf(
	t: GameTranslate<typeof en>,
	champion: readonly string[] | null | undefined,
	{ nameOf, you }: { readonly nameOf: (id: string) => string; readonly you?: string | undefined },
): string | null {
	if (!champion || champion.length === 0) return null;
	if (champion.length === 1 && champion[0] === you) return t('championYou');
	const names = namesList(champion.map(nameOf), t('and'));
	return champion.length === 1 ? t('champion', { names }) : t('champions', { names });
}
