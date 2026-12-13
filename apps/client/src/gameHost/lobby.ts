// A game's lobby, wherever the game is launched from: its module loads, a chunk of its own, and its
// lobby is mounted in the element the place gives it, given the room's lobby as far as it needs it,
// the room's actions, its texts and game-kit's, the server's clock, what the game keeps on the
// device, Back while a layer of its own shows, Enter and a controller's A for its Start, the game's
// picture, its name and its card's line, and the other games by name, until the place lets it go.
// The room's lobby is the room's view and who's online, as the stay keeps them, and in a public
// room, the way to one in another language while the app offers it, and while it counts down, who
// arrived meanwhile, for a few seconds. A module that failed to load, or a lobby to mount, says
// so, and loads or mounts again on "Try again"; a module a newer build took away, once the version
// watch has answered, says a new version is ready instead.
import {
	fetchChunk,
	type Locale,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
	type VersionCheck,
} from '@partydita/core';
import type {
	GameModule,
	KitTranslate,
	LobbyContext,
	LobbySnapshot,
	MountedLobby,
	Readable,
} from '@partydita/game-kit';
// Its own module, so that the entry takes none of game-kit's components with it.
import { FORGETFUL } from '@partydita/game-kit/memory';
import type { ContentLocale } from '@partydita/protocol';
import { membersOf } from '../roomMembers';
import { mayLead } from './mayLead';
import type { GameMemories } from './memory';
import { otherGames } from './otherGames';
import type { GameRegistry, ListedGame } from './registry';
import { createStore, type Store } from './store';
import { gameTranslator } from './texts';

/**
 * The room's lobby, as the lobby of the game the room names by `game` draws it, its words in one of
 * `contentLocales` for the host to pick, the languages the build offers, and in a public room, the
 * way to a room in another of them, `goToLocale`, where the app offers it now, and while it counts
 * down, who `arrived` meanwhile, for a few seconds.
 */
export function lobbySnapshot(
	room: RoomSnapshot,
	game: string,
	contentLocales: readonly ContentLocale[],
	goToLocale?: LobbySnapshot['goToLocale'],
	arrived?: string,
): LobbySnapshot {
	const { view } = room;
	const members = membersOf(room);
	const bots = members.filter((member) => member.bot).length;
	return {
		selected: view.selectedGame,
		contentLocale: view.contentLocale,
		contentLocales,
		// A public room says so, and keeps the language it opened in, which the server refuses to
		// change: the way out is to a public room in another.
		...(view.public === true ? { localeFixed: true, public: true } : {}),
		...(view.public === true && goToLocale ? { goToLocale } : {}),
		// While the room counts down to start the game by itself, as only a public room does.
		...(view.startAt !== undefined ? { startAt: view.startAt } : {}),
		...(view.startAt !== undefined && arrived !== undefined ? { arrived } : {}),
		mayStart: mayLead(room),
		members,
		bots: view.bots
			? { more: bots < view.bots.max, watch: view.bots.humansOnly.includes(game) }
			: null,
	};
}

/**
 * How a game's lobby shows: its module loading, failed to load or to mount, its module gone with a
 * newer build (`outdated`), or mounted.
 */
export type LobbyShown = 'loading' | 'failed' | 'outdated' | 'shown';

/** A game's lobby, launched for one stay in the room. */
export interface LaunchedLobby {
	/** A store's subscribe: calls `run` with how the lobby shows, now and on every change. */
	subscribe(run: (state: LobbyShown) => void): () => void;
	readonly state: LobbyShown;
	/**
	 * Mounts the lobby in `target` once the game's module is in, and the stay has a room. Returns the
	 * function that takes it away, as the place lets it go.
	 */
	attach(target: HTMLElement): () => void;
	/**
	 * Loads the game's module again, or mounts its lobby again, after it failed, but not once a newer
	 * build took the module away.
	 */
	retry(): void;
}

/**
 * Launches a game's lobby for one stay in the room, for a place to attach where it shows, which
 * `strip` says, as the lobby draws, whether it shows the games' pictures over it (the lobby's
 * `strip`).
 */
export type LobbyLauncher = (
	game: ListedGame,
	connection: Pick<RoomConnection, 'subscribe' | 'state' | 'act' | 'clock'>,
	strip?: () => boolean,
) => LaunchedLobby;

/** Back for the layers of a game's lobby, such as its rules over it: the last one's takes it. */
export interface LobbyBack {
	/** Takes Back for `onBack` while a layer shows. Returns the function that gives it up. */
	claim(onBack: () => void): () => void;
	/** Back (Escape, B) at the lobby's table: the last layer's, if any, and whether one took it. */
	back(): boolean;
}

/**
 * Start in a game's lobby, for Enter and a controller's A while nothing has the focus, as
 * Play takes them in the plaza: the last claim's.
 */
export interface LobbyStart {
	/** Takes the keys for `onStart` while Start can be pressed. Returns the function that gives them up. */
	claim(onStart: () => void): () => void;
	/** Enter or A at the lobby's table, with nothing focused: the last claim's, and whether one took it. */
	press(): boolean;
}

export function lobbyStart(): LobbyStart {
	// The same as Back's claims: the last one's takes it.
	const claims = lobbyBack();
	return { claim: claims.claim, press: claims.back };
}

export function lobbyBack(): LobbyBack {
	const claims: { readonly onBack: () => void }[] = [];
	return {
		claim(onBack) {
			// Its own entry, so that claiming with the same function twice gives up only one of them.
			const claim = { onBack };
			claims.push(claim);
			return () => {
				const index = claims.indexOf(claim);
				if (index >= 0) claims.splice(index, 1);
			};
		},
		back() {
			const claim = claims[claims.length - 1];
			claim?.onBack();
			return claim !== undefined;
		},
	};
}

export interface LobbyLauncherOptions {
	/** The games this app has, which a lobby is told by name. */
	readonly registry: GameRegistry;
	/** The language on screen, which a game's texts follow. */
	readonly locale: () => Locale;
	/** The languages of the games' words a host may pick, as the build offers them. */
	readonly contentLocales: readonly ContentLocale[];
	/** Game-kit's own pieces' texts, the app's, in the language on screen as it switches. */
	readonly kit: KitTranslate;
	/** Reports why a lobby failed to mount, a mistake in its game, for the error reports to send. */
	readonly report: (error: unknown) => void;
	/** Asked where a game's module didn't come, whether a newer build took it away. */
	readonly version: VersionCheck;
	/** What each game keeps on the device. Nothing is kept when left out. */
	readonly memory?: GameMemories;
	/** Back for the lobbies' own layers. None takes it when left out. */
	readonly back?: LobbyBack;
	/** Enter and A for the lobbies' Start. None takes them when left out. */
	readonly start?: LobbyStart;
	/**
	 * Draws `game`'s picture in `target`, its card's scene whole, until the function returned. A
	 * lobby has none when left out.
	 */
	readonly picture?: (game: ListedGame, target: HTMLElement) => () => void;
	/**
	 * Invites friends to the room the player is in, and settles with what to say of how it went
	 * (the lobby's `invite`). A lobby offers no invite when left out.
	 */
	readonly invite?: () => Promise<string>;
	/**
	 * The way from a public room to one in another language (the lobby's `goToLocale`), where it's
	 * offered now, and on every change. A public room's lobby offers none when left out.
	 */
	readonly elsewhere?: LobbyElsewhere;
	/**
	 * Who arrived while a public room counts down (the lobby's `arrived`), while the app says
	 * it, now and on every change. A lobby says nobody arrived when left out.
	 */
	readonly arrivals?: Pick<Readable<{ readonly arrived?: string } | null>, 'subscribe'>;
}

/** The way from a public room to one in another language, as a lobby's language chip offers it. */
export interface LobbyElsewhere {
	/** A store's subscribe: calls `run` with whether it's offered, now and on every change. */
	readonly offered: { subscribe(run: (offered: boolean) => void): () => void };
	/** Takes the player to a public room in `locale`, and settles with why not, where it doesn't. */
	readonly go: NonNullable<LobbySnapshot['goToLocale']>;
}

const roomOf = (now: RoomConnectionState): RoomSnapshot | undefined =>
	'room' in now ? now.room : undefined;

export function lobbyLauncher({
	registry,
	locale,
	contentLocales,
	kit,
	report,
	version,
	memory = () => FORGETFUL,
	back = lobbyBack(),
	start = lobbyStart(),
	picture,
	invite,
	elsewhere,
	arrivals,
}: LobbyLauncherOptions): LobbyLauncher {
	const games = otherGames(registry, locale);
	const launch = (
		game: ListedGame,
		connection: Pick<RoomConnection, 'subscribe' | 'state' | 'act' | 'clock'>,
		strip?: () => boolean,
	): LaunchedLobby => {
		const state = createStore<LobbyShown>('loading');
		let module: GameModule | undefined;
		let loading = false;
		let target: HTMLElement | undefined;
		let mounted: MountedLobby | undefined;
		// The room's lobby, once the stay has a room, and the room it was read from.
		let lobby: Store<LobbySnapshot> | undefined;
		let seen: RoomSnapshot | undefined;

		const mount = (): void => {
			if (!module || !target || !lobby || mounted) return;
			const context: LobbyContext = {
				room: lobby,
				act: (action) => connection.act(action),
				t: gameTranslator(module.texts, locale),
				kit,
				clock: connection.clock,
				memory: memory(game.id),
				claimBack: (onBack) => back.claim(onBack),
				claimStart: (onStart) => start.claim(onStart),
				...(picture && { picture: (element: HTMLElement) => picture(game, element) }),
				...(invite && { invite }),
				get strip() {
					return strip?.() ?? false;
				},
				// Read as the lobby draws it, so that it follows the language on screen.
				get heading() {
					return {
						name: game.entry.name[locale()],
						line: game.entry.card.line[locale()],
						recommended: game.entry.recommended === true,
					};
				},
				games,
			};
			try {
				mounted = module.mountLobby(target, context);
				state.set('shown');
			} catch (error) {
				state.set('failed');
				report(error);
			}
		};

		// Whether the way to a public room in another language is offered now, and who arrived while
		// it counts down, while the app says it.
		let offered = false;
		let arrived: string | undefined;

		const read = (room: RoomSnapshot): void => {
			const next = lobbySnapshot(
				room,
				game.id,
				contentLocales,
				offered ? elsewhere?.go : undefined,
				arrived,
			);
			if (lobby) lobby.set(next);
			else lobby = createStore(next);
			mount();
		};

		const follow = (now: RoomConnectionState): void => {
			const room = roomOf(now);
			// While the room opens again, its lobby is as it last was.
			if (room === undefined || room === seen) return;
			seen = room;
			read(room);
		};

		const offer = (now: boolean): void => {
			if (now === offered) return;
			offered = now;
			if (seen) read(seen);
		};

		const hear = (now: { readonly arrived?: string } | null): void => {
			if (now?.arrived === arrived) return;
			arrived = now?.arrived;
			if (seen) read(seen);
		};

		const load = (): void => {
			loading = true;
			state.set('loading');
			void fetchChunk(() => game.entry.load(), version).then((fetched) => {
				loading = false;
				if (fetched.kind === 'came') {
					module = fetched.module;
					mount();
				} else {
					state.set(fetched.kind === 'outdated' ? 'outdated' : 'failed');
				}
			});
		};

		return {
			subscribe: state.subscribe,
			get state() {
				return state.state;
			},
			attach(element) {
				target = element;
				const stopOffer = elsewhere?.offered.subscribe(offer);
				const stopArrivals = arrivals?.subscribe(hear);
				const stop = connection.subscribe(follow);
				if (!module && !loading) load();
				mount();
				return () => {
					stopOffer?.();
					stopArrivals?.();
					stop();
					if (target === element) target = undefined;
					const gone = mounted;
					mounted = undefined;
					gone?.unmount();
				};
			},
			retry() {
				if (state.state !== 'failed') return;
				if (module) mount();
				else load();
			},
		};
	};
	return launch;
}
