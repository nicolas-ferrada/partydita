// The page's sound, which plays the games' effects and the room's pluck: one audio context for the
// page, created on the player's first press, since browsers and Discord's web views start one only
// from a press, and suspended while the page is hidden. A file is fetched once a game, or the room's
// pluck, asks for it, from wherever it names it, and decoded once the context is there. Each plays at the player's volume, times its
// own gain where the game gives one. A sound plays now or never: one that can't start at once, as
// its file is still on its way or the context still starting, is dropped after a moment, so that
// nothing that waited ever plays late or in a burst. A sound for what happens on the device itself,
// as a tap, starts in the same task it's asked for in, or never: its file decoded already and the
// context running. A sound that fails is silence.
import type { GameSound } from '@partydita/game-kit';

/** How long after it's asked for a sound may still start, in milliseconds. */
export const LATE_SOUND_MS = 250;

/** The page's audio context, as far as the sounds need it. */
export interface PageAudio<Buffer> {
	/** `running` while it plays. Anything else, such as `suspended`, plays nothing yet. */
	readonly state: string;
	resume(): Promise<void>;
	suspend(): Promise<void>;
	decode(data: ArrayBuffer): Promise<Buffer>;
	/** Starts a decoded sound now, at `gain`, from 0 to 1, and `rate` times its own speed and pitch. */
	start(buffer: Buffer, gain: number, rate: number): void;
	/** Stops every sound still playing, for good. */
	stopAll(): void;
}

/** The page, which says whether it shows. */
export type Page = EventTarget & { readonly visibilityState: DocumentVisibilityState };

export interface PageSoundOptions<Buffer> {
	/** The page's window, whose presses let the audio start. */
	readonly window: EventTarget;
	readonly document: Page;
	/** Whether the browser counts the press now as one that may start audio, where it says. */
	readonly activated: () => boolean;
	/** Creates the page's audio context, or undefined where the browser has none. */
	readonly createAudio: () => PageAudio<Buffer> | undefined;
	/** Fetches a file's bytes. */
	readonly fetchFile: (url: string) => Promise<ArrayBuffer>;
	/** The player's volume now, from 0, silence, to 1. */
	readonly volume: () => number;
	/** A clock in milliseconds that never goes back, such as `performance.now()`. */
	readonly now: () => number;
}

// Each of them comes before a click, and a key, a mouse button going down or a finger lifting is
// what lets a browser start audio. A controller's press reaches the page as a click on a control.
const PRESSES = ['pointerdown', 'pointerup', 'keydown', 'click'] as const;

/** For as long as the page lives. */
export function createPageSound<Buffer>({
	window,
	document,
	activated,
	createAudio,
	fetchFile,
	volume,
	now,
}: PageSoundOptions<Buffer>): GameSound {
	let audio: PageAudio<Buffer> | undefined;
	// The browser has no audio context, or couldn't make one: nothing plays on this page.
	let mute = false;
	// The latest start of the context, which a sound asked for meanwhile waits for.
	let starting: Promise<void> = Promise.resolve();
	const files = new Map<string, Promise<ArrayBuffer>>();
	const buffers = new Map<string, Promise<Buffer>>();
	// The sounds decoded, which a sound asked for at once can start with.
	const ready = new Map<string, Buffer>();

	const shows = (): boolean => document.visibilityState === 'visible';

	const fetched = (url: string): Promise<ArrayBuffer> => {
		let file = files.get(url);
		if (!file) {
			file = fetchFile(url);
			files.set(url, file);
		}
		return file;
	};

	/** The sound at `url`, decoded: one that failed is fetched again the next time it's asked for. */
	const decoded = (context: PageAudio<Buffer>, url: string): Promise<Buffer> => {
		let buffer = buffers.get(url);
		if (!buffer) {
			buffer = fetched(url).then((data) => context.decode(data));
			buffers.set(url, buffer);
			// Decoding hands the bytes over, so they're kept no longer either way, and a sound decoded
			// can start at once from then on.
			buffer.then(
				(sound) => {
					files.delete(url);
					ready.set(url, sound);
				},
				() => {
					files.delete(url);
					buffers.delete(url);
				},
			);
		}
		return buffer;
	};

	const start = (context: PageAudio<Buffer>): void => {
		if (context.state !== 'running') starting = context.resume().catch(() => {});
	};

	const press = (): void => {
		if (mute || !shows()) return;
		if (!audio) {
			if (!activated()) return;
			try {
				audio = createAudio();
			} catch {
				audio = undefined;
			}
			if (!audio) {
				mute = true;
				return;
			}
			// Those fetched before the first press are decoded now.
			for (const url of files.keys()) void decoded(audio, url).catch(() => {});
		}
		start(audio);
	};

	for (const type of PRESSES)
		window.addEventListener(type, press, { capture: true, passive: true });
	// A hidden page plays nothing, and a phone needn't keep its audio running for it. What plays as
	// it hides is stopped first: a suspended context only holds a sound where it is, and it would
	// play on as the page shows again, however long after its moment.
	document.addEventListener('visibilitychange', () => {
		if (!audio) return;
		if (shows()) {
			start(audio);
			return;
		}
		audio.stopAll();
		void audio.suspend().catch(() => {});
	});

	return {
		load(urls) {
			if (mute) return;
			for (const url of urls) {
				if (audio) void decoded(audio, url).catch(() => {});
				else void fetched(url).catch(() => files.delete(url));
			}
		},
		play(url, gain = 1) {
			const context = audio;
			if (!context || !shows() || volume() * gain <= 0) return;
			const asked = now();
			start(context);
			Promise.all([decoded(context, url), starting]).then(
				([buffer]) => {
					const level = volume() * gain;
					if (now() - asked > LATE_SOUND_MS || !shows() || level <= 0) return;
					if (context.state === 'running') context.start(buffer, level, 1);
				},
				() => {},
			);
		},
		playNow(url, gain = 1, rate = 1) {
			const context = audio;
			const level = volume() * gain;
			if (!context || context.state !== 'running' || !shows() || level <= 0) return;
			const buffer = ready.get(url);
			// One never loaded plays nothing now, but is ready the next time.
			if (buffer === undefined) void decoded(context, url).catch(() => {});
			else context.start(buffer, level, rate);
		},
	};
}
