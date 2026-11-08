// The game host: while a game this app has runs in the room the player is a member of, its module
// loads by itself, a chunk of its own, and the game is mounted in the stage under the strip, given
// the room as far as it needs it, and Back while a layer of its own shows. It stays mounted through
// the room's changes and its reconnections, and is taken away, once its exit has played, when the
// game ends or the stay does. The cues the game asks of the strip are kept, and drawn while the
// strip shows. A game this app doesn't have is only said to be missing, and the room goes on.
import type { Locale, RoomConnection, RoomConnectionState, Timers } from '@partydita/core';
import type {
	GameContext,
	GameModule,
	GameSnapshot,
	GameStrip,
	MountedGame,
	StripState,
} from '@partydita/game-kit';
import type { Plaza, StripCues, TableId } from '@partydita/plaza';
import type { RoomView } from '@partydita/protocol';
import { followStay } from '../followStay';
import { isMember } from '../roomMembers';
import type { Rooms } from '../rooms';
import { gameEntry, type GameEntry, type GameRegistry } from './registry';
import { atTable } from './seating';
import { gameSnapshot } from './snapshot';
import { createStore, type Store } from './store';
import { gameTranslator, kitTranslator } from './texts';

/**
 * The longest a game's exit may play, in milliseconds: one that hasn't settled by then is taken
 * away anyway, so that a game that never settles can't hold its screen.
 */
export const EXIT_LIMIT_MS = 2_000;

/** What the host shows: a snapshot, replaced whole by the next one. */
export type HostState =
	/** No game runs, or none the player is a member of the room for. */
	| { readonly kind: 'none' }
	/** A game this app doesn't have runs: a card says so, and the room goes on. */
	| { readonly kind: 'missing' }
	/**
	 * A game this app has, played at `table`: its module loading, failed to load, mounted, or its
	 * exit playing once it ended.
	 */
	| { readonly kind: 'loading' | 'failed' | 'playing' | 'ending'; readonly table: TableId };

/** What draws a game's cues on its strip: the plaza, while the strip shows. */
export type CueDrawer = Pick<Plaza, 'setCues' | 'react'>;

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
	 * without one. Returns the function that lets it go.
	 */
	attach(stage: HTMLElement): () => void;
	/** Loads the game's module again, after it failed to load. */
	retry(): void;
	/**
	 * Tells the host whether the strip shows over the game, and what draws the game's cues on it, or
	 * null while it doesn't. A drawer let go is cleared of them.
	 */
	showStrip(strip: ShownStrip | null): void;
	/**
	 * Back (Escape, B) while the player looks at `table`: goes to the last layer of the game played
	 * there that claimed it (`GameContext.claimBack`), if any, and says whether one did.
	 */
	back(table: TableId): boolean;
}

export interface GameHostOptions {
	/** The player's stay in a room, followed from its start. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	readonly registry: GameRegistry;
	/** The language on screen, which a game's texts follow. */
	readonly locale: () => Locale;
	readonly timers: Timers;
	/** A game this app has ended, or the stay it ran in did. */
	readonly onEnd?: () => void;
	/** Reports why a game failed to mount, a mistake in it, for the error reports to send. */
	readonly report: (error: unknown) => void;
}

/** A game this app has, while it runs. */
interface Hosted {
	readonly id: string;
	readonly table: TableId;
	readonly entry: GameEntry;
	readonly connection: RoomConnection;
	readonly room: Store<GameSnapshot>;
	readonly strip: Store<StripState>;
	/** The game's layers that claimed Back, in the order they did: the last one takes it. */
	readonly claims: { readonly onBack: () => void }[];
	/** The cues the game asks of the strip, kept for a strip that shows later. */
	cues: StripCues;
	view: RoomView;
	status: 'loading' | 'failed' | 'playing';
	module?: GameModule;
	mounted?: Mounted;
}

interface Mounted {
	readonly game: MountedGame;
	readonly target: HTMLElement;
}

const NONE: HostState = { kind: 'none' };
const MISSING: HostState = { kind: 'missing' };
const NO_STRIP: StripState = { shown: false, atTable: [] };
const NO_CUES: StripCues = { pointing: {}, turn: null };

const sameState = (a: HostState, b: HostState): boolean =>
	a.kind === b.kind && ('table' in a ? a.table : null) === ('table' in b ? b.table : null);

const sameCues = (a: StripCues, b: StripCues): boolean => {
	if (a.turn !== b.turn) return false;
	const ids = Object.keys(a.pointing);
	return (
		ids.length === Object.keys(b.pointing).length &&
		ids.every((id) => a.pointing[id] === b.pointing[id])
	);
};

const sameStrip = (a: StripState, b: StripState): boolean =>
	a.shown === b.shown &&
	a.atTable.length === b.atTable.length &&
	a.atTable.every((id, i) => id === b.atTable[i]);

/** For as long as the page lives. */
export function createGameHost({
	rooms,
	registry,
	locale,
	timers,
	onEnd,
	report,
}: GameHostOptions): GameHost {
	const state = createStore<HostState>(NONE, sameState);
	let current: Hosted | undefined;
	let missing = false;
	// Games whose exit still plays, by the table they were played at, the latest last.
	const leaving = new Set<{ readonly table: TableId }>();
	let stage: HTMLElement | undefined;
	let fromLeft: readonly number[] | null = null;
	let drawer: CueDrawer | null = null;

	const tell = (): void => {
		const last = [...leaving].at(-1);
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

	const stripOf = (view: RoomView): StripState =>
		fromLeft === null ? NO_STRIP : { shown: true, atTable: atTable(view, fromLeft) };

	/** Keeps the cues of the game running, and draws them while the strip shows. */
	const cue = (hosted: Hosted, next: StripCues): void => {
		if (current !== hosted || sameCues(hosted.cues, next)) return;
		hosted.cues = next;
		drawer?.setCues(next);
	};

	/** The strip as a game gets it: what it shows, and the cues it takes, while the game runs. */
	const stripFor = (hosted: Hosted): GameStrip => ({
		subscribe: hosted.strip.subscribe,
		get state() {
			return hosted.strip.state;
		},
		point: (pointing) => cue(hosted, { ...hosted.cues, pointing: { ...pointing } }),
		turn: (id) => cue(hosted, { ...hosted.cues, turn: id }),
		react: (ids, reaction) => {
			if (current === hosted) drawer?.react(ids, reaction);
		},
	});

	/** Takes a game away once its exit has played, or the limit has passed. */
	const leave = (table: TableId, { game, target }: Mounted): void => {
		const exit = { table };
		leaving.add(exit);
		let over = false;
		const finish = (): void => {
			if (over) return;
			over = true;
			timers.clearTimeout(timer);
			target.remove();
			leaving.delete(exit);
			tell();
		};
		const timer = timers.setTimeout(finish, EXIT_LIMIT_MS);
		try {
			game.unmount().then(finish, finish);
		} catch {
			finish();
		}
	};

	/** Mounts the game whose module is in, once there's a stage. */
	const mount = (hosted: Hosted): void => {
		const { module } = hosted;
		if (!stage || !module || hosted.mounted) return;
		const target = stage.ownerDocument.createElement('div');
		target.className = 'game';
		stage.append(target);
		const context: GameContext = {
			room: hosted.room,
			act: (action, options) => hosted.connection.act(action, options),
			clock: hosted.connection.clock,
			t: gameTranslator(module.texts, locale),
			kit: kitTranslator(locale),
			strip: stripFor(hosted),
			claimBack(onBack) {
				// Its own entry, so that claiming with the same function twice gives up only one of them.
				const claim = { onBack };
				hosted.claims.push(claim);
				return () => {
					const index = hosted.claims.indexOf(claim);
					if (index >= 0) hosted.claims.splice(index, 1);
				};
			},
		};
		try {
			hosted.mounted = { game: module.mount(target, context), target };
			hosted.status = 'playing';
		} catch (error) {
			target.remove();
			// A layer of a game that failed to mount never closes, and mustn't keep Back from the screen.
			hosted.claims.length = 0;
			hosted.status = 'failed';
			report(error);
		}
	};

	const load = (hosted: Hosted): void => {
		hosted.status = 'loading';
		tell();
		hosted.entry.load().then(
			(module) => {
				if (current !== hosted) return;
				hosted.module = module;
				mount(hosted);
				tell();
			},
			() => {
				if (current !== hosted) return;
				hosted.status = 'failed';
				tell();
			},
		);
	};

	/** Lets the game go, if any: its exit plays, and the game's end is told. */
	const end = (): void => {
		const ended = current;
		current = undefined;
		if (!ended) return;
		drawer?.setCues(NO_CUES);
		if (ended.mounted) leave(ended.table, ended.mounted);
		onEnd?.();
	};

	const see = (now: RoomConnectionState | undefined, connection: RoomConnection | undefined) => {
		const room = now && 'room' in now && isMember(now.room) ? now.room : undefined;
		const game = room?.view.game ?? null;
		const entry = game ? gameEntry(registry, game.id) : undefined;
		missing = game !== null && entry === undefined;
		const snapshot = room && gameSnapshot(room, now?.phase === 'in');
		if (!room || !game || !entry || !snapshot || !connection) {
			end();
			tell();
			return;
		}
		const { id } = game;
		if (current && current.id === id && current.connection === connection) {
			current.view = room.view;
			current.room.set(snapshot);
			current.strip.set(stripOf(room.view));
			return;
		}
		end();
		const hosted: Hosted = {
			id,
			table: entry.table,
			entry,
			connection,
			room: createStore(snapshot),
			strip: createStore(stripOf(room.view), sameStrip),
			claims: [],
			cues: NO_CUES,
			view: room.view,
			status: 'loading',
		};
		current = hosted;
		load(hosted);
	};

	followStay(rooms, see);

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
			if (current.module) {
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
				drawer?.setCues(NO_CUES);
				drawer = shown;
				if (current) drawer?.setCues(current.cues);
			}
			if (current) current.strip.set(stripOf(current.view));
		},
		back(table) {
			// A game that ended takes no more of it, its exit playing or not.
			const claim = current?.table === table ? current.claims.at(-1) : undefined;
			claim?.onBack();
			return claim !== undefined;
		},
	};
}
