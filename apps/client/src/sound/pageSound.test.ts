import { describe, expect, it } from 'vitest';
import { createPageSound, LATE_SOUND_MS, type PageAudio } from './pageSound';

/** A decoded sound, as the fake context hands it back: the file it came from. */
interface Decoded {
	readonly url: string;
}

/** An audio context that only records what it's asked, and starts as browsers do: suspended. */
class FakeAudio implements PageAudio<Decoded> {
	state = 'suspended';
	readonly started: { readonly url: string; readonly gain: number }[] = [];
	/** Each sound's rate, in the order they started. */
	readonly rates: number[] = [];
	/**
	 * The sounds started and not stopped: a suspended context holds each where it is, and a resumed
	 * one plays it on from there.
	 */
	playing: string[] = [];
	resumes = 0;
	suspends = 0;
	/** Whether resume() lets it run, as a press does. */
	allowed = true;
	// A browser holds back a resume it doesn't allow, and settles it once one is.
	private held: (() => void)[] = [];

	resume(): Promise<void> {
		this.resumes += 1;
		if (!this.allowed) return new Promise((done) => this.held.push(done));
		this.state = 'running';
		for (const done of this.held.splice(0)) done();
		return Promise.resolve();
	}

	suspend(): Promise<void> {
		this.suspends += 1;
		this.state = 'suspended';
		return Promise.resolve();
	}

	decode(data: ArrayBuffer): Promise<Decoded> {
		return Promise.resolve({ url: new TextDecoder().decode(data) });
	}

	start(buffer: Decoded, gain: number, rate: number): void {
		this.started.push({ url: buffer.url, gain });
		this.rates.push(rate);
		this.playing.push(buffer.url);
	}

	stopAll(): void {
		this.playing = [];
	}
}

/** The page: its window's presses, whether it shows, and the clock. */
function fakePage() {
	const window = new EventTarget();
	const document = Object.assign(new EventTarget(), {
		visibilityState: 'visible' as DocumentVisibilityState,
	});
	return {
		window,
		document,
		press(type = 'pointerdown') {
			window.dispatchEvent(new Event(type));
		},
		hide() {
			document.visibilityState = 'hidden';
			document.dispatchEvent(new Event('visibilitychange'));
		},
		show() {
			document.visibilityState = 'visible';
			document.dispatchEvent(new Event('visibilitychange'));
		},
	};
}

/** Lets every promise settled so far run its callbacks. */
const settle = () => new Promise((done) => setTimeout(done, 0));

function setUp({ activated = true, browserAudio = true, fail = new Set<string>() } = {}) {
	const page = fakePage();
	const audio = browserAudio ? new FakeAudio() : undefined;
	const fetches: string[] = [];
	let created = 0;
	let volume = 0.35;
	let time = 0;
	const sound = createPageSound({
		window: page.window,
		document: page.document,
		activated: () => activated,
		createAudio: () => {
			created += 1;
			return audio;
		},
		fetchFile: (url) => {
			fetches.push(url);
			return fail.has(url)
				? Promise.reject(new Error('no file'))
				: Promise.resolve(new TextEncoder().encode(url).buffer);
		},
		volume: () => volume,
		now: () => time,
	});
	return {
		page,
		sound,
		audio,
		fetches,
		created: () => created,
		setVolume: (next: number) => (volume = next),
		advance: (ms: number) => (time += ms),
	};
}

describe('the page sound', () => {
	it('plays nothing, and creates no audio, before the first press', async () => {
		const { sound, audio, created } = setUp();
		sound.load(['tick.mp3']);
		sound.play('tick.mp3');
		await settle();
		expect(created()).toBe(0);
		expect(audio?.started).toEqual([]);
	});

	it('fetches what a game loads before the first press, and nothing else', async () => {
		const { sound, fetches } = setUp();
		sound.load(['tick.mp3', 'flip.mp3']);
		await settle();
		expect(fetches).toEqual(['tick.mp3', 'flip.mp3']);
	});

	it('creates one audio context on the first press, starts it, and plays at the volume', async () => {
		const { page, sound, audio, created, fetches } = setUp();
		sound.load(['tick.mp3']);
		page.press();
		page.press('keydown');
		await settle();
		sound.play('tick.mp3');
		sound.play('tick.mp3');
		await settle();
		expect(created()).toBe(1);
		expect(audio?.state).toBe('running');
		expect(audio?.started).toEqual([
			{ url: 'tick.mp3', gain: 0.35 },
			{ url: 'tick.mp3', gain: 0.35 },
		]);
		// Fetched once, decoded once, played as often as asked.
		expect(fetches).toEqual(['tick.mp3']);
	});

	it.each(['pointerdown', 'pointerup', 'keydown', 'click'])('starts on a %s', async (type) => {
		const { page, sound, audio } = setUp();
		page.press(type);
		sound.play('tap.mp3');
		await settle();
		expect(audio?.started).toEqual([{ url: 'tap.mp3', gain: 0.35 }]);
	});

	it('plays a sound asked for in the press that starts it', async () => {
		const { page, sound, audio } = setUp();
		sound.load(['vote.mp3']);
		await settle();
		page.press();
		sound.play('vote.mp3');
		await settle();
		expect(audio?.started).toEqual([{ url: 'vote.mp3', gain: 0.35 }]);
	});

	it("waits for a press the browser counts, and the one it doesn't creates nothing", async () => {
		const page = fakePage();
		let activated = false;
		let created = 0;
		const sound = createPageSound({
			window: page.window,
			document: page.document,
			activated: () => activated,
			createAudio: () => {
				created += 1;
				return new FakeAudio();
			},
			fetchFile: () => Promise.resolve(new ArrayBuffer(0)),
			volume: () => 1,
			now: () => 0,
		});
		page.press('keydown');
		expect(created).toBe(0);
		activated = true;
		page.press('keydown');
		sound.play('tap.mp3');
		expect(created).toBe(1);
	});

	it('suspends while the page is hidden, plays nothing then, and starts again as it shows', async () => {
		const { page, sound, audio } = setUp();
		page.press();
		await settle();
		page.hide();
		expect(audio?.suspends).toBe(1);
		expect(audio?.state).toBe('suspended');
		sound.play('tick.mp3');
		await settle();
		expect(audio?.started).toEqual([]);
		page.show();
		expect(audio?.state).toBe('running');
		sound.play('tick.mp3');
		await settle();
		expect(audio?.started).toEqual([{ url: 'tick.mp3', gain: 0.35 }]);
	});

	it('stops what plays as the page hides, so that none of it plays on once the page shows', async () => {
		const { page, sound, audio } = setUp();
		page.press();
		sound.play('round_win.mp3');
		await settle();
		expect(audio?.playing).toEqual(['round_win.mp3']);
		page.hide();
		expect(audio?.playing).toEqual([]);
		page.show();
		await settle();
		expect(audio?.state).toBe('running');
		expect(audio?.playing).toEqual([]);
	});

	it('plays nothing that the page hid before it could start', async () => {
		const { page, sound, audio } = setUp();
		page.press();
		sound.play('tick.mp3');
		page.hide();
		await settle();
		expect(audio?.started).toEqual([]);
	});

	it('creates nothing on a press while the page is hidden', () => {
		const { page, created } = setUp();
		page.hide();
		page.press();
		expect(created()).toBe(0);
	});

	it('drops a sound that would start late, rather than play it late', async () => {
		const page = fakePage();
		const audio = new FakeAudio();
		let time = 0;
		let arrive: (bytes: ArrayBuffer) => void = () => {};
		const sound = createPageSound({
			window: page.window,
			document: page.document,
			activated: () => true,
			createAudio: () => audio,
			fetchFile: () => new Promise((done) => (arrive = done)),
			volume: () => 1,
			now: () => time,
		});
		page.press();
		sound.play('flip.mp3');
		time += LATE_SOUND_MS + 1;
		arrive(new TextEncoder().encode('flip.mp3').buffer);
		await settle();
		expect(audio.started).toEqual([]);
		// The file is there now, and the next one plays at once.
		sound.play('flip.mp3');
		await settle();
		expect(audio.started).toEqual([{ url: 'flip.mp3', gain: 1 }]);
	});

	it('never plays in a burst what waited for a context the browser held back', async () => {
		const { page, sound, audio, advance } = setUp();
		if (!audio) throw new Error('no audio');
		audio.allowed = false;
		page.press();
		for (let second = 0; second < 4; second += 1) {
			sound.play('tick.mp3');
			advance(1000);
		}
		audio.allowed = true;
		page.press();
		await settle();
		expect(audio.started).toEqual([]);
	});

	it('plays nothing with the volume off, and the volume as it is when it starts', async () => {
		const { page, sound, audio, setVolume } = setUp();
		page.press();
		setVolume(0);
		sound.play('tick.mp3');
		await settle();
		expect(audio?.started).toEqual([]);
		setVolume(1);
		sound.play('tick.mp3');
		await settle();
		expect(audio?.started).toEqual([{ url: 'tick.mp3', gain: 1 }]);
	});

	it('plays an effect with its own gain at that gain times the volume', async () => {
		const { page, sound, audio, setVolume } = setUp();
		page.press();
		sound.play('pop.mp3', 0.45);
		await settle();
		setVolume(1);
		sound.play('pop.mp3', 0.45);
		sound.play('tap.mp3');
		await settle();
		expect(audio?.started.map(({ url }) => url)).toEqual(['pop.mp3', 'pop.mp3', 'tap.mp3']);
		expect(audio?.started[0]?.gain).toBeCloseTo(0.35 * 0.45);
		expect(audio?.started[1]?.gain).toBeCloseTo(0.45);
		expect(audio?.started[2]?.gain).toBe(1);
	});

	it('plays nothing at no gain, whatever the volume', async () => {
		const { page, sound, audio, setVolume } = setUp();
		page.press();
		setVolume(1);
		sound.play('pop.mp3', 0);
		await settle();
		expect(audio?.started).toEqual([]);
	});

	it('stays silent where the browser has no audio', async () => {
		const { page, sound, created, fetches } = setUp({ browserAudio: false });
		page.press();
		page.press();
		sound.load(['tick.mp3']);
		sound.play('tick.mp3');
		await settle();
		expect(created()).toBe(1);
		expect(fetches).toEqual([]);
	});

	it('is silent for a file that fails, and fetches it again the next time', async () => {
		const fail = new Set(['tick.mp3']);
		const { page, sound, audio, fetches } = setUp({ fail });
		page.press();
		sound.play('tick.mp3');
		await settle();
		expect(audio?.started).toEqual([]);
		fail.clear();
		sound.play('tick.mp3');
		await settle();
		expect(fetches).toEqual(['tick.mp3', 'tick.mp3']);
		expect(audio?.started).toEqual([{ url: 'tick.mp3', gain: 0.35 }]);
	});
});

describe('the page sound, at once', () => {
	it("starts a decoded sound in the same task it's asked for in, with no room or wait", async () => {
		const { page, sound, audio } = setUp();
		sound.load(['tap.mp3']);
		page.press();
		await settle();
		// A press, as the stage's, plays it before anything else runs.
		page.window.addEventListener('pointerdown', () => sound.playNow?.('tap.mp3'));
		page.press();
		expect(audio?.started).toEqual([{ url: 'tap.mp3', gain: 0.35 }]);
	});

	it('plays at its gain times the volume, and nothing with the volume off', async () => {
		const { page, sound, audio, setVolume } = setUp();
		sound.load(['pop.mp3']);
		page.press();
		await settle();
		sound.playNow?.('pop.mp3', 0.45);
		setVolume(0);
		sound.playNow?.('pop.mp3', 0.45);
		expect(audio?.started.map(({ url }) => url)).toEqual(['pop.mp3']);
		expect(audio?.started[0]?.gain).toBeCloseTo(0.35 * 0.45);
	});

	it('plays at the rate asked, faster and higher, and at its own without one', async () => {
		const { page, sound, audio, setVolume } = setUp();
		sound.load(['tick.mp3']);
		page.press();
		await settle();
		sound.playNow?.('tick.mp3');
		sound.playNow?.('tick.mp3', undefined, 2);
		sound.play('tick.mp3');
		await settle();
		expect(audio?.rates).toEqual([1, 2, 1]);
		// Off, nothing plays, at whatever rate.
		setVolume(0);
		sound.playNow?.('tick.mp3', undefined, 2);
		expect(audio?.rates).toEqual([1, 2, 1]);
	});

	it('plays nothing, then or later, before its file is decoded, and is ready the next time', async () => {
		const { page, sound, audio, fetches } = setUp();
		page.press();
		await settle();
		sound.playNow?.('tap.mp3');
		await settle();
		expect(audio?.started).toEqual([]);
		expect(fetches).toEqual(['tap.mp3']);
		sound.playNow?.('tap.mp3');
		expect(audio?.started).toEqual([{ url: 'tap.mp3', gain: 0.35 }]);
	});

	it('plays nothing, then or later, before the first press, nor while the page is hidden', async () => {
		const { page, sound, audio } = setUp();
		sound.load(['tap.mp3']);
		sound.playNow?.('tap.mp3');
		page.press();
		await settle();
		page.hide();
		sound.playNow?.('tap.mp3');
		page.show();
		await settle();
		expect(audio?.started).toEqual([]);
	});

	it('plays nothing while the context is still starting, and never once it has', async () => {
		const { page, sound, audio } = setUp();
		if (!audio) throw new Error('no audio');
		sound.load(['tap.mp3']);
		audio.allowed = false;
		page.press();
		await settle();
		sound.playNow?.('tap.mp3');
		audio.allowed = true;
		page.press();
		await settle();
		expect(audio.started).toEqual([]);
	});
});
