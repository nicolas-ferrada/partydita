// The night as the image to share shows it, as the production client's: the night's table's best
// three, by their position in the server's order, with their night's points, and the award the server
// features, as the ceremony showed it: its icon, its game, its title, its line, and who took it.
// Never what an award quotes: the image names players only.
import { SHARED_PLACES, sharedPodium, type SharedResult } from '@partydita/game-kit';
import type { AwardsPhaseViews } from '@partydita/protocol';
import { gameOf, lookOf } from './look';
import type { Play } from './play';
import { placesOf } from './table';

type Who = Pick<Play, 't' | 'games' | 'nameOf' | 'seatOf'>;

/** The night's image, from the table's view, in the language of `who`'s texts. */
export function nightShared(view: AwardsPhaseViews['table'], who: Who): SharedResult {
	const avatarOf = (id: string): string | null => who.seatOf(id)?.avatar ?? null;
	const podium = sharedPodium(placesOf(view.table), {
		nameOf: who.nameOf,
		avatarOf,
		points: (count) => who.t('points', { count }),
	});
	const featured =
		view.highlight === null ? undefined : view.awards.find(({ id }) => id === view.highlight);
	if (featured === undefined) return { podium };
	const { icon, teases, title, line } = lookOf(who.t, featured);
	return {
		podium,
		award: {
			icon,
			teases,
			game: gameOf(who.t, who.games, featured.game),
			title,
			line,
			winners: featured.winners
				.slice(0, SHARED_PLACES)
				.map((id) => ({ id, name: who.nameOf(id), avatar: avatarOf(id) })),
		},
	};
}
