// Rounds of other games, played inside the screen of the game that plays them, as the Zapping plays
// each round of its match: the round's game loads, a chunk of its own, and is mounted in the
// element that game gives, with a scope of its own, until it's unmounted. While its module loads,
// or where it failed to, the app says so there, with "Try again", or that a new version is ready
// where a newer build took the module away, and for a game this app doesn't have, its card: the
// room goes on. A round's game that came is mounted once the wait said there is over, fading in
// where its shape stood. One round is one mount, and a match that ends lets every round of it go. A
// round's game keeps its secrets in the secret card where the match is in streamer mode and the
// player keeps that game's there.
import { fetchChunk, type Timers, type VersionCheck } from '@partydita/core';
import type { GameSnapshot, MountedGame, Readable, RoundPlayer } from '@partydita/game-kit';
import { fadeIn } from '@partydita/ui';
import { EVERY_SECRET_HIDDEN, type SecretGames } from '../secretGames';
import { chosenSecrets } from './chosenSecrets';
import { exitThen } from './exit';
import { roundEntry, type GameRegistry, type PlainEntry, type PlainModule } from './registry';
import type { Scope } from './scope';
import { createStore } from './store';

/**
 * What the app says in a round's place while the round's game isn't there: that its module loads,
 * that it came, to mount once the wait said there is over, that it failed to load or mount, that a
 * newer build took its module away (`outdated`), or that this app doesn't have the game.
 */
export type RoundNote = 'loading' | 'came' | 'failed' | 'outdated' | 'missing';

/**
 * Draws what the app says in a round's place, now and on every change, at the end of `place`, its
 * "Try again" calling `retry`; once the round's game came and the wait it says is over, its shape
 * having stayed its least, it calls `show`, which mounts the game where it shows. Returns the
 * function that takes it away.
 */
export type RoundNotes = (
	place: HTMLElement,
	note: Readable<RoundNote>,
	retry: () => void,
	show: () => void,
) => () => void;

export interface RoundsOptions {
	readonly registry: GameRegistry;
	readonly timers: Timers;
	/** What a round's game is given, for the round alone, from the room the match hands in. */
	readonly scope: (id: string, module: PlainModule, room: Readable<GameSnapshot>) => Scope;
	readonly notes: RoundNotes;
	/** A round of a game this app doesn't have was played: a newer build may have it. */
	readonly missing: () => void;
	/** Asked where a round's module didn't come, whether a newer build took it away. */
	readonly version: VersionCheck;
	/** Reports why a round's game failed to mount, a mistake in it, for the error reports to send. */
	readonly report: (error: unknown) => void;
	/** Whether a layer of a round covers it, as whoever keeps the rounds' scopes tells it. */
	readonly covered: Readable<boolean>;
	/**
	 * The games whose secrets the player keeps in the secret card in streamer mode, as they switch
	 * them. Every game's when left out.
	 */
	readonly secretGames?: Pick<SecretGames, 'subscribe' | 'hides'>;
}

/** The rounds of one match. */
export interface Rounds {
	/** The way to play a round, which the game that plays them gets. */
	readonly player: RoundPlayer;
	/** The scopes of the rounds mounted now, the latest last. */
	scopes(): readonly Scope[];
	/** Lets every round go, as the match ends, whatever the game that plays them does: none plays after. */
	end(): void;
}

/** A round played, until it's let go. */
interface Round {
	/** What its game was given, once it's mounted. */
	scope?: Scope;
	unmount(): Promise<void>;
}

const NOTHING: MountedGame = { unmount: () => Promise.resolve() };

export function createRounds({
	registry,
	timers,
	scope: scopeOf,
	notes,
	missing,
	version,
	report,
	covered,
	secretGames = EVERY_SECRET_HIDDEN,
}: RoundsOptions): Rounds {
	// Each game's module as it's fetched: one that failed is fetched anew.
	const modules = new Map<string, Promise<PlainModule>>();
	const playing = new Set<Round>();
	let ended = false;

	const fetchModule = (id: string, entry: PlainEntry): Promise<PlainModule> => {
		const known = modules.get(id);
		if (known) return known;
		const load = entry.load();
		modules.set(id, load);
		load.catch(() => {
			if (modules.get(id) === load) modules.delete(id);
		});
		return load;
	};

	const play = (id: string, place: HTMLElement, match: Readable<GameSnapshot>): MountedGame => {
		if (ended) return NOTHING;
		const entry = roundEntry(registry, id);
		const room = chosenSecrets(match, id, secretGames);
		const note = createStore<RoundNote>(entry ? 'loading' : 'missing');
		let module: PlainModule | undefined;
		let mounted: { readonly game: MountedGame; readonly target: HTMLElement } | undefined;
		let gone: Promise<void> | undefined;
		// Takes away what the app says there, until the round's game shows.
		let hide: (() => void) | undefined;

		// The round's game, mounted where it shows: it fades in where the wait's shape stood, at once
		// with less motion, and what the place said goes.
		const mount = (): void => {
			if (gone || !module || mounted) return;
			const target = place.ownerDocument.createElement('div');
			target.className = 'game';
			place.append(target);
			// The round's before its game is mounted, so that what it asks as it mounts counts.
			const scope = scopeOf(id, module, room);
			round.scope = scope;
			try {
				mounted = { game: module.mount(target, scope.context), target };
			} catch (error) {
				target.remove();
				scope.letGo();
				note.set('failed');
				report(error);
				return;
			}
			fadeIn(target);
			hide?.();
			hide = undefined;
		};

		const load = (): void => {
			if (!entry) return;
			note.set('loading');
			void fetchChunk(() => fetchModule(id, entry), version).then((fetched) => {
				if (fetched.kind === 'came') module = fetched.module;
				if (gone) return;
				note.set(
					fetched.kind === 'came' ? 'came' : fetched.kind === 'outdated' ? 'outdated' : 'failed',
				);
			});
		};

		const retry = (): void => {
			if (gone || note.state !== 'failed') return;
			if (module) mount();
			else load();
		};

		// Once the wait said in the place is over, its shape having stayed its least, the round's game
		// that came is mounted, where it shows: a field it focuses as it mounts, as a game's on a
		// computer, takes the focus only where it shows.
		const show = (): void => {
			if (note.state === 'came') mount();
		};

		const round: Round = {
			unmount() {
				gone ??= new Promise((resolve) => {
					playing.delete(round);
					room.hold();
					round.scope?.letGo();
					hide?.();
					hide = undefined;
					const shown = mounted;
					if (!shown) {
						resolve();
						return;
					}
					// What it drew goes once its exit has played.
					exitThen(shown.game, timers, () => {
						shown.target.remove();
						resolve();
					});
				});
				return gone;
			},
		};
		playing.add(round);
		hide = notes(place, note, retry, show);
		if (entry) load();
		else missing();
		return { unmount: () => round.unmount() };
	};

	return {
		player: {
			preload(id) {
				const entry = ended ? undefined : roundEntry(registry, id);
				// One that fails says so as its round is played.
				if (entry) fetchModule(id, entry).catch(() => {});
			},
			play,
			covered,
		},
		scopes: () => [...playing].flatMap(({ scope }) => (scope?.live ? [scope] : [])),
		end() {
			ended = true;
			for (const round of [...playing]) void round.unmount();
		},
	};
}
