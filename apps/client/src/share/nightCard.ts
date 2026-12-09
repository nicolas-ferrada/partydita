// What the postcard of the night shows, before it's laid out: its title in the game's words, the date
// the night began in the language on screen, who won the night, the night's best three, everyone else who played, every
// award with who took it, and the app's line. Nothing else: never the room's code, an id, nor anything
// a player wrote but their name. A layout draws it (postcard.ts).
import {
	SHARED_PLACES,
	type SharedAward,
	type SharedNight,
	type SharedPerson,
	type SharedPlace,
} from '@partydita/game-kit/share';

export interface NightCard {
	/** What the night is called, as "Game night". */
	readonly title: string;
	/** The day it began, in the language on screen. */
	readonly date: string;
	/** Who won it, in the game's words, or none where nobody did. */
	readonly champion?: string;
	/** Its best three, best first. */
	readonly podium: readonly SharedPlace[];
	/** Everyone else who played, in the night's table's order. */
	readonly others: readonly SharedPerson[];
	/** Every award, in the ceremony's order. */
	readonly awards: readonly SharedAward[];
	/** The app's line, which says where to play, and goes with the image as its text. */
	readonly line: string;
	/** The app's name, where its logo can't show. */
	readonly app: string;
}

/** The day `ms` falls on, on the device's calendar, as `locale` writes it whole. */
export function dayOf(ms: number, locale: string): string {
	return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', day: 'numeric' }).format(
		ms,
	);
}

/** The card of `night`, with its best three and the app's words. */
export function nightCardOf(
	night: SharedNight,
	podium: readonly SharedPlace[],
	words: { readonly locale: string; readonly line: string; readonly app: string },
): NightCard {
	const top = podium.slice(0, SHARED_PLACES);
	const onPodium = new Set(top.map(({ id }) => id));
	return {
		title: night.title,
		date: dayOf(night.since, words.locale),
		...(night.champion === undefined ? {} : { champion: night.champion }),
		podium: top,
		others: night.group.filter(({ id }) => !onPodium.has(id)),
		awards: night.awards,
		line: words.line,
		app: words.app,
	};
}

/** Everyone whose face the postcard shows: the podium's, then everyone else's. */
export function nightPeopleOf(card: NightCard): readonly SharedPerson[] {
	return [...card.podium, ...card.others].map(({ id, name, avatar }) => ({ id, name, avatar }));
}

/** Every text the postcard draws, for the font to load the letters they need. */
export function nightTextsOf(card: NightCard): string {
	return [
		card.title,
		card.date,
		card.champion ?? '',
		card.line,
		card.app,
		...card.podium.flatMap(({ name, points, place }) => [name, points, String(place)]),
		...card.others.map(({ name }) => name),
		...card.awards.flatMap(({ title, winners }) => [title, ...winners.map(({ name }) => name)]),
	].join(' ');
}
