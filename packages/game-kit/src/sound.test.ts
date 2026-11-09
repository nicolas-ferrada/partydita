import { describe, expect, it } from 'vitest';
import { SOUND_FILES, SOUND_GAINS, soundsOf, ticker, type GameSound } from './sound';

function fakeSound() {
	const loaded: string[] = [];
	const played: string[] = [];
	const gains: (number | undefined)[] = [];
	const sound: GameSound = {
		load: (urls) => void loaded.push(...urls),
		play: (url, gain) => {
			played.push(url);
			gains.push(gain);
		},
	};
	return { sound, loaded, played, gains };
}

describe('the sound effects', () => {
	it('has a file of its own for each effect', () => {
		const files = Object.values(SOUND_FILES);
		for (const url of files) expect(url).toMatch(/\/sounds\/[a-z_]+\.mp3$/);
		expect(new Set(files).size).toBe(files.length);
	});

	it("loads a game's effects as it asks for them, and plays each by its name", () => {
		const { sound, loaded, played } = fakeSound();
		const sounds = soundsOf(sound, ['tick', 'flip']);
		expect(loaded).toEqual([SOUND_FILES.tick, SOUND_FILES.flip]);
		sounds.play('flip');
		expect(played).toEqual([SOUND_FILES.flip]);
	});

	it('plays an effect with its own gain at it, and every other at the page’s volume alone', () => {
		const { sound, played, gains } = fakeSound();
		const sounds = soundsOf(sound, ['pop', 'basta', 'lose', 'yourTurn']);
		sounds.play('pop');
		sounds.play('basta');
		expect(played).toEqual([SOUND_FILES.pop, SOUND_FILES.basta]);
		expect(gains).toEqual([SOUND_GAINS.pop, undefined]);
		expect(SOUND_GAINS.pop).toBeGreaterThan(0);
		expect(SOUND_GAINS.pop).toBeLessThan(1);
	});
});

describe('ticker', () => {
	/**
	 * The seconds that ticked, given each count in turn, whether the phase waits on the player, and
	 * the seconds under which it turns urgent, where the phase says.
	 */
	function ticks(
		counts: readonly (number | null)[],
		waits: (seconds: number | null) => boolean,
		urgentUnder?: number,
	) {
		const ticked: (number | null)[] = [];
		let now: number | null = null;
		const tick = ticker(() => ticked.push(now));
		for (const seconds of counts) {
			now = seconds;
			tick(seconds, waits(seconds), urgentUnder);
		}
		return ticked;
	}

	it('ticks once for each of the last seconds, from 4 down, and never at 0', () => {
		const counts = [7, 6, 5, 5, 4, 4, 4, 3, 2, 2, 1, 0, 0];
		expect(ticks(counts, () => true)).toEqual([4, 3, 2, 1]);
	});

	it('ticks from where a phase turns urgent, where it does sooner', () => {
		const counts = [12, 11, 10, 9, 8, 2, 1, 0];
		expect(ticks(counts, () => true, 10)).toEqual([9, 8, 2, 1]);
	});

	it('ticks nothing while the phase waits on someone else', () => {
		expect(ticks([4, 3, 2, 1], () => false)).toEqual([]);
	});

	it('goes on from the second it is in once the phase waits on the player', () => {
		expect(ticks([4, 3, 2, 1], (seconds) => seconds !== null && seconds < 3)).toEqual([2, 1]);
	});

	it('ticks nothing without a deadline or the server clock', () => {
		expect(ticks([null, null], () => true)).toEqual([]);
	});

	it('ticks a phase that comes after another ended', () => {
		expect(ticks([2, 1, 0, 30, 4, 3], () => true)).toEqual([2, 1, 4, 3]);
	});
});
