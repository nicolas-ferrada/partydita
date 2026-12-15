// The game host: while a game this app has runs in the room the player is in, as one of its
// members or in its audience, its module loads by itself, a chunk of its own, and the game is
// mounted in the stage under the strip, given the room as far as it needs it, and Back while a
// layer of its own shows. It stays mounted through the room's changes and its reconnections, and
// a stay that stopped, as it was under the pause but not live, and is mounted anew as the player moves to the
// audience; it's taken away, once its exit has played, when the game ends or the stay does. The same game started again from its podium is a new game,
// mounted anew in the place of the one it ends, which goes at once, out of sight while its exit
// plays. Someone in the audience has no seat at the table, and their game never has the strip. The
// cues the game asks of the strip are kept, and drawn while the strip shows, and the end-of-round
// moment it asks for plays over its screen while the player looks at it, until the phase moves on.
// The screen is told while it says it needs the screen's height, until it lets go or ends. Its
// sounds play through the page's, until it ends, it keeps what it needs on the device, and it's told
// the other games by name. Whether it started while the player was in the room, the room's news
// says, and the game is told, as it's told whether the player's streamer mode is on and they keep
// its secrets in the card, as they switch either. A game this app doesn't have is only said to be
// missing, and the room goes on. The game the registry marks as playing rounds of the others, and it
// alone, is given the way to play one inside its own screen: each round is given what a game is, for
// the round alone, its layers taking Back first and its asks for the height counting with the
// game's, and all of it goes as the round does, or as the match ends. The game running is offered
// sharing its result as an image, while it runs, playing it again from its podium, where the room
// takes it, and the app's family card, which its podium draws while the app shows it, and a round
// of it never is. A module that didn't come is told apart once the version watch has answered: a
// newer build took it away, or the device couldn't connect, and fetching it again may.
import {
	fetchChunk,
	type Locale,
	type RoomConnection,
	type RoomConnectionState,
	type Timers,
	type VersionCheck,
} from '@partydita/core';
import type {
	FamilyCard,
	GameContext,
	GameLocales,
	GameMemory,
	GameSnapshot,
	GameSound,
	GameTexts,
	KitTranslate,
	MountedGame,
	Readable,
	SharedResult,
	StripMoment,
	StripState,
} from '@partydita/game-kit';
// Its own module, so that the entry takes none of game-kit's components with it.
import { FORGETFUL } from '@partydita/game-kit/memory';
import type { Plaza, StripCues, TableId } from '@partydita/plaza';
import {
	playAgain,
	readRoomEvent,
	type RoomEvent,
	type RoomView,
	type ServerMessage,
} from '@partydita/protocol';
import { followStay } from '../followStay';
import { holdsRoom } from '../roomPause';
import { offersAgain, playedAgain } from './again';
import type { Rooms } from '../rooms';
import { EVERY_SECRET_HIDDEN, type SecretGames } from '../secretGames';
import type { StreamerMode } from '../streamerMode';
import { TABLE } from '../tables';
import { layCues, NO_CUES, sameCues } from './cues';
import { exitThen } from './exit';
import type { GameMemories } from './memory';
import { createMomentPlayer, type MomentShown } from './moment';
import { otherGames } from './otherGames';
import {
	gameEntry,
	loadGame,
	type GameEntry,
	type GameRegistry,
	type LoadedGame,
} from './registry';
import { createRounds, type RoundNotes, type Rounds } from './rounds';
import { createScope, type Scope } from './scope';
import { atTable } from './seating';
import { gameSnapshot } from './snapshot';
import { createStore, type Store } from './store';
import { stuntUntil } from './stuntUntil';

/** What the host shows: a snapshot, replaced whole by the next one. */
export type HostState =
	/** No game runs, or none the player is in the room for. */
	| { readonly kind: 'none' }
	/** A game this app doesn't have runs: a card says so, and the room goes on. */
	| { readonly kind: 'missing' }
	/**
	 * A game this app has, played at `table`: its module loading, in but waiting for a stage to
	 * show it in (`came`), failed to load or mount, its module gone with a newer build
	 * (`outdated`), mounted, or its exit playing once it ended.
	 */
	| {
			readonly kind: 'loading' | 'came' | 'failed' | 'outdated' | 'playing' | 'ending';
			readonly table: TableId;
	  };

/**
 * What draws a game's cues on its strip, its reactions and its stunts, and moves its camera in for
 * the end-of-round moment: the plaza, while the strip shows.
 */
export type CueDrawer = Pick<Plaza, 'setCues' | 'react' | 'stunt' | 'endReactions' | 'closeUp'>;

/** The strip over the game, while it shows. */
export interface ShownStrip {
	/** The places of the table's seats from its left to its right (`Plaza.seatsFromLeft`). */
	readonly fromLeft: readonly number[];
	/** What draws the game's cues on it. */
	readonly cues: CueDrawer;
}

export interface GameHost {
	/** A store's subscribe: calls `run` with what the host shows, now and on every change. */
	subscribe(run: (state: HostState) => void): () => void;
	readonly state: HostState;
	/**
	 * Mounts the games in `stage` from now on: the element under the strip, or filling the screen
	 * without one, once it shows them. A game whose module came while there was none waits for it.
	 * Returns the function that lets it go.
	 */
	attach(stage: HTMLElement): () => void;
	/** Loads the game's module again, after it failed to load, but not once a newer build took it. */
	retry(): void;
	/**
	 * Tells the host whether the strip shows over the game, and what draws the game's cues on it, or
	 * null while it doesn't. A drawer let go is cleared of them.
	 */
	showStrip(strip: ShownStrip | null): void;
	/**
	 * Back (Escape, B) while the player looks at `table`: skips the moment that plays over the game
	 * played there, or else goes to the last layer that claimed it (`GameContext.claimBack`) of the
	 * round the game plays, if any, or of the game, and says whether either did.
	 */
	back(table: TableId): boolean;
	/** The end-of-round moment that plays over the game's screen, as the screen draws it, or null. */
	readonly moment: Readable<MomentShown | null>;
	/**
	 * Whether the game running needs the screen's height now: an ask of its own, or of the round it
	 * plays, holds (`GameContext.claimHeight`). The screen decides what that means for its layout.
	 */
	readonly height: Readable<boolean>;
	/**
	 * Tells the host whether the player looks at the game's screen, at its table: a moment plays only
	 * while they do, and one that plays ends as they look away.
	 */
	showGame(shown: boolean): void;
	/**
	 * Skips the moment that plays, at once, as a tap on it, A or Enter do, and says whether one
	 * played.
	 */
	skipMoment(): boolean;
}

export interface GameHostOptions {
	/** The player's stay in a room, followed from its start. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	readonly registry: GameRegistry;
	/** The language on screen, which a game's texts follow. */
	readonly locale: () => Locale;
	/** Game-kit's own pieces' texts, the app's, in the language on screen as it switches. */
	readonly kit: KitTranslate;
	readonly timers: Timers;
	/** A game this app has ended, or the stay it ran in did. */
	readonly onEnd?: () => void;
	/** Reports why a game failed to mount, a mistake in it, for the error reports to send. */
	readonly report: (error: unknown) => void;
	/**
	 * Whether the player asks for less motion now: the moment then shows as a card, and the strip
	 * doesn't grow for it. Never when left out.
	 */
	readonly reducedMotion?: () => boolean;
	/** The page's sound, which a game plays its effects through. Silence when left out. */
	readonly sound?: GameSound;
	/** What each game keeps on the device. Nothing is kept when left out. */
	readonly memory?: GameMemories;
	/** What game-kit's own pieces keep on the device, for every game. Nothing when left out. */
	readonly kitMemory?: GameMemory;
	/**
	 * The player's streamer mode, which a game's snapshot says, now and as it's switched, where the
	 * player keeps the game's secrets in the card (`secretGames`). Off when left out.
	 */
	readonly streamerMode?: Pick<StreamerMode, 'subscribe' | 'on'>;
	/**
	 * The games whose secrets the player keeps in the secret card in streamer mode: a game's
	 * snapshot, or a round's, says the mode only for those, now and as they're switched. Every
	 * game's when left out.
	 */
	readonly secretGames?: Pick<SecretGames, 'subscribe' | 'hides'>;
	/**
	 * Draws what the app says in a round's place while its game isn't there: that it loads, that it
	 * failed to, or the card of a game this app doesn't have; and says when the wait it shows is over,
	 * for a game that came to show. Nothing when left out, where a round's game shows as it comes.
	 */
	readonly roundNotes?: RoundNotes;
	/** A round of a game this app doesn't have was played: a newer build may have it. */
	readonly onMissingRound?: () => void;
	/** Asked where a game's module, or a round's, didn't come, whether a newer build took it away. */
	readonly version: VersionCheck;
	/**
	 * Shares the result the game running hands over, as an image, saying which game it is: the game
	 * is offered sharing it while it runs. No game is when left out.
	 */
	readonly share?: (shared: SharedGame) => void;
	/**
	 * The card that asks whether the player plays with their family, which the game running is
	 * offered, for its podium to draw while it shows. No game is when left out.
	 */
	readonly family?: FamilyCard;
}

/** A game's result to share, and which game it is. */
export interface SharedGame {
	/** The game, by the id the room names it by. */
	readonly game: string;
	readonly result: SharedResult;
}

/** A game this app has, while it runs. */
interface Hosted {
	readonly id: string;
	readonly table: TableId;
	readonly entry: GameEntry;
	readonly connection: RoomConnection;
	/** Mounted for someone in the room's audience, as its seat, with no seat at the table. */
	readonly audience: boolean;
	readonly room: Store<GameSnapshot>;
	readonly strip: Store<StripState>;
	/** Whether a layer of a round it plays covers the round's place. */
	readonly covered: Store<boolean>;
	view: RoomView;
	/** The room said it started while the player was in it. */
	started: boolean;
	status: 'loading' | 'came' | 'failed' | 'outdated' | 'playing';
	loaded?: LoadedGame;
	mounted?: Mounted;
	/** What the game mounted asks of the app. */
	scope?: Scope;
	/** The rounds it plays of the other games, for the game that plays them. */
	rounds?: Rounds;
}

interface Mounted {
	readonly game: MountedGame;
	readonly target: HTMLElement;
}

const NONE: HostState = { kind: 'none' };
const MISSING: HostState = { kind: 'missing' };
const NO_STRIP: StripState = { shown: false, atTable: [] };
const SILENCE: GameSound = { load() {}, play() {}, playNow() {} };
const NO_NOTES: RoundNotes = (_place, note, _retry, show) =>
	note.subscribe((now) => {
		if (now === 'came') show();
	});
const NO_STREAMER_MODE: Pick<StreamerMode, 'subscribe' | 'on'> = {
	on: false,
	subscribe(run) {
		run(false);
		return () => {};
	},
};

/** The game a room's event says started, or undefined for any other event. */
function startedGame(event: RoomEvent): string | undefined {
	try {
		const read = readRoomEvent(event);
		return read?.type === 'game_started' ? read.data.gameId : undefined;
	} catch {
		// Off the API's shape: the view still holds, and the game simply has no line as it starts.
		return undefined;
	}
}

const sameState = (a: HostState, b: HostState): boolean =>
	a.kind === b.kind && ('table' in a ? a.table : null) === ('table' in b ? b.table : null);

const sameStrip = (a: StripState, b: StripState): boolean =>
	a.shown === b.shown &&
	a.atTable.length === b.atTable.length &&
	a.atTable.every((id, i) => id === b.atTable[i]);

/** For as long as the page lives. */
export function createGameHost({
	rooms,
	registry,
	locale,
	kit,
	timers,
	onEnd,
	report,
	reducedMotion = () => false,
	sound = SILENCE,
	memory = () => FORGETFUL,
	kitMemory = FORGETFUL,
	streamerMode = NO_STREAMER_MODE,
	secretGames = EVERY_SECRET_HIDDEN,
	roundNotes = NO_NOTES,
	onMissingRound = () => {},
	share,
	family,
	version,
}: GameHostOptions): GameHost {
	const state = createStore<HostState>(NONE, sameState);
	const height = createStore(false);
	const games = otherGames(registry, locale);
	/** Whether the game the room names by `id` keeps its secrets in the secret card now. */
	const streamed = (id: string): boolean => streamerMode.on && secretGames.hides(id);
	let current: Hosted | undefined;
	let missing = false;
	// Games whose exit still plays, by the table they were played at, the latest last.
	const leaving = new Set<{ readonly table: TableId }>();
	let stage: HTMLElement | undefined;
	let fromLeft: readonly number[] | null = null;
	let drawer: CueDrawer | null = null;
	// The cues of the game running and its round, as the strip draws them, kept for a strip that
	// shows later.
	let drawn: StripCues = NO_CUES;
	const moments = createMomentPlayer(timers);
	let gameShown = false;
	// The room's step the moment that plays was asked in, which ends it as the phase moves on, and
	// what asked for it, the game or a round of it, which ends it as it goes.
	let momentStep: number | undefined;
	let momentOf: Scope | undefined;
	// The stay whose news is heard, and a game the room said started before its view came.
	let listening: { readonly connection: RoomConnection; readonly stop: () => void } | undefined;
	let heardStart: string | undefined;

	/** What the game mounted and each round it plays now ask of the app, the latest round last. */
	const scopesOf = (hosted: Hosted): readonly Scope[] => [
		...(hosted.scope ? [hosted.scope] : []),
		...(hosted.rounds?.scopes() ?? []),
	];

	/**
	 * Tells what the game running and its rounds ask for now: whether the screen's height, whether a
	 * round's layer covers it, and the cues the strip draws. A game that ended needs nothing.
	 */
	const refresh = (): void => {
		const scopes = current ? scopesOf(current) : [];
		height.set(scopes.some((scope) => scope.height));
		if (!current) return;
		current.covered.set(current.rounds?.scopes().some(({ covers }) => covers) ?? false);
		const next = layCues(scopes.map(({ cues }) => cues));
		if (sameCues(drawn, next)) return;
		drawn = next;
		drawer?.setCues(next);
	};

	const tell = (): void => {
		const last = [...leaving].pop();
		state.set(
			current
				? { kind: current.status, table: current.table }
				: missing
					? MISSING
					: last
						? { kind: 'ending', table: last.table }
						: NONE,
		);
	};

	const stripOf = ({ view, audience }: Pick<Hosted, 'view' | 'audience'>): StripState =>
		fromLeft === null || audience ? NO_STRIP : { shown: true, atTable: atTable(view, fromLeft) };

	/**
	 * Plays the moment a game, or its round, asks for, in what's left of its phase on the server's
	 * clock, while the player looks at the game: grown on the strip, or as a card with less motion or
	 * no strip, its stunts on the strip while it shows.
	 */
	const playMoment = (hosted: Hosted, scope: Scope, moment: StripMoment): Promise<void> => {
		if (current !== hosted || !gameShown) return Promise.resolve();
		const now = hosted.connection.clock.now();
		const left = moment.until === null || now === null ? null : moment.until - now;
		momentStep = scope.context.room.state.step;
		momentOf = scope;
		return moments.play(moment, left, reducedMotion() ? null : drawer, drawer);
	};

	/**
	 * What a game is given, the game running or a round of it, from the room as it draws it: the
	 * stay's actions and clock, the table's strip, its own texts and memory, and the page's sound.
	 */
	const scopeFor = (
		hosted: Hosted,
		id: string,
		texts: GameLocales<GameTexts>,
		room: Readable<GameSnapshot>,
	): Scope => {
		const scope = createScope({
			texts,
			room,
			connection: hosted.connection,
			strip: hosted.strip,
			locale,
			kit,
			memory: memory(id),
			kitMemory,
			games,
			sound,
			changed: () => {
				if (current === hosted) refresh();
			},
			gone: () => {
				if (current !== hosted) return;
				refresh();
				// A round's reactions and moment go with it, and those of the game playing it stay.
				if (scope.reacted) drawer?.endReactions();
				if (momentOf === scope) moments.end();
			},
			react: (ids, reaction) => {
				if (current === hosted) drawer?.react(ids, reaction);
			},
			stunt: (stunt, until) => {
				if (current !== hosted) return;
				const now = hosted.connection.clock.now();
				const by = stuntUntil(
					until === undefined || until === null || now === null ? null : until - now,
				);
				// With too little of its time left, it doesn't play; with no end, the plaza gives it a
				// reaction's time.
				if (by !== null) drawer?.stunt(stunt, undefined, by);
			},
			moment: (moment) => playMoment(hosted, scope, moment),
		});
		return scope;
	};

	/** Takes a game away once its exit has played, or the limit has passed. */
	const leave = (table: TableId, { game, target }: Mounted): void => {
		const exit = { table };
		leaving.add(exit);
		exitThen(game, timers, () => {
			target.remove();
			leaving.delete(exit);
			tell();
		});
	};

	/**
	 * Mounts the game whose module is in, once there's a stage; until then, it came. The screen gives
	 * its stage only where it shows the game, so that a field the game focuses as it mounts, as on a
	 * computer, takes the focus.
	 */
	const mount = (hosted: Hosted): void => {
		const { loaded } = hosted;
		if (!loaded || hosted.mounted) return;
		if (!stage) {
			hosted.status = 'came';
			return;
		}
		const target = stage.ownerDocument.createElement('div');
		target.className = 'game';
		stage.append(target);
		const scope = scopeFor(hosted, hosted.id, loaded.module.texts, hosted.room);
		hosted.scope = scope;
		// Sharing goes to the game running, and to none of its rounds: what one shares once it ended
		// goes nowhere. So does playing it again, where the room takes it from the game's podium, sent
		// on the step the player pressed it on, and the family card.
		const again = offersAgain(hosted.entry, hosted.view);
		const own: GameContext =
			share || again || family
				? {
						...scope.context,
						...(share && {
							share: (result: SharedResult) => {
								if (current === hosted) share({ game: hosted.id, result });
							},
						}),
						...(again && {
							again: () => hosted.connection.act(playAgain(), { atStep: hosted.room.state.step }),
						}),
						...(family && { family }),
					}
				: scope.context;
		try {
			if (loaded.playsRounds) {
				// The way to play a round goes to the game marked as playing them, and to no other.
				const rounds = createRounds({
					registry,
					timers,
					scope: (id, module, room) => scopeFor(hosted, id, module.texts, room),
					notes: roundNotes,
					missing: onMissingRound,
					version,
					report,
					covered: hosted.covered,
					secretGames,
				});
				hosted.rounds = rounds;
				const context = { ...own, games, rounds: rounds.player };
				hosted.mounted = { game: loaded.module.mount(target, context), target };
			} else {
				hosted.mounted = { game: loaded.module.mount(target, own), target };
			}
			hosted.status = 'playing';
		} catch (error) {
			target.remove();
			// A layer of a game that failed to mount never closes, and mustn't keep Back from the screen,
			// nor an ask of it the screen's height; nor a round it played as it did.
			hosted.rounds?.end();
			delete hosted.rounds;
			delete hosted.scope;
			scope.letGo();
			hosted.status = 'failed';
			report(error);
		}
	};

	const load = (hosted: Hosted): void => {
		hosted.status = 'loading';
		tell();
		void fetchChunk(() => loadGame(hosted.entry), version).then((fetched) => {
			if (current !== hosted) return;
			if (fetched.kind === 'came') {
				hosted.loaded = fetched.module;
				mount(hosted);
			} else {
				hosted.status = fetched.kind === 'outdated' ? 'outdated' : 'failed';
			}
			tell();
		});
	};

	/**
	 * Lets the game go, if any, and every round of it: its exit plays, and the game's end is told,
	 * unless it's only `remounted`, as the player moves to the audience.
	 */
	const end = (remounted = false): void => {
		const ended = current;
		current = undefined;
		if (!ended) return;
		// Whatever the game that plays them does with its rounds.
		ended.rounds?.end();
		ended.scope?.letGo();
		refresh();
		moments.end();
		drawn = NO_CUES;
		drawer?.setCues(NO_CUES);
		drawer?.endReactions();
		if (ended.mounted) leave(ended.table, ended.mounted);
		if (!remounted) onEnd?.();
	};

	/**
	 * The room's news, as it comes after the room took it in: a game that started tells the game
	 * running it, or the game its view brings next. A fresh `welcome` starts over, as one coming
	 * into a room where a game runs.
	 */
	const hear = (connection: RoomConnection, message: ServerMessage): void => {
		if (message.t === 'welcome') heardStart = undefined;
		if (message.t !== 'fx') return;
		for (const event of message.events) {
			const id = startedGame(event);
			if (id === undefined) continue;
			const hosted = current;
			if (hosted?.connection === connection && hosted.id === id) {
				if (!hosted.started) {
					hosted.started = true;
					hosted.room.set({ ...hosted.room.state, started: true });
				}
			} else {
				heardStart = id;
			}
		}
	};

	/** Hears the news of the stay's room, and of no other. */
	const listen = (connection: RoomConnection | undefined): void => {
		if (listening?.connection === connection) return;
		listening?.stop();
		listening = undefined;
		heardStart = undefined;
		if (connection) {
			listening = {
				connection,
				stop: connection.onMessage((message) => hear(connection, message)),
			};
		}
	};

	const see = (now: RoomConnectionState | undefined, connection: RoomConnection | undefined) => {
		listen(connection);
		if (now && holdsRoom(now) && current?.connection === connection) {
			// The game keeps its last views under the pause, but not live, as through a dropped
			// connection: what it does as its room comes back, such as sending a held draft again, runs
			// when "Play here" brings the room back.
			if (current?.room.state.live) current.room.set({ ...current.room.state, live: false });
			return;
		}
		const room = now && 'room' in now ? now.room : undefined;
		const game = room?.view.game ?? null;
		const entry = game ? gameEntry(registry, game.id) : undefined;
		missing = game !== null && entry === undefined;
		const snapshot =
			room && gameSnapshot(room, now?.phase === 'in', false, game !== null && streamed(game.id));
		if (!room || !game || !entry || !snapshot || !connection) {
			end();
			tell();
			return;
		}
		const { id } = game;
		const audience = snapshot.inAudience === true;
		// The same game in the same stay, which the player may now play from the audience.
		const same =
			current && current.id === id && current.connection === connection ? current : undefined;
		// The same game started again from its podium, a new game: the one at its podium never sees
		// it, and gives it its place at once, its exit out of sight.
		const again = same !== undefined && playedAgain(same.room.state.phase, snapshot.phase);
		if (same && same.audience === audience && !again) {
			// Before the game sees the phase that follows, and may ask for a moment of its own; and what
			// a moment over in its time left playing, as a launch's run back, is done with it.
			if (snapshot.step !== momentStep) {
				moments.end();
				moments.endStunts();
			}
			same.view = room.view;
			same.room.set({ ...snapshot, started: same.started });
			same.strip.set(stripOf(same));
			return;
		}
		if (again && same.mounted) same.mounted.target.hidden = true;
		end(same !== undefined && !again);
		// Mounted anew for the audience, it started when it did; started again, it did so here.
		const started = again || heardStart === id || same?.started === true;
		heardStart = undefined;
		const hosted: Hosted = {
			id,
			table: TABLE,
			entry,
			connection,
			audience,
			room: createStore({ ...snapshot, started }),
			strip: createStore(stripOf({ view: room.view, audience }), sameStrip),
			covered: createStore(false),
			view: room.view,
			started,
			status: 'loading',
		};
		current = hosted;
		if (same?.loaded) {
			// Its module is in already: mounted at once, as it was.
			hosted.loaded = same.loaded;
			mount(hosted);
			tell();
		} else {
			load(hosted);
		}
	};

	followStay(rooms, see);

	// A switch, the mode's or the game's own, reaches the game running at once, rather than with the
	// room's next change. A round's own follows the match's (`createRounds`).
	const restream = (): void => {
		if (!current) return;
		const on = streamed(current.id);
		if ((current.room.state.streamerMode === true) === on) return;
		current.room.set({ ...current.room.state, streamerMode: on });
	};
	streamerMode.subscribe(restream);
	secretGames.subscribe(restream);

	return {
		subscribe: state.subscribe,
		get state() {
			return state.state;
		},
		attach(element) {
			stage = element;
			// Games already drawn move into it, as they are.
			if (current?.mounted) element.append(current.mounted.target);
			if (current) mount(current);
			tell();
			return () => {
				if (stage === element) stage = undefined;
			};
		},
		retry() {
			if (current?.status !== 'failed') return;
			if (current.loaded) {
				mount(current);
				tell();
			} else {
				load(current);
			}
		},
		showStrip(next) {
			fromLeft = next?.fromLeft ?? null;
			const shown = next?.cues ?? null;
			if (shown !== drawer) {
				// A moment grown on a strip that goes, or on another one, can't go on. A card can.
				if (moments.state?.grow) moments.end();
				drawer?.setCues(NO_CUES);
				// A plaza let go may stop, and would finish a reaction whenever it drew again.
				drawer?.endReactions();
				drawer = shown;
				if (current) drawer?.setCues(drawn);
			}
			if (current) current.strip.set(stripOf(current));
		},
		back(table) {
			if (current?.table === table && moments.end()) return true;
			// A game that ended takes no more of it, its exit playing or not. A round's layers take it
			// before the game's that plays it.
			const onBack =
				current?.table === table
					? scopesOf(current).reduceRight<(() => void) | undefined>(
							(found, { back }) => found ?? back,
							undefined,
						)
					: undefined;
			onBack?.();
			return onBack !== undefined;
		},
		moment: {
			subscribe: moments.subscribe,
			get state() {
				return moments.state;
			},
		},
		height: {
			subscribe: height.subscribe,
			get state() {
				return height.state;
			},
		},
		showGame(shown) {
			gameShown = shown;
			if (!shown) moments.end();
		},
		skipMoment: () => moments.end(),
	};
}
