// The night as the image to share shows it: the night's table's best three, by their position in the
// server's order, with their night's points, and the award the server features, as the production
// client's card; and the whole night, for its postcard: its title, when it began, everyone at the
// night's table, in its order, and every award, each as the ceremony showed it: its icon, its game,
// its title, its line, and who took it; and who won the night, where the view names a champion.
// Never what an award quotes: the image names players only.
import {
	SHARED_PLACES,
	sharedPodium,
	type SharedAward,
	type SharedResult,
} from '@partydita/game-kit';
import type { Award, AwardsPhaseViews } from '@partydita/protocol';
import { gameOf, lookOf } from './look';
import type { Play } from './play';
import { championOf, placesOf } from './table';

type Who = Pick<Play, 't' | 'games' | 'nameOf' | 'seatOf'>;

/** The night's image, from the table's view, in the language of `who`'s texts. */
export function nightShared(view: AwardsPhaseViews['table'], who: Who): SharedResult {
	const person = (id: string) => ({
		id,
		name: who.nameOf(id),
		avatar: who.seatOf(id)?.avatar ?? null,
	});
	const podium = sharedPodium(placesOf(view.table), {
		nameOf: who.nameOf,
		avatarOf: (id) => person(id).avatar,
		points: (count) => who.t('points', { count }),
	});
	// The postcard names every winner of a tie, as the ceremony does; the featured award's card, as
	// many as the podium's places.
	const shared = (award: Award, most = award.winners.length): SharedAward => {
		const { icon, teases, title, line } = lookOf(who.t, award);
		return {
			icon,
			teases,
			game: gameOf(who.t, who.games, award.game),
			title,
			line,
			winners: award.winners.slice(0, most).map(person),
		};
	};
	// Others see it: the champion by name, never as "You".
	const champion = championOf(who.t, view.champion, { nameOf: who.nameOf });
	const night = {
		title: who.t('postcardTitle'),
		since: view.since,
		group: view.table.map(({ id }) => person(id)),
		awards: view.awards.map((award) => shared(award)),
		...(champion === null ? {} : { champion }),
	};
	const featured =
		view.highlight === null ? undefined : view.awards.find(({ id }) => id === view.highlight);
	return featured === undefined
		? { podium, night }
		: { podium, award: shared(featured, SHARED_PLACES), night };
}
