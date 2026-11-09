// The night's table as the screen lays it out, as the production client's: each row in the server's
// order, which sorts it, numbered by its position in it, never a shared place; the awards each row
// took of those this ceremony gave, by their look and their game, of which it shows the first few
// icons and how many more; the games and wins under each one's name; and "Back to the lobby" for the
// host who's seated, since the room refuses it from one who only watches. Every number is the view's.
import type { GameTranslate, Standing } from '@partydita/game-kit';
import type { Award, AwardsRow } from '@partydita/protocol';
import { gameOf, lookOf, type AwardLook } from './look';
import type { Play } from './play';
import type { Screen } from './screen';
import type { en } from './texts/en';

/** The icons a row shows of the awards it took, as the production client's: the rest is "+N". */
export const ICONS_SHOWN = 3;

/** How long each row waits after the one before it to come in, as the production client's. */
export const ROW_DELAY_MS = 60;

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

/** "Back to the lobby" shows: only to the host who's seated in the ceremony. */
export function backShows(screen: Pick<Screen, 'hosting' | 'watching'>): boolean {
	return screen.hosting && !screen.watching;
}
