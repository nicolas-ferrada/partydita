// The 3D characters' portraits, for every avatar on the page: each character's rendered once, as an
// image kept for as long as the page lives, which every avatar showing that character shows. They're
// rendered in 3D by one renderer for the whole page, once the 3D plaza has drawn, whose code it
// shares, and flat, as the account screen draws a character, where 3D can't: without WebGL2, with
// the plaza off, fallen back to 2D or drawing on the CPU, or once the renderer fails. Neither way's
// code comes with the entry: the renderer's is the plaza's, and the flat drawing's a chunk of its
// own, fetched as the first portrait is drawn flat, while its avatars show the initial. Nothing is
// rendered before the plaza, 3D or 2D, shows, so never on the first screen's way, and one at a
// time, each in a moment the page is idle, so that none holds up the plaza's frames.
import type { Character, CharacterKey } from '@partydita/protocol';
import type { Portraits } from '@partydita/ui';

/** What renders portraits in 3D: the plaza's renderer. */
export interface PortraitPainter {
	/** Settles with `character`'s portrait as a picture, or rejects if it can't. */
	render(character: Character): Promise<Blob>;
	dispose(): void;
}

/** How portraits are rendered from now on: in 3D, flat, or none yet. */
export type PortraitMode = '3d' | 'flat' | 'wait';

export interface PortraitsOptions {
	/**
	 * Creates the 3D renderer, fetching its code. Rejects where it can't, and calls `onLost` if it
	 * can't render any more.
	 */
	readonly paint3D: (onLost: () => void) => Promise<PortraitPainter>;
	/** Settles with `character`'s portrait drawn flat, as a picture, fetching its code the first time. */
	readonly drawFlat: (character: Character) => Promise<Blob>;
	/** A picture's address, for an image to show. */
	readonly address: (picture: Blob) => string;
	/** Settles in a moment the page is idle, after its next paint. */
	readonly idle: () => Promise<void>;
}

export interface PagePortraits extends Portraits {
	/** Renders the portraits not yet rendered this way from now on. */
	setMode(mode: PortraitMode): void;
}

interface Entry {
	readonly character: Character;
	/** The portrait's address, once it's rendered. */
	src: string | null;
	readonly shows: Set<(src: string | null) => void>;
}

/** For as long as the page lives: its portraits are kept, and its renderer too, once it has one. */
export function createPortraits(options: PortraitsOptions): PagePortraits {
	const entries = new Map<CharacterKey, Entry>();
	// The keys asked for and not rendered yet, in the order asked.
	const queue: CharacterKey[] = [];
	let mode: PortraitMode = 'wait';
	let running = false;
	// The 3D renderer, once asked for, and whether it failed, after which every portrait is flat.
	let painter: Promise<PortraitPainter | null> | undefined;
	let broken = false;

	const breakDown = (why: unknown): void => {
		if (broken) return;
		broken = true;
		// Why helps whoever tests on a device, and holds nothing about the player.
		console.warn('The portraits can’t render in 3D:', why);
		void painter?.then((created) => created?.dispose());
	};

	const renderer = (): Promise<PortraitPainter | null> =>
		(painter ??= options
			.paint3D(() => breakDown('its WebGL context was lost'))
			.catch((error: unknown) => {
				breakDown(error);
				return null;
			}));

	/** `character`'s portrait, in 3D where it can be, else flat. */
	const render = async (character: Character): Promise<Blob> => {
		if (mode === '3d' && !broken) {
			const created = await renderer();
			if (created && !broken) {
				try {
					return await created.render(character);
				} catch (error) {
					// Only this one: the next may still render, unless the context is gone.
					console.warn('A portrait couldn’t render in 3D:', error);
				}
			}
		}
		return options.drawFlat(character);
	};

	// A function, since the mode may change while a render waits.
	const waiting = (): boolean => mode === 'wait';

	const run = async (): Promise<void> => {
		if (running) return;
		running = true;
		try {
			while (!waiting() && queue.length > 0) {
				await options.idle();
				const key = queue[0];
				const entry = key === undefined ? undefined : entries.get(key);
				if (waiting() || entry === undefined) break;
				queue.shift();
				let picture: Blob;
				try {
					picture = await render(entry.character);
				} catch (error) {
					// Its avatars keep the initial, and the others go on.
					console.warn('A portrait couldn’t be drawn:', error);
					continue;
				}
				entry.src = options.address(picture);
				for (const show of [...entry.shows]) show(entry.src);
			}
		} finally {
			running = false;
		}
	};

	return {
		watch(key, character, show) {
			let entry = entries.get(key);
			if (entry === undefined) {
				entry = { character, src: null, shows: new Set() };
				entries.set(key, entry);
				queue.push(key);
				void run();
			}
			// Its own entry, so that watching with the same function twice stops only one of them.
			const own = (src: string | null): void => show(src);
			const watched = entry;
			watched.shows.add(own);
			own(watched.src);
			return () => {
				watched.shows.delete(own);
			};
		},
		setMode(next) {
			mode = next;
			void run();
		},
	};
}
