import { SOUND_FILES, type GameSound, type SoundEffect } from '@partydita/game-kit';
import { TUTTI_FRUTTI_PHASES, type TuttiFruttiPhase } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	audienceSnapshotOf,
	BETO,
	CARO,
	DANI,
	PRIVATE,
	snapshotOf,
	VIEWS,
	WRITE_ENDS_AT,
	ZOE,
} from './fixtures';
import { screenOf, type Screen } from './screen';
import { soundsBetween, TUTTI_FRUTTI_SOUNDS, tuttiFruttiSounds, waitsOnYou } from './sounds';

/** Beto's screen in `phase`, unless told otherwise, with the view changed by `change`. */
const screenIn = (
	phase: TuttiFruttiPhase,
	change: object = {},
	options: Parameters<typeof snapshotOf>[1] = {},
): Screen => screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change }, ...options }));

/** The effects that going from `before` to `now` plays, by name. */
const between = (before: Screen | null, now: Screen): SoundEffect[] => soundsBetween(before, now);

/** The round's result, with the round's points changed to `points`. */
const resultWith = (points: Readonly<Record<string, number>>, options = {}) => {
	const view = VIEWS.round_result as { result: object };
	return screenIn('round_result', { result: { ...view.result, points } }, options);
};

/** The review, on the category at `reviewIndex` of `round`. */
const reviewAt = (reviewIndex: number, round = 2) => screenIn('review', { reviewIndex, round });

/** A page's sound that only records the files it's asked to play, and at what gain. */
function fakeSound() {
	const played: [string, number | undefined][] = [];
	const loaded: string[] = [];
	const sound: GameSound = {
		load: (urls) => void loaded.push(...urls),
		play: (url, gain) => void played.push([url, gain]),
	};
	const nameOf = (url: string) => Object.entries(SOUND_FILES).find(([, file]) => file === url)?.[0];
	const names = () => played.map(([url]) => nameOf(url));
	return { sound, played, loaded, names };
}

describe('soundsBetween', () => {
	it('plays nothing on the first screen, which may come mid-phase', () => {
		for (const phase of TUTTI_FRUTTI_PHASES)
			expect(between(null, screenIn(phase)), phase).toEqual([]);
	});

	it('opens the players’ categories, the draw and each round’s writing with the reveal', () => {
		expect(between(screenIn('game_over'), screenIn('category_write'))).toEqual(['reveal']);
		expect(between(screenIn('category_write'), screenIn('category_draw'))).toEqual(['reveal']);
		expect(between(screenIn('category_draw'), screenIn('writing'))).toEqual(['reveal']);
		expect(between(screenIn('round_result'), screenIn('writing', { round: 3 }))).toEqual([
			'reveal',
		]);
	});

	it('sounds STOP! for everyone as someone calls it', () => {
		expect(between(screenIn('writing'), screenIn('closing'))).toEqual(['basta']);
		expect(between(screenIn('writing'), screenIn('closing', {}, { you: CARO }))).toEqual(['basta']);
	});

	it('opens the review with the reveal as the time ran out, and with nothing after STOP!', () => {
		expect(between(screenIn('writing'), screenIn('review'))).toEqual(['reveal']);
		expect(between(screenIn('closing'), screenIn('review'))).toEqual([]);
	});

	it('flips as the review turns to the next category, and on nothing else', () => {
		expect(between(reviewAt(0), reviewAt(1))).toEqual(['flip']);
		expect(between(reviewAt(1), reviewAt(0, 3))).toEqual(['flip']);
		const view = VIEWS.review as { review: { groups: object[] }[] };
		const objected = view.review.map((category) => ({
			...category,
			groups: category.groups.map((group) => ({ ...group, objectors: [ANA, DANI] })),
		}));
		expect(
			between(reviewAt(1), screenIn('review', { review: objected, ready: [ANA, BETO] })),
		).toEqual([]);
	});

	it('plays a win for those who made the round’s best, a tie included, and the reveal for the rest', () => {
		const before = screenIn('review');
		expect(between(before, screenIn('round_result'))).toEqual(['roundWin']);
		expect(between(before, screenIn('round_result', {}, { you: CARO }))).toEqual(['reveal']);
		const tie = { [ANA]: 25, [BETO]: 25, [CARO]: 10 };
		expect(between(before, resultWith(tie, { you: ANA }))).toEqual(['roundWin']);
		expect(between(before, resultWith(tie))).toEqual(['roundWin']);
	});

	it('plays the reveal for everyone after a round nobody scored', () => {
		const none = { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 };
		expect(between(screenIn('closing'), resultWith(none))).toEqual(['reveal']);
		expect(between(screenIn('closing'), resultWith({}))).toEqual(['reveal']);
	});

	it("plays the game's win for its winners, and the reveal for the rest", () => {
		const before = screenIn('round_result');
		expect(between(before, screenIn('game_over'))).toEqual(['gameWin']);
		expect(between(before, screenIn('game_over', {}, { you: ANA }))).toEqual(['reveal']);
		expect(between(before, screenIn('game_over', {}, { you: ZOE, watching: true }))).toEqual([
			'reveal',
		]);
	});

	it('plays nothing as the same phase comes back, as when the room opens again', () => {
		for (const phase of TUTTI_FRUTTI_PHASES) {
			const now = screenIn(phase);
			expect(between(now, screenIn(phase, {}, { live: false })), phase).toEqual([]);
			expect(between(screenIn(phase, {}, { live: false }), screenIn(phase)), phase).toEqual([]);
		}
	});

	it('plays nothing for a phase this app can read no longer, nor right after one', () => {
		const unknown = screenOf(snapshotOf('a_newer_phase'));
		expect(between(screenIn('writing'), unknown)).toEqual([]);
		expect(between(unknown, screenIn('closing'))).toEqual([]);
	});
});

describe('waitsOnYou', () => {
	it('waits on the player’s category, their review and their result until they’re ready', () => {
		expect(waitsOnYou(screenIn('category_write'), false)).toBe(true);
		expect(waitsOnYou(screenIn('category_write', { ready: [ANA, BETO] }), false)).toBe(false);
		expect(waitsOnYou(screenIn('review'), false)).toBe(true);
		expect(waitsOnYou(screenIn('review', { ready: [BETO] }), false)).toBe(false);
		expect(waitsOnYou(screenIn('round_result'), false)).toBe(true);
		expect(waitsOnYou(screenIn('round_result', { ready: [BETO] }), false)).toBe(false);
	});

	it('waits on the player’s writing while their sheet does, until it’s full or locked', () => {
		expect(waitsOnYou(screenIn('writing'), true)).toBe(true);
		expect(waitsOnYou(screenIn('writing'), false)).toBe(false);
		expect(waitsOnYou(screenIn('closing'), true)).toBe(false);
	});

	it('waits on nobody in the draw nor at the game’s end, and never on one who watches', () => {
		expect(waitsOnYou(screenIn('category_draw'), true)).toBe(false);
		expect(waitsOnYou(screenIn('game_over'), true)).toBe(false);
		const zoe = { you: ZOE, own: PRIVATE.spectator() };
		for (const phase of ['category_write', 'writing', 'review', 'round_result'] as const)
			expect(waitsOnYou(screenIn(phase, {}, zoe), true), phase).toBe(false);
		expect(waitsOnYou(screenIn('review', {}, { watching: true }), true)).toBe(false);
	});

	it('waits on nothing without a phase this app can read', () => {
		expect(waitsOnYou(screenOf(snapshotOf('a_newer_phase')), true)).toBe(false);
	});

	it('waits on someone in the audience only for their sheet, never for a "Ready"', () => {
		const audience = (phase: TuttiFruttiPhase): Screen => screenOf(audienceSnapshotOf(phase));
		expect(waitsOnYou(audience('writing'), true)).toBe(true);
		expect(waitsOnYou(audience('writing'), false)).toBe(false);
		for (const phase of ['category_write', 'review', 'round_result'] as const)
			expect(waitsOnYou(audience(phase), true), phase).toBe(false);
	});
});

describe('tuttiFruttiSounds', () => {
	it('fetches every effect the game plays as it mounts', () => {
		const { sound, loaded } = fakeSound();
		tuttiFruttiSounds(sound, { now: () => 0 });
		expect(loaded).toEqual(TUTTI_FRUTTI_SOUNDS.map((effect) => SOUND_FILES[effect]));
	});

	it('plays what each screen brings, once', () => {
		const { sound, names } = fakeSound();
		const sounds = tuttiFruttiSounds(sound, { now: () => 0 });
		const closing = screenIn('closing');
		sounds.hear(screenIn('writing'));
		sounds.hear(closing);
		sounds.hear(closing);
		sounds.hear(screenIn('review', { reviewIndex: 0 }));
		sounds.hear(screenIn('review'));
		expect(names()).toEqual(['basta', 'flip']);
	});

	it('ticks each of the writing’s last 9 seconds while the sheet waits, on when its time runs out', () => {
		const { sound, names } = fakeSound();
		let now = WRITE_ENDS_AT - 10_000;
		const sounds = tuttiFruttiSounds(sound, { now: () => now });
		const writing = screenIn('writing', {}, { deadline: WRITE_ENDS_AT + 2_000 });
		sounds.tick(writing, true);
		expect(names()).toEqual([]);
		now = WRITE_ENDS_AT - 9_000;
		sounds.tick(writing, true);
		sounds.tick(writing, true);
		now = WRITE_ENDS_AT - 8_000;
		sounds.tick(writing, true);
		expect(names()).toEqual(['tick', 'tick']);
		// The sheet filled: no more.
		now = WRITE_ENDS_AT - 7_000;
		sounds.tick(writing, false);
		expect(names()).toEqual(['tick', 'tick']);
	});

	it('ticks the review’s last 4 seconds until the player is ready, and never as STOP! closes', () => {
		const { sound, names } = fakeSound();
		let now = 95_000;
		const sounds = tuttiFruttiSounds(sound, { now: () => now });
		const review = screenIn('review', {}, { deadline: 100_000 });
		sounds.tick(review, false);
		expect(names()).toEqual([]);
		now = 96_000;
		sounds.tick(review, false);
		now = 97_000;
		sounds.tick(screenIn('review', { ready: [BETO] }, { deadline: 100_000 }), false);
		sounds.tick(screenIn('closing', {}, { deadline: 100_000 }), true);
		expect(names()).toEqual(['tick']);
	});

	it('ticks each step of the draw, and pops softly as it lands', () => {
		const { sound, played, names } = fakeSound();
		const sounds = tuttiFruttiSounds(sound, { now: () => 0 });
		sounds.step(false);
		sounds.step(false);
		sounds.step(true);
		expect(names()).toEqual(['tick', 'tick', 'pop']);
		expect(played.map(([, gain]) => gain)).toEqual([undefined, undefined, 0.45]);
	});

	it('taps as the player sends their category, and plays nothing for their other asks', () => {
		const { sound, names } = fakeSound();
		const sounds = tuttiFruttiSounds(sound, { now: () => 0 });
		sounds.asked('category');
		for (const kind of ['end', 'basta', 'ready', 'finish'] as const) sounds.asked(kind);
		expect(names()).toEqual(['tap']);
	});
});
