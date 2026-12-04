// The plaza's season: the dressing that the day and the hour ask for, looked at again now and then as
// the plaza draws, kept off the ground walkers take, and put on the plaza from its first frame on, its
// pieces in a chunk of their own that loads only once a season has any.
import type { Obstacle } from '../nav/grid';
import type { Tier } from '../quality/tiers';
import { localTime } from './calendar';
import type { Dress } from './dress';
import { groundOf } from './ground';
import { SEASONS, type Season, type SeasonPiece } from './seasons';
import { dressingAt } from './today';

/** How often the plaza looks at the clock again, in seconds of its own drawing. */
export const LOOK_EVERY = 20;

export interface SeasonOptions {
	/** The wall clock, in milliseconds since the epoch, read in the device's time zone. */
	readonly now: () => number;
	/** Keeps walkers off `ground` from now on, in place of the ground before. */
	readonly setGround: (ground: readonly Obstacle[]) => void;
	/** Loads the pieces' chunk and makes the dress they're put on with. */
	readonly load: () => Promise<Dress>;
	/** Called once pieces are built, which may have held a frame or two, saying nothing of the device. */
	readonly settle: () => void;
	/** The seasons, SEASONS when left out. */
	readonly seasons?: readonly Season[];
}

export interface PlazaSeason {
	/** The ground the pieces showing now stand on. */
	ground(): readonly Obstacle[];
	/** Dresses the plaza from now on: as the plaza is built, before its first frame. */
	start(): void;
	/**
	 * Settles once the pieces it showed as it started are built: at once without any, or once their
	 * chunk fails to load, before it starts too. It never rejects.
	 */
	ready(): Promise<void>;
	/** Moves what moves in the pieces, and every LOOK_EVERY seconds, looks at the clock again. */
	step(dt: number, time: number): void;
	/** Dresses it at `tier`, which may keep fewer pieces. */
	setTier(tier: Tier): void;
	/** Lets every piece go. */
	dispose(): void;
}

const same = (a: readonly SeasonPiece[], b: readonly SeasonPiece[]): boolean =>
	a.length === b.length && a.every((piece, i) => piece === b[i]);

export function createSeason({
	now,
	setGround,
	load,
	settle,
	seasons = SEASONS,
}: SeasonOptions): PlazaSeason {
	const look = (): readonly SeasonPiece[] => dressingAt(seasons, localTime(now()))?.pieces ?? [];
	let pieces = look();
	let ground: readonly Obstacle[] = groundOf(pieces);
	let started = false;
	let loading = false;
	// A chunk that didn't load won't load later either: the plaza goes on undressed, its ground clear.
	let failed = false;
	let disposed = false;
	let dress: Dress | null = null;
	let tier: Tier | null = null;
	let since = 0;
	let ready: Promise<void> = Promise.resolve();

	/** Settles the quality's judging once `made` has built what it shows, and says when that is. */
	const settled = (made: Dress): Promise<void> =>
		made.settled().then(() => {
			if (!disposed) settle();
		});

	/** Shows the pieces asked for now, and settles once they're built, or with nothing to build. */
	const dressUp = (): Promise<void> => {
		if (!started || disposed || failed) return Promise.resolve();
		if (dress) {
			dress.show(pieces);
			return settled(dress);
		}
		if (loading || pieces.length === 0) return Promise.resolve();
		loading = true;
		return load().then(
			(made) => {
				if (disposed) {
					made.dispose();
					return;
				}
				dress = made;
				if (tier) made.setTier(tier);
				made.show(pieces);
				return settled(made);
			},
			(error: unknown) => {
				failed = true;
				ground = [];
				setGround(ground);
				// The reason helps whoever tests, and holds nothing of the player.
				console.warn('The plaza could not load its season:', error);
			},
		);
	};

	return {
		ground: () => ground,
		start() {
			if (started) return;
			started = true;
			ready = dressUp();
		},
		ready: () => ready,
		step(dt, time) {
			if (disposed) return;
			dress?.step(dt, time);
			since += dt;
			if (since < LOOK_EVERY) return;
			since = 0;
			const next = look();
			if (same(next, pieces)) return;
			pieces = next;
			if (!failed) {
				ground = groundOf(pieces);
				setGround(ground);
			}
			void dressUp();
		},
		setTier(next) {
			tier = next;
			if (!dress || disposed) return;
			dress.setTier(next);
			settled(dress);
		},
		dispose() {
			if (disposed) return;
			disposed = true;
			dress?.dispose();
			dress = null;
		},
	};
}
