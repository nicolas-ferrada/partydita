// The browser's side of the page's sound: its Web Audio context, whether a press may start it, and
// fetching a sound's file. Every platform the app runs on is a browser or a web view, so none needs
// audio of its own.
import type { PageAudio } from './pageSound';

/** The page's audio context, or undefined where the browser has none. */
export function webAudio(page: {
	readonly AudioContext?: typeof AudioContext;
}): PageAudio<AudioBuffer> | undefined {
	if (typeof page.AudioContext !== 'function') return undefined;
	const context = new page.AudioContext();
	// Until each ends, so that stopping them all reaches every one still playing, and no other.
	const playing = new Set<AudioBufferSourceNode>();
	return {
		get state() {
			return context.state;
		},
		resume() {
			// Some versions of Safari on an iPhone start a context only once something has started playing
			// in it during a press: a sample of silence, which costs nothing anywhere else.
			const silence = context.createBufferSource();
			silence.buffer = context.createBuffer(1, 1, context.sampleRate);
			silence.connect(context.destination);
			silence.start();
			return context.resume();
		},
		suspend: () => context.suspend(),
		decode: (data) => context.decodeAudioData(data),
		start(buffer, gain, rate) {
			const source = context.createBufferSource();
			source.buffer = buffer;
			source.playbackRate.value = rate;
			const level = context.createGain();
			level.gain.value = gain;
			source.connect(level);
			level.connect(context.destination);
			playing.add(source);
			source.onended = () => playing.delete(source);
			source.start();
		},
		stopAll() {
			for (const source of playing) source.stop();
			playing.clear();
		},
	};
}

/**
 * Whether the browser counts the press now as one that may start audio. One that can't say is
 * asked anyway, as Safari before 16.4.
 */
export function activatedNow(navigator: Navigator): boolean {
	return 'userActivation' in navigator ? navigator.userActivation.isActive : true;
}

/** Fetches a sound's file, by its address on the page's own origin. */
export function fetchSound(
	fetch: (url: string) => Promise<Response>,
): (url: string) => Promise<ArrayBuffer> {
	return async (url) => {
		const response = await fetch(url);
		if (!response.ok) throw new Error(`A sound's file answered ${response.status}`);
		return response.arrayBuffer();
	};
}
