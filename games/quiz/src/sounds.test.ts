import { SOUND_FILES, type GameSound, type SoundEffect } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	audienceSnapshotOf,
	BETO,
	CARO,
	CLOSES_AT,
	DANI,
	DEADLINE,
	OPENS_AT,
	snapshotOf,
	VIEWS,
	ZOE,
} from './fixtures';
import { screenOf, type Screen } from './screen';
import { QUIZ_SOUNDS, quizSounds, soundsBetween, waitsOnYou } from './sounds';
import { NO_VOTES } from './vote';

type Phase = keyof typeof VIEWS;

/** Beto's screen in `phase`, unless told otherwise, with the view changed by `change`. */
const screenIn = (
	phase: Phase,
	change: object = {},
	options: Parameters<typeof snapshotOf>[1] = {},
): Screen => screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change }, ...options }));

/** Zoe's screen, who watches the question from no seat. */
const watching = (phase: Phase, change: object = {}): Screen =>
	screenIn(phase, change, { you: ZOE, watching: true });

const between = (before: Screen | null, now: Screen): SoundEffect[] => soundsBetween(before, now);

/** The next question, open, with nobody's answer in yet. */
const NEXT = { index: 4, answered: [], correct: null, result: null };

/** A page's sound that only records the files it's asked to play. */
function fakeSound() {
	const played: string[] = [];
	const loaded: string[] = [];
	const sound: GameSound = {
		load: (urls) => void loaded.push(...urls),
		play: (url) => void played.push(url),
	};
	const names = () =>
		played.map((url) => Object.entries(SOUND_FILES).find(([, file]) => file === url)?.[0]);
	return { sound, loaded, names };
}

describe('soundsBetween', () => {
	it('plays nothing on the first screen, which may come mid-phase', () => {
		for (const phase of Object.keys(VIEWS) as Phase[]) {
			for (const you of [ANA, BETO, CARO])
				expect(between(null, screenIn(phase, {}, { you }))).toEqual([]);
			expect(between(null, watching(phase)), phase).toEqual([]);
		}
	});

	it('plays nothing as a question comes or opens, nor as others answer', () => {
		expect(between(screenIn('reveal'), screenIn('question', NEXT))).toEqual([]);
		expect(
			between(screenIn('question', NEXT), screenIn('question', { ...NEXT, answered: [ANA] })),
		).toEqual([]);
		// The player's own answer: its tap played as they picked.
		expect(
			between(screenIn('question', NEXT), screenIn('question', { ...NEXT, answered: [BETO] })),
		).toEqual([]);
	});

	it('plays right or wrong at the reveal as the player answered, and the reveal for no answer', () => {
		const at = (you: string) =>
			between(screenIn('question', {}, { you }), screenIn('reveal', {}, { you }));
		expect(at(ANA)).toEqual(['correct']);
		expect(at(BETO)).toEqual(['wrong']);
		expect(at(CARO)).toEqual(['reveal']);
		expect(at(DANI)).toEqual(['reveal']);
	});

	it('plays the reveal for one who watches', () => {
		expect(between(watching('question'), watching('reveal'))).toEqual(['reveal']);
		// One the room counts among who watch, whatever the result says of their id.
		expect(
			between(
				screenIn('question', {}, { you: ANA, watching: true }),
				screenIn('reveal', {}, { you: ANA, watching: true }),
			),
		).toEqual(['reveal']);
	});

	it("plays the game's win for its winners, and the reveal for the rest", () => {
		expect(
			between(screenIn('reveal', {}, { you: ANA }), screenIn('game_over', {}, { you: ANA })),
		).toEqual(['gameWin']);
		expect(between(screenIn('reveal'), screenIn('game_over'))).toEqual(['reveal']);
		expect(between(watching('reveal'), watching('game_over'))).toEqual(['reveal']);
		// The game cut short mid-question, as too few were left.
		const early = { result: null, winners: [BETO], endReason: 'not_enough_players' };
		expect(between(screenIn('question'), screenIn('game_over', early))).toEqual(['gameWin']);
	});

	it('plays nothing as the same screen comes back, as when the room opens again', () => {
		for (const phase of Object.keys(VIEWS) as Phase[]) {
			for (const you of [ANA, BETO, CARO]) {
				const now = screenIn(phase, {}, { you });
				expect(between(now, screenIn(phase, {}, { you, live: false })), phase).toEqual([]);
				expect(between(screenIn(phase, {}, { you, live: false }), now), phase).toEqual([]);
				expect(between(now, screenIn(phase, {}, { you, step: 9 })), phase).toEqual([]);
			}
		}
	});

	it('plays what moved on while the room was opening again, once', () => {
		const away = screenIn('question', {}, { live: false, you: ANA });
		expect(between(away, screenIn('reveal', {}, { you: ANA }))).toEqual(['correct']);
		// A reveal missed while away, the next question's in its place.
		const later = { ...NEXT, index: 5, correct: 1, result: VIEWS.reveal.result };
		expect(
			between(screenIn('reveal', {}, { you: ANA }), screenIn('reveal', later, { you: ANA })),
		).toEqual(['correct']);
	});

	it('plays nothing for a phase this app can read no longer, nor right after one', () => {
		const unknown = screenOf(snapshotOf('a_newer_phase'));
		expect(between(screenIn('question'), unknown)).toEqual([]);
		expect(between(unknown, screenIn('reveal'))).toEqual([]);
	});
});

describe('waitsOnYou', () => {
	const open = { answered: [ANA] };

	it('waits on one who plays the question until they answer', () => {
		expect(waitsOnYou(screenIn('question', open), true)).toBe(true);
	});

	it('waits no more once they picked, or once the room counts their answer', () => {
		expect(waitsOnYou(screenIn('question', open), false)).toBe(false);
		expect(waitsOnYou(screenIn('question', { answered: [ANA, BETO] }), true)).toBe(false);
	});

	it('waits on nobody who watches, nor out of the question', () => {
		expect(waitsOnYou(watching('question', open), true)).toBe(false);
		expect(waitsOnYou(screenIn('question', open, { watching: true }), true)).toBe(false);
		expect(waitsOnYou(screenIn('reveal', open), true)).toBe(false);
		expect(waitsOnYou(screenIn('game_over', open), true)).toBe(false);
	});
});

describe('quizSounds', () => {
	it('fetches every effect it plays as it starts', () => {
		const { sound, loaded } = fakeSound();
		quizSounds(sound, { now: () => 0 });
		expect(loaded).toEqual(QUIZ_SOUNDS.map((effect) => SOUND_FILES[effect]));
	});

	it('plays what each screen brings, once, and nothing as the room opens again on it', () => {
		const { sound, names } = fakeSound();
		const sounds = quizSounds(sound, { now: () => 0 });
		const ana = { you: ANA };
		sounds.hear(screenIn('reveal', {}, ana));
		sounds.hear(screenIn('reveal', {}, { ...ana, live: false }));
		sounds.hear(screenIn('reveal', {}, ana));
		sounds.hear(screenIn('question', NEXT, ana));
		sounds.hear(screenIn('question', { ...NEXT, answered: [ANA] }, ana));
		sounds.hear(screenIn('reveal', { ...VIEWS.reveal, index: 4 }, ana));
		sounds.hear(screenIn('reveal', { ...VIEWS.reveal, index: 4 }, ana));
		sounds.hear(screenIn('game_over', {}, ana));
		sounds.hear(screenIn('game_over', {}, ana));
		expect(names()).toEqual(['correct', 'gameWin']);
	});

	/** The sounds Beto's screen plays, ticked four times a second through answering's last 10 s. */
	function ticks(
		screen: (now: number) => Screen,
		answering: (now: number) => boolean = () => true,
	) {
		const { sound, names } = fakeSound();
		let now = 0;
		const sounds = quizSounds(sound, { now: () => now });
		for (now = CLOSES_AT - 10_000; now <= DEADLINE + 1_000; now += 250)
			sounds.tick(screen(now), answering(now));
		return names();
	}

	const open = { answered: [ANA] };

	it("ticks each of answering's last seconds on the server's clock while the question waits on the player", () => {
		expect(ticks(() => screenIn('question', open))).toEqual(['tick', 'tick', 'tick', 'tick']);
	});

	it('ticks no more once the player picked, or once the room counts their answer', () => {
		expect(
			ticks(
				() => screenIn('question', open),
				(now) => now < CLOSES_AT - 2_500,
			),
		).toEqual(['tick', 'tick']);
		expect(
			ticks(
				() => screenIn('question', open),
				() => false,
			),
		).toEqual([]);
		expect(
			ticks((now) =>
				screenIn('question', { answered: now < CLOSES_AT - 2_500 ? [ANA] : [ANA, BETO] }),
			),
		).toEqual(['tick', 'tick']);
	});

	it('never ticks for one who watches, while the question is read alone, or out of the question', () => {
		expect(ticks(() => watching('question', open))).toEqual([]);
		expect(ticks(() => screenIn('question', open, { watching: true }))).toEqual([]);
		// Read alone until a moment before answering would close: the header counts to the opening.
		const reading = { ...open, opensAt: CLOSES_AT, closesAt: CLOSES_AT + 20_000 };
		expect(ticks(() => screenIn('question', reading))).toEqual([]);
		expect(ticks(() => screenIn('reveal', open, { deadline: CLOSES_AT }))).toEqual([]);
		expect(ticks(() => screenIn('game_over', open, { deadline: CLOSES_AT }))).toEqual([]);
	});

	it('never ticks before the clock is known', () => {
		const { sound, names } = fakeSound();
		const sounds = quizSounds(sound, { now: () => null });
		for (let i = 0; i < 40; i++) sounds.tick(screenIn('question', open), true);
		expect(names()).toEqual([]);
	});

	it('taps as the player answers, and for nothing else they ask', () => {
		const { sound, names } = fakeSound();
		const sounds = quizSounds(sound, { now: () => OPENS_AT });
		sounds.asked('answer');
		sounds.asked('report');
		sounds.asked('end');
		sounds.asked('finish');
		expect(names()).toEqual(['tap']);
	});
});

describe('in the audience', () => {
	const member = (phase: Phase): Screen => screenOf(audienceSnapshotOf(phase));

	it('plays right or wrong at the reveal as the member voted, never as the seat answered', () => {
		const at = (choice: number | null) =>
			soundsBetween(
				member('question'),
				member('reveal'),
				choice === null ? NO_VOTES : { taken: { index: 3, choice }, pending: [] },
			);
		// The seat answered Canberra, the right one.
		expect(at(1)).toEqual(['correct']);
		expect(at(0)).toEqual(['wrong']);
		expect(at(null)).toEqual(['reveal']);
		// A vote kept on another question is none on this one.
		const earlier = { taken: { index: 2, choice: 1 }, pending: [] };
		expect(soundsBetween(member('question'), member('reveal'), earlier)).toEqual(['reveal']);
	});
});
