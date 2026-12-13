// The ways out of a public room, which keeps its language: to a public room in another language,
// the app's language switched to it, and to the player's own room. The lobby's language chip offers
// a room in each other language; the settings, under the language picker, a room in the one picked,
// while it isn't the room's; and the room's panel, a room in each other language the build offers,
// the server too once it says how many play in each, and, where home is the player's own room, that
// room. From a private room, the panel alone offers a public room in each language the build offers,
// the one on screen first, and asks first where someone else is in the room, as a code does. A press
// looks for its room while the player stays, one look at a time, and moves them there at once, in
// any phase, the room they leave told first, as Leave tells it: from the settings and the panel,
// standing up from the table first, and from the chip, at its table, where the next room's lobby
// shows. Where none comes, why is said where the press was, whose way goes again, and the server's
// maintenance shows its screen. The ways by language never show in streamer mode, as the start
// keeps streamers at home; the way to the own room does. Moving is the player's alone, so they're
// anyone's in the room, seated or in its audience. Inside an Activity, home is the call's room,
// which has its own way back, so there's no way to an own room; and a private room there has no
// ways, as the public offer's card is the way to strangers there.
import type { Locale, RoomConnection, RoomConnectionState } from '@partydita/core';
import type { GoToFailure, Readable } from '@partydita/game-kit';
import type { ContentLocale } from '@partydita/protocol';
import { followStay } from './followStay';
import { createStore } from './gameHost/store';
import type { Step } from './maintenance';
import { moveAway } from './moveAway';
import type { PeopleCounts } from './publicPeople';
import { othersHere, type Found, type Home, type RoomFailure, type Rooms } from './rooms';
import type { StreamerMode } from './streamerMode';
import type { Views } from './views';

/** Where a way was pressed, where why it went nowhere is said. */
export type Place = 'chip' | 'settings' | 'panel';

/** Where a way goes: a public room in a language, or the player's own room. */
export type Destination = ContentLocale | 'mine';

/** A way, as a place shows it: where it goes, whether its room is on its way, and why none came. */
export interface ShownWay {
	readonly to: Destination;
	readonly finding: boolean;
	readonly failure?: RoomFailure;
}

/** The last press on a way in this stay, and where it was. */
export interface Look extends ShownWay {
	readonly place: Place;
}

/** What the ways stand on: a snapshot, replaced whole by the next one. */
export interface WaysState {
	/** The language of the public room the player is in, as the stay last had it: none out of one. */
	readonly room?: ContentLocale;
	/**
	 * In a private room, as the stay last had it, where it has ways to public rooms: never inside an
	 * Activity, whose home is the call's room.
	 */
	readonly privateRoom?: true;
	/** Streamer mode, which keeps the ways by language away. */
	readonly streaming: boolean;
	readonly look?: Look;
}

/** The settings' way, while it shows: the public room's language, and the way to the one picked. */
export interface SettingsWay extends ShownWay {
	readonly room: ContentLocale;
	readonly to: ContentLocale;
}

/** A way to a public room in a language, as the room's panel shows it, with how many play in it. */
export interface LanguageWay extends ShownWay {
	readonly to: ContentLocale;
	/** How many play in public rooms in it now, while that's known. */
	readonly people?: number;
}

/** The room's panel's ways, while they show. */
export interface PanelWays {
	/**
	 * A public room in each other language the build offers, or from a private room in each one:
	 * none in streamer mode.
	 */
	readonly languages: readonly LanguageWay[];
	/** The player's own room, where home is it. */
	readonly mine?: ShownWay;
}

const OUT: WaysState = { streaming: false };

/** The way to `to`, as `place` shows it, by the last look. */
function shownWay(look: Look | undefined, place: Place, to: Destination): ShownWay {
	if (look?.place !== place || look.to !== to) return { to, finding: false };
	return look.failure === undefined
		? { to, finding: look.finding }
		: { to, finding: look.finding, failure: look.failure };
}

/**
 * The settings' way, with `picked` the language on screen: a public room in it, while the player is
 * in a public room in another, out of streamer mode.
 */
export function settingsWay(state: WaysState, picked: ContentLocale): SettingsWay | undefined {
	const { room } = state;
	if (room === undefined || room === picked || state.streaming) return undefined;
	return { ...shownWay(state.look, 'settings', picked), room, to: picked };
}

/**
 * The room's panel's ways, with `offered` the languages the build offers, `home` where the player
 * goes home, `people` how many play in public rooms in each language, where that's known, and
 * `onScreen` the language on screen: in a public room, a room in each of them but its own, out of
 * streamer mode, and the player's own room, where home is it; in a private room that has ways
 * (`privateRoom`), out of streamer mode, a public room in each of them, the one on screen first,
 * and no own room, which that room may well be. A language the counts leave out isn't one the
 * server offers public rooms in, so it has no way; with no counts, each language the build offers
 * has one, with no count.
 */
export function panelWays(
	state: WaysState,
	offered: readonly ContentLocale[],
	home: Home,
	people?: PeopleCounts,
	onScreen?: ContentLocale,
): PanelWays | undefined {
	const { room, look } = state;
	if (room === undefined && state.privateRoom !== true) return undefined;
	// A public room's in the build's order, as they always were.
	const order =
		room === undefined && onScreen !== undefined && offered.includes(onScreen)
			? [onScreen, ...offered.filter((locale) => locale !== onScreen)]
			: offered;
	const languages = state.streaming
		? []
		: order
				.filter((locale) => locale !== room && (people === undefined || locale in people))
				.map((to): LanguageWay => {
					const count = people?.[to];
					const way = { ...shownWay(look, 'panel', to), to };
					return count === undefined ? way : { ...way, people: count };
				});
	return home === 'mine' && room !== undefined
		? { languages, mine: shownWay(look, 'panel', 'mine') }
		: { languages };
}

/** The reasons a look for a public room gives, as game-kit's chip says them. */
const GO_TO_FAILURES: readonly GoToFailure[] = [
	'failure.offline',
	'failure.wait',
	'room.serversFull',
	'failure.unexpected',
];

/** Why the chip's way went nowhere, in game-kit's words: anything else a look can't say, unexpected. */
export function chipFailure(failure: RoomFailure | undefined): GoToFailure | undefined {
	if (failure === undefined) return undefined;
	return GO_TO_FAILURES.find((known) => known === failure) ?? 'failure.unexpected';
}

export interface PublicWays extends Readable<WaysState> {
	/** A store's subscribe: whether the lobby's chip offers its ways, never in streamer mode. */
	readonly offered: { subscribe(run: (offered: boolean) => void): () => void };
	/**
	 * A press at `place` on the way to `to`: a language's switches the app's language to it. Looks
	 * for its room while the player stays, and moves them there; settles with why none came, where
	 * none did. From a private room with someone else in it, it asks first, and settles at once.
	 * Does nothing out of a room, while a look is on its way, for a language in streamer mode or the
	 * room's own, for an own room that isn't home, or from a private room, but from the panel to a
	 * public room where home is the player's own room. Never rejects.
	 */
	go(place: Place, to: Destination): Promise<RoomFailure | undefined>;
}

export interface PublicWaysOptions {
	readonly rooms: Pick<Rooms, 'subscribe' | 'home' | 'findPublic' | 'findMine' | 'move'>;
	/** Where the player looks, which a way from the settings or the panel takes back to the plaza. */
	readonly views: Pick<Views, 'back'>;
	/** The player's streamer mode, which keeps them out of public rooms by language. */
	readonly streamer: Pick<StreamerMode, 'subscribe' | 'on'>;
	/** Switches the language on screen, once its texts are there. */
	readonly setLocale: (locale: Locale) => void;
	/** A move is on its way: what showed the room it leaves closes. */
	readonly onMove: () => void;
	/** A look met the server's maintenance: its screen's "Try again" runs `step`. */
	readonly onMaintenance: (step: Step) => void;
	/** Asks before leaving a private room someone else is in: the question's "Go" runs `then`. */
	readonly ask: (then: () => void) => void;
}

/** For as long as the page lives. */
export function createPublicWays({
	rooms,
	views,
	streamer,
	setLocale,
	onMove,
	onMaintenance,
	ask,
}: PublicWaysOptions): PublicWays {
	// Told only as what it stands on changes, not on every change of the room's view.
	const store = createStore<WaysState>(
		OUT,
		(a, b) =>
			a.room === b.room &&
			a.privateRoom === b.privateRoom &&
			a.streaming === b.streaming &&
			a.look === b.look,
	);
	let stay: RoomConnection | undefined;
	let room: ContentLocale | undefined;
	let privateRoom = false;
	let streaming = streamer.on;
	let look: Look | undefined;
	// Each stay and each look get the next number: what an older one finds is dropped.
	let generation = 0;

	const tell = (): void => {
		store.set({
			...(room === undefined ? {} : { room }),
			...(privateRoom ? { privateRoom } : {}),
			streaming,
			...(look === undefined ? {} : { look }),
		});
	};

	followStay(rooms, (state: RoomConnectionState | undefined, connection) => {
		if (connection !== stay) {
			stay = connection;
			room = undefined;
			privateRoom = false;
			look = undefined;
			generation += 1;
		}
		// While the room opens again, it's as it last was. A public room stays public, in its language.
		if (state !== undefined && 'room' in state) {
			const { view } = state.room;
			room = view.public === true ? view.contentLocale : undefined;
			privateRoom = room === undefined && rooms.home === 'mine';
		}
		tell();
	});

	streamer.subscribe((on) => {
		streaming = on;
		tell();
	});

	/** The room it found, or that it found none, or the server's maintenance. */
	const find = (to: Destination): Promise<Found> =>
		to === 'mine' ? rooms.findMine() : rooms.findPublic(to);

	const ways: PublicWays = {
		subscribe: (run) => store.subscribe(run),
		get state() {
			return store.state;
		},
		offered: {
			subscribe: (run) => streamer.subscribe((on) => run(!on)),
		},
		async go(place, to) {
			if (look?.finding === true) return undefined;
			if (room !== undefined) {
				if (to === 'mine' ? rooms.home !== 'mine' : streaming || to === room) return undefined;
				return leave(place, to);
			}
			if (!privateRoom || place !== 'panel' || to === 'mine' || streaming) return undefined;
			// As a code typed there does: friends, or an audience, aren't left at a stray press.
			const now = stay?.state;
			if (now === undefined || !('room' in now) || !othersHere(now.room)) return leave(place, to);
			ask(() => void leave(place, to));
			return undefined;
		},
	};

	/** Looks for the room `to` while the player stays, and moves them there, or says why not. */
	const leave = async (place: Place, to: Destination): Promise<RoomFailure | undefined> => {
		// At once, as the press asks it, rather than once the room comes: the look doesn't wait for
		// the language's texts, which come meanwhile.
		if (to !== 'mine') setLocale(to);
		const mine = ++generation;
		look = { place, to, finding: true };
		tell();
		const found = await find(to);
		if (mine !== generation) return undefined;
		look = undefined;
		if ('room' in found) {
			tell();
			// Streamer mode, gone on while it looked, keeps the player where they are.
			if (to !== 'mine' && streaming) return undefined;
			onMove();
			const way = to === 'mine' ? 'mine' : 'public';
			// The chip's lobby is at the table, where the next room's lobby then shows.
			if (place === 'chip') rooms.move(found.room, way);
			else moveAway(rooms, views, found.room, way);
			return undefined;
		}
		if ('maintenance' in found) {
			// Looked for again only where the player still stays where they pressed it, with no
			// question again: they answered it.
			onMaintenance(() => (mine === generation ? leave(place, to) : undefined));
			tell();
			return undefined;
		}
		look = { place, to, finding: false, failure: found.failure };
		tell();
		return found.failure;
	};
	return ways;
}
