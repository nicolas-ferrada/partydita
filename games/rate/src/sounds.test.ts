import { SOUND_FILES, type GameSound, type SoundEffect } from '@partydita/game-kit';
import { RATE_GUESS_POINTS, RATE_PHASES, type RatePhase } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	audienceOf,
	BETO,
	CARO,
	DANI,
	NOW,
	PRIVATE,
	snapshotOf,
	VIEWS,
	WRITE_ENDS_AT,
	ZOE,
} from './fixtures';
import { screenOf, type Screen } from './screen';
import { RATE_SOUNDS, rateSounds, soundsBetween, waitsOnYou } from './sounds';

type Options = Parameters<typeof snapshotOf>[1];

/** Beto's screen in `phase`, unless told otherwise, with the view changed by `change`. */
function screenIn(phase: RatePhase, change: object = {}, options: Options = {}): Screen {
	const screen = screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change }, ...options }));
	if (screen.game === null) throw new Error(`The ${phase} view is off the API’s shape`);
	return screen;
}

/** Beto's screen on the rating of the round's but at `index`, changed as `screenIn` does. */
const ratingAt = (index: number, change: object = {}, options: Options = {}): Screen =>
	screenIn('rating', { index, current: { id: index, text: `but ${index}` }, ...change }, options);

/** The effects that going from `before` to `now` plays, by name. */
const between = (before: Screen | null, now: Screen): SoundEffect[] => soundsBetween(before, now);

/** The reveal of the fixtures' second but, Ana's, its number 9, changed by `change`. */
const revealing = (change: object = {}, options: Parameters<typeof snapshotOf>[1] = {}) => {
	const [first, onScreen] = VIEWS.reveal.rated;
	return screenIn('reveal', { rated: [first, { ...onScreen, ...change }] }, options);
};

/** The round's result, with the round's points changed to `points`. */
const resultWith = (points: Readonly<Record<string, number>>, options = {}) =>
	screenIn('round_result', { result: { ...VIEWS.round_result.result, points } }, options);

/** A page's sound that only records the files it's asked to play. */
function fakeSound() {
	const played: string[] = [];
	const loaded: string[] = [];
	const sound: GameSound = {
		load: (urls) => void loaded.push(...urls),
		play: (url) => void played.push(url),
	};
	const nameOf = (url: string) => Object.entries(SOUND_FILES).find(([, file]) => file === url)?.[0];
	const names = () => played.map(nameOf);
	return { sound, loaded, names };
}

describe('soundsBetween', () => {
	it('plays nothing on the first screen, which may come mid-phase', () => {
		for (const phase of RATE_PHASES) expect(between(null, screenIn(phase)), phase).toEqual([]);
	});

	it('opens each round’s writing with the reveal', () => {
		expect(between(screenIn('round_result'), screenIn('writing', { round: 2 }))).toEqual([
			'reveal',
		]);
	});

	it('flips as each but comes up to be guessed', () => {
		expect(between(screenIn('writing'), ratingAt(0))).toEqual(['flip']);
		expect(between(screenIn('reveal'), ratingAt(2))).toEqual(['flip']);
	});

	it('plays right as the number shows for whoever guessed it exactly, and the vote for the rest', () => {
		// Caro guessed 9, Beto 8 and Dani 6.
		const rating = screenIn('rating');
		expect(between(rating, revealing({}, { you: CARO }))).toEqual(['correct']);
		expect(between(rating, revealing())).toEqual(['vote']);
		expect(between(rating, revealing({}, { you: DANI }))).toEqual(['vote']);
	});

	it('reads the exact guess against the number, never what it scored', () => {
		const rating = screenIn('rating');
		expect(between(rating, revealing({ points: { [CARO]: 0, [BETO]: 3 } }, { you: CARO }))).toEqual(
			['correct'],
		);
		expect(between(rating, revealing({ points: { [CARO]: 0, [BETO]: 3 } }))).toEqual(['vote']);
	});

	it('plays right for the author where their points reach what a guess one away scores', () => {
		const { oneAway } = RATE_GUESS_POINTS;
		const rating = screenIn('rating');
		const asAna = { you: ANA };
		expect(between(rating, revealing({ writer: oneAway }, asAna))).toEqual(['correct']);
		expect(between(rating, revealing({ writer: oneAway + 1 }, asAna))).toEqual(['correct']);
		expect(between(rating, revealing({ writer: oneAway - 1 }, asAna))).toEqual(['vote']);
		expect(between(rating, revealing({ writer: 0 }, asAna))).toEqual(['vote']);
	});

	it('plays the vote for one who watches', () => {
		const watching = { you: ZOE, watching: true };
		expect(between(screenIn('rating', {}, watching), revealing({}, watching))).toEqual(['vote']);
	});

	it('plays the round’s win for those who made its best, a tie included, and the reveal for the rest', () => {
		const before = screenIn('reveal');
		// Caro scored 7, the most.
		expect(between(before, screenIn('round_result', {}, { you: CARO }))).toEqual(['roundWin']);
		expect(between(before, screenIn('round_result'))).toEqual(['reveal']);
		const tie = { [ANA]: 4, [BETO]: 7, [CARO]: 7 };
		expect(between(before, resultWith(tie))).toEqual(['roundWin']);
		expect(between(before, resultWith(tie, { you: ANA }))).toEqual(['reveal']);
	});

	it('plays the reveal at a round’s result where nobody scored', () => {
		const nobody = { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 };
		expect(between(screenIn('writing'), resultWith(nobody))).toEqual(['reveal']);
	});

	it('plays the game’s win for its winners, and the reveal for everyone else', () => {
		const before = screenIn('round_result');
		expect(between(before, screenIn('game_over'))).toEqual(['gameWin']);
		expect(between(before, screenIn('game_over', {}, { you: CARO }))).toEqual(['reveal']);
		expect(between(screenIn('rating'), screenIn('game_over', { winners: [] }))).toEqual(['reveal']);
	});

	it('plays nothing as the same phase comes again, as the room opens again or its view changes', () => {
		expect(between(screenIn('writing'), screenIn('writing', { ready: [CARO, DANI, ANA] }))).toEqual(
			[],
		);
		expect(
			between(screenIn('rating'), screenIn('rating', { raters: [CARO, DANI], guessed: 2 })),
		).toEqual([]);
		expect(between(revealing({}, { you: CARO }), revealing({}, { you: CARO }))).toEqual([]);
		expect(
			between(screenIn('round_result'), screenIn('round_result', { ready: [CARO, BETO] })),
		).toEqual([]);
		expect(between(screenIn('game_over'), screenIn('game_over'))).toEqual([]);
		expect(between(screenIn('rating', {}, { live: false }), screenIn('rating'))).toEqual([]);
	});

	it('plays the latest news once, where it came while the room opened again', () => {
		expect(between(screenIn('rating', {}, { live: false }), revealing({}, { you: CARO }))).toEqual([
			'correct',
		]);
	});

	it('plays nothing after a screen it couldn’t read, which may have hidden a change', () => {
		const unread = screenOf(snapshotOf('lobby'));
		expect(unread.game).toBeNull();
		expect(between(unread, screenIn('rating'))).toEqual([]);
	});
});

describe('waitsOnYou', () => {
	const writing = (change: object = {}, options: Parameters<typeof snapshotOf>[1] = {}) =>
		screenIn('writing', change, { own: PRIVATE.writing(), ...options });
	const rating = (change: object = {}, options: Parameters<typeof snapshotOf>[1] = {}) =>
		screenIn('rating', change, { own: PRIVATE.rating(), ...options });

	it('waits on a player who writes until their but is in', () => {
		expect(waitsOnYou(writing())).toBe(true);
		expect(waitsOnYou(writing({ ready: [CARO, BETO] }))).toBe(false);
	});

	it('waits for no but from one who watches, one with no number, or before their view comes', () => {
		expect(waitsOnYou(writing({}, { watching: true }))).toBe(false);
		expect(waitsOnYou(writing({}, { own: PRIVATE.writing(1, null) }))).toBe(false);
		expect(waitsOnYou(writing({}, { own: null }))).toBe(false);
	});

	it('waits on one who may guess the but until they did', () => {
		expect(waitsOnYou(rating())).toBe(true);
		expect(waitsOnYou(rating({ raters: [CARO, BETO] }))).toBe(false);
	});

	it('waits on nobody’s guess of their own but, nor on one who watches', () => {
		expect(waitsOnYou(rating({}, { own: { ...PRIVATE.rating(), own: true } }))).toBe(false);
		expect(waitsOnYou(rating({}, { watching: true }))).toBe(false);
		// Their view of the last but, as the next comes.
		expect(waitsOnYou(rating({}, { own: PRIVATE.rating(0) }))).toBe(false);
	});

	it('waits on a player at the round’s result until they’re ready', () => {
		expect(waitsOnYou(screenIn('round_result'))).toBe(true);
		expect(waitsOnYou(screenIn('round_result', { ready: [CARO, BETO] }))).toBe(false);
		expect(waitsOnYou(screenIn('round_result', {}, { watching: true }))).toBe(false);
	});

	it('waits on nobody through a reveal or the game’s end', () => {
		expect(waitsOnYou(screenIn('reveal', {}, { own: PRIVATE.reveal() }))).toBe(false);
		expect(waitsOnYou(screenIn('game_over', {}, { own: PRIVATE.over() }))).toBe(false);
	});

	it('waits on nothing from someone in the audience, whose seat plays with their vote or without', () => {
		for (const phase of RATE_PHASES) {
			expect(waitsOnYou(screenOf(audienceOf(phase))), phase).toBe(false);
		}
	});
});

describe('rateSounds', () => {
	it('fetches every effect it plays as it starts', () => {
		const { sound, loaded } = fakeSound();
		rateSounds(sound, { now: () => NOW });
		expect(loaded).toEqual(RATE_SOUNDS.map((effect) => SOUND_FILES[effect]));
	});

	it('plays each new screen’s news once, through a round', () => {
		const { sound, names } = fakeSound();
		const sounds = rateSounds(sound, { now: () => NOW });
		const own = { you: CARO };
		sounds.hear(screenIn('writing', {}, own));
		sounds.hear(screenIn('writing', { ready: [CARO] }, own));
		sounds.hear(ratingAt(0, {}, own));
		sounds.hear(revealing({}, own));
		sounds.hear(revealing({}, own));
		sounds.hear(screenIn('round_result', {}, own));
		expect(names()).toEqual(['flip', 'correct', 'roundWin']);
	});

	it('ticks each of the writing’s last 9 seconds while the player’s but isn’t in, on the writing’s end', () => {
		const { sound, names } = fakeSound();
		let now = WRITE_ENDS_AT - 10_000;
		const sounds = rateSounds(sound, { now: () => now });
		const writing = screenIn(
			'writing',
			{},
			{ own: PRIVATE.writing(), deadline: WRITE_ENDS_AT + 1_500 },
		);
		for (; now < WRITE_ENDS_AT; now += 250) sounds.tick(writing);
		expect(names()).toEqual(Array(9).fill('tick'));
	});

	it('ticks none of the writing once the player’s but is in', () => {
		const { sound, names } = fakeSound();
		let now = WRITE_ENDS_AT - 10_000;
		const sounds = rateSounds(sound, { now: () => now });
		const sent = screenIn('writing', { ready: [BETO] }, { own: PRIVATE.writing() });
		for (; now < WRITE_ENDS_AT; now += 250) sounds.tick(sent);
		expect(names()).toEqual([]);
	});

	it('ticks each of the guess’s last 4 seconds while the player hasn’t guessed, on its deadline', () => {
		const { sound, names } = fakeSound();
		const deadline = NOW + 15_000;
		let now = deadline - 10_000;
		const sounds = rateSounds(sound, { now: () => now });
		const rating = screenIn('rating', {}, { own: PRIVATE.rating(), deadline });
		for (; now < deadline; now += 250) sounds.tick(rating);
		expect(names()).toEqual(Array(4).fill('tick'));
	});

	it('plays any effect it’s asked for, as a press taps', () => {
		const { sound, names } = fakeSound();
		rateSounds(sound, { now: () => NOW }).play('tap');
		expect(names()).toEqual(['tap']);
	});
});
