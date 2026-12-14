// A profile's numbers as the screens say them, each as the server sent it, in the language on screen
// and its number format: how many games and wins, how many coins, the favorite game and a game's own
// line, its best as the registry says that game's best reads. A game is named by the registry, and
// one this app doesn't have is "Another game"; its color is its tile's.
import type { PaletteColor } from '@partydita/game-kit/palette';
import { cambioReachedOf, type GameTotals } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { gameEntry, gameNameOf, type GameRegistry } from '../gameHost/registry';

type Texts = Pick<I18n, 'locale' | 't'>;

/** A game's name: the registry's, or "Another game" for one this app doesn't have. */
export function gameTitle(i18n: Texts, games: GameRegistry, id: string): string {
	return gameNameOf(games, id)?.[i18n.locale] ?? i18n.t('profile.anotherGame');
}

/** A game's color, its tile's in the registry, or none for one this app doesn't have. */
export function gameColor(games: GameRegistry, id: string): PaletteColor | undefined {
	return gameEntry(games, id)?.card.color;
}

export { coinsOf } from './coins';

/** "12 games · 3 won". */
export function gamesLine(i18n: Pick<I18n, 't'>, played: number, won: number): string {
	return `${gamesOf(i18n, played)} · ${wonOf(i18n, won)}`;
}

/** "12 games". */
export function gamesOf(i18n: Pick<I18n, 't'>, games: number): string {
	return games === 1 ? i18n.t('profile.gamesOne') : i18n.t('profile.games', { count: games });
}

/** "Favorite: Trivia", or nothing where there's no favorite. */
export function favoriteLine(
	i18n: Texts,
	games: GameRegistry,
	favorite: string | null,
): string | undefined {
	return favorite === null
		? undefined
		: i18n.t('profile.favorite', { game: gameTitle(i18n, games, favorite) });
}

/**
 * A game's line: "3 played · 1 won · best 2,710", or for a game whose best says how far the player
 * got, as ¡Cambio!'s, "best: microgame 21".
 */
export function gameLine(
	i18n: Pick<I18n, 't'>,
	games: GameRegistry,
	totals: Pick<GameTotals, 'game' | 'played' | 'won' | 'best'>,
): string {
	const played =
		totals.played === 1
			? i18n.t('profile.playedOne')
			: i18n.t('profile.played', { count: totals.played });
	const best =
		gameEntry(games, totals.game)?.best === 'reached'
			? i18n.t('profile.bestReached', { count: cambioReachedOf(totals.best) })
			: i18n.t('profile.best', { points: totals.best });
	return `${played} · ${wonOf(i18n, totals.won)} · ${best}`;
}

/** "3 won". */
function wonOf(i18n: Pick<I18n, 't'>, won: number): string {
	return won === 1 ? i18n.t('profile.wonOne') : i18n.t('profile.won', { count: won });
}
