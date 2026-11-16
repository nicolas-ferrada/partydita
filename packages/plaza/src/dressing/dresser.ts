// The table's dresser: puts on the dressing it's asked for, once its piece has loaded and it's
// built, keeping the one before until then; takes it off again for the plain table; eases the
// plaza's mood to the dressing's; plays what moves in it; and keeps it to its few props on the
// lowest tier.
import type { Ticker } from '../sceneKit';
import { PLAIN, type Dressing, type Mood } from './dressing';
import { easeMood, sameMood } from './mood';

/** A dressing built, ready to show: its mood, and what moves in it. */
export interface Built {
	readonly mood: Mood;
	readonly tickers: readonly Ticker[];
}

/** How a tier draws a dressing: whole or its few props, and with the ink outline or without. */
export interface DressingTier {
	readonly dressing: 'whole' | 'few';
	readonly outlines: boolean;
}

export interface DresserOptions<Id, B extends Built> {
	/** Fetches a dressing's data: a piece of its own, the first time. */
	readonly load: (id: Id) => Promise<Dressing>;
	/** Builds a dressing, ready to show. */
	readonly build: (dressing: Dressing) => Promise<B>;
	/** Shows a built dressing on the table. */
	readonly show: (built: B) => void;
	/** Takes a built dressing off the table, if it's on it, and frees it. */
	readonly drop: (built: B) => void;
	/** Draws a built dressing as `tier` says. */
	readonly fit: (built: B, tier: DressingTier) => void;
	/** Shows or hides what stands on the table with no dressing on. */
	readonly showPlain: (shown: boolean) => void;
	/** Puts a mood on the plaza. */
	readonly setMood: (mood: Mood) => void;
	/** The tier it draws at as it's created. */
	readonly tier: DressingTier;
	/** Whether the player asked for less motion: the mood then changes at once. */
	readonly reducedMotion: boolean;
	/** Says why a dressing couldn't be put on. */
	readonly warn: (message: string, error: unknown) => void;
}

export interface Dresser<Id> {
	/** Dresses the table as `id` says, or with null, back to the plain table. */
	dress(id: Id | null): void;
	/** Draws what it has on as `tier` says, from now on. */
	fit(tier: DressingTier): void;
	/** Eases the mood, and plays what moves, on each frame. */
	step(dt: number, time: number): void;
	/** Frees what it has on, and anything built after, and does nothing more. */
	dispose(): void;
}

export function createDresser<Id, B extends Built>(options: DresserOptions<Id, B>): Dresser<Id> {
	let wanted: Id | null = null;
	// Counts the asks, so that a dressing built after another was asked for is dropped unseen.
	let asks = 0;
	let on: B | null = null;
	let tier = options.tier;
	let mood: Mood = PLAIN;
	let target: Mood = PLAIN;
	let disposed = false;

	const takeOff = (): void => {
		if (on) options.drop(on);
		on = null;
		options.showPlain(true);
		target = PLAIN;
	};

	const putOn = (built: B): void => {
		if (on) options.drop(on);
		on = built;
		options.fit(built, tier);
		options.show(built);
		options.showPlain(false);
		target = built.mood;
	};

	return {
		dress(id) {
			if (disposed || id === wanted) return;
			wanted = id;
			const ask = ++asks;
			if (id === null) {
				takeOff();
				return;
			}
			options
				.load(id)
				.then((dressing) => (ask === asks && !disposed ? options.build(dressing) : null))
				.then(
					(built) => {
						if (built === null) return;
						if (ask === asks && !disposed) putOn(built);
						else options.drop(built);
					},
					(error: unknown) => {
						if (ask !== asks || disposed) return;
						// The plain table, rather than one dressed for another game, and the same ask
						// tries again.
						options.warn('The table could not be dressed:', error);
						wanted = null;
						takeOff();
					},
				);
		},
		fit(next) {
			tier = next;
			if (on) options.fit(on, tier);
		},
		step(dt, time) {
			if (!sameMood(mood, target)) {
				mood = easeMood(mood, target, dt, options.reducedMotion);
				options.setMood(mood);
			}
			if (on) for (const ticker of on.tickers) ticker(dt, time);
		},
		dispose() {
			disposed = true;
			if (on) options.drop(on);
			on = null;
		},
	};
}
