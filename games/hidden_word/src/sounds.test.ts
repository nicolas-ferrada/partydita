import { SOUND_FILES, type GameSound, type SoundEffect } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, MOVES, snapshotOf, VIEWS, ZOE } from './fixtures';
import { screenOf, type Screen } from './screen';
import { HIDDEN_WORD_SOUNDS, hiddenWordSounds, soundsBetween, waitsOnYou } from './sounds';

type Phase = keyof typeof VIEWS;

/** Beto's screen in `phase`, unless told otherwise, with the view changed by `change`. */
const screenIn = (
	phase: Phase,
	change: object = {},
	options: Parameters<typeof snapshotOf>[1] = {},
): Screen => screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change }, ...options }));

/** Beto's screen as the turn after Dani's `move` shows it, Ana's. */
const after = (move: keyof typeof MOVES, options: Parameters<typeof snapshotOf>[1] = {}) =>
	screenIn('turn', MOVES[move], options);

const between = (before: Screen | null, now: Screen): SoundEffect[] => soundsBetween(before, now);

/** A word's result, as it ended: guessed by `by`, finished by them, or the balloon popped. */
const resultOf = (outcome: 'guessed' | 'completed' | 'popped', by: string | null = BETO) =>
	screenIn('word_result', { result: { ...VIEWS.word_result.result, outcome, by } });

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
	return { sound, played, loaded, names };
}

describe('soundsBetween', () => {
	it('plays nothing on the first screen, which may come mid-phase', () => {
		for (const phase of Object.keys(VIEWS) as Phase[]) {
			expect(between(null, screenIn(phase)), phase).toEqual([]);
			expect(between(null, screenIn(phase, {}, { you: DANI })), phase).toEqual([]);
		}
	});

	it('plays the right sound for a letter that is there, and the wrong one for any mistake', () => {
		const before = screenIn('turn');
		expect(between(before, after('hit'))).toEqual(['correct']);
		expect(between(before, after('miss'))).toEqual(['wrong']);
		expect(between(before, after('wrongWord'))).toEqual(['wrong']);
		expect(between(before, after('timeout'))).toEqual(['wrong']);
	});

	it('plays the move for its mover and for one who watches too', () => {
		expect(between(screenIn('turn', {}, { you: DANI }), after('miss', { you: DANI }))).toEqual([
			'wrong',
		]);
		const watching = { you: ZOE, watching: true };
		expect(between(screenIn('turn', {}, watching), after('hit', watching))).toEqual(['correct']);
	});

	it('plays the turn becoming the player’s over the move before it', () => {
		const ana = { you: ANA };
		expect(between(screenIn('turn', {}, ana), after('hit', ana))).toEqual(['yourTurn']);
		expect(between(screenIn('turn', {}, ana), after('miss', ana))).toEqual(['yourTurn']);
		expect(between(screenIn('turn', {}, ana), after('skipped', ana))).toEqual(['yourTurn']);
	});

	it('plays the turn as the player’s once, and never to one who watches', () => {
		const dani = { you: DANI };
		expect(between(screenIn('turn', {}, dani), screenIn('turn', {}, dani))).toEqual([]);
		const watching = { you: ANA, watching: true };
		expect(between(screenIn('turn', {}, watching), after('hit', watching))).toEqual(['correct']);
	});

	it('plays nothing for a turn that passed with no move, as one who left is skipped', () => {
		expect(between(screenIn('turn'), after('skipped'))).toEqual([]);
	});

	it('opens a new word with the reveal, or with the turn for the one who plays first', () => {
		const next = { round: 3, turn: 9, turnOf: CARO, last: null, misses: 0, guessed: [] };
		expect(between(screenIn('word_result'), screenIn('turn', next))).toEqual(['reveal']);
		expect(
			between(screenIn('word_result', {}, { you: CARO }), screenIn('turn', next, { you: CARO })),
		).toEqual(['yourTurn']);
	});

	it('plays a win for whoever got the word, the reveal for the rest, and a loss for everyone where it popped', () => {
		const before = screenIn('turn');
		expect(between(before, resultOf('guessed'))).toEqual(['roundWin']);
		expect(between(before, resultOf('completed'))).toEqual(['roundWin']);
		expect(between(before, resultOf('guessed', ANA))).toEqual(['reveal']);
		expect(between(before, resultOf('popped', null))).toEqual(['lose']);
	});

	it('plays a win only for whoever got the word, not for everyone who scored with it', () => {
		const ana = screenOf(snapshotOf('word_result', { view: VIEWS.word_result, you: ANA }));
		expect(VIEWS.word_result.result.points[ANA]).toBeGreaterThan(0);
		expect(between(screenIn('turn', {}, { you: ANA }), ana)).toEqual(['reveal']);
	});

	it("plays the game's win for its winners, and the reveal for the rest", () => {
		expect(between(screenIn('word_result'), screenIn('game_over'))).toEqual(['gameWin']);
		expect(
			between(screenIn('word_result', {}, { you: ANA }), screenIn('game_over', {}, { you: ANA })),
		).toEqual(['reveal']);
		// The game cut short mid-word, as too few were left.
		const early = { result: null, winners: [ANA], endReason: 'not_enough_players' };
		expect(between(screenIn('turn'), screenIn('game_over', early))).toEqual(['reveal']);
	});

	it('plays nothing as the same screen comes back, as when the room opens again', () => {
		for (const phase of Object.keys(VIEWS) as Phase[]) {
			for (const you of [BETO, DANI]) {
				const now = screenIn(phase, {}, { you });
				expect(between(now, screenIn(phase, {}, { you, live: false })), phase).toEqual([]);
				expect(between(screenIn(phase, {}, { you, live: false }), now), phase).toEqual([]);
			}
		}
		expect(
			between(screenIn('word_result'), screenIn('word_result', { ready: [ANA, BETO] })),
		).toEqual([]);
	});

	it('plays what moved on while the room was opening again, once', () => {
		const away = screenIn('turn', {}, { live: false });
		expect(between(away, after('hit'))).toEqual(['correct']);
		expect(between(screenIn('turn', {}, { live: false }), resultOf('popped', null))).toEqual([
			'lose',
		]);
	});

	it('plays nothing for a phase this app can read no longer, nor right after one', () => {
		const unknown = screenOf(snapshotOf('a_newer_phase'));
		expect(between(screenIn('turn'), unknown)).toEqual([]);
		expect(between(unknown, screenIn('word_result'))).toEqual([]);
	});
});

describe('waitsOnYou', () => {
	it('waits on the player on their own turn alone', () => {
		expect(waitsOnYou(screenIn('turn', {}, { you: DANI }))).toBe(true);
		expect(waitsOnYou(screenIn('turn'))).toBe(false);
	});

	it('waits on nobody out of the turns, nor on one who watches', () => {
		expect(waitsOnYou(screenIn('word_result', {}, { you: DANI }))).toBe(false);
		expect(waitsOnYou(screenIn('game_over', {}, { you: DANI }))).toBe(false);
		expect(waitsOnYou(screenIn('turn', { turnOf: ZOE }, { you: ZOE, watching: true }))).toBe(false);
	});
});

describe('hiddenWordSounds', () => {
	it('fetches every effect it plays as it starts', () => {
		const { sound, loaded } = fakeSound();
		hiddenWordSounds(sound, { now: () => 0 });
		expect(loaded).toEqual(HIDDEN_WORD_SOUNDS.map((effect) => SOUND_FILES[effect]));
	});

	it('plays what each screen brings, once, and nothing as the room opens again on it', () => {
		const { sound, names } = fakeSound();
		const sounds = hiddenWordSounds(sound, { now: () => 0 });
		const ana = { you: ANA };
		sounds.hear(screenIn('turn', {}, ana));
		sounds.hear(screenIn('turn', {}, { ...ana, live: false }));
		sounds.hear(screenIn('turn', {}, ana));
		sounds.hear(after('hit', ana));
		sounds.hear(after('hit', ana));
		sounds.hear(screenIn('word_result', {}, ana));
		sounds.hear(screenIn('game_over', {}, ana));
		expect(names()).toEqual(['yourTurn', 'reveal', 'reveal']);
	});

	it('plays the turn’s sound once as its call comes on a screen the news says nothing of', () => {
		const { sound, names } = fakeSound();
		const sounds = hiddenWordSounds(sound, { now: () => 0 });
		const mine = screenIn('turn', {}, { you: DANI });
		// The game's first screen, then the room saying the game started here: the call comes.
		sounds.hear(mine);
		sounds.hear(mine, { turn: VIEWS.turn.turn, call: 'turn' });
		sounds.hear(mine, { turn: VIEWS.turn.turn, call: 'turn' });
		expect(names()).toEqual(['yourTurn']);
	});

	it('plays the turn’s sound once where the news and the call both bring it', () => {
		const { sound, names } = fakeSound();
		const sounds = hiddenWordSounds(sound, { now: () => 0 });
		const ana = { you: ANA };
		sounds.hear(screenIn('turn', {}, ana));
		const called = { turn: MOVES.hit.turn, call: 'turn' } as const;
		sounds.hear(after('hit', ana), called);
		sounds.hear(after('hit', ana), called);
		expect(names()).toEqual(['yourTurn']);
	});

	it("ticks each of the turn's last seconds on the server's clock, on the player's turn alone", () => {
		const { sound, names } = fakeSound();
		let now = 0;
		const sounds = hiddenWordSounds(sound, { now: () => now });
		const deadline = 60_000;
		const mine = screenIn('turn', {}, { you: DANI, deadline });
		for (now = 50_000; now <= 61_000; now += 250) sounds.tick(mine);
		expect(names()).toEqual(['tick', 'tick', 'tick', 'tick']);
		const other = fakeSound();
		const quiet = hiddenWordSounds(other.sound, { now: () => now });
		for (now = 50_000; now <= 61_000; now += 250) quiet.tick(screenIn('turn', {}, { deadline }));
		for (now = 50_000; now <= 61_000; now += 250)
			quiet.tick(screenIn('word_result', {}, { you: DANI, deadline }));
		expect(other.names()).toEqual([]);
	});

	it('taps for what the player presses', () => {
		const { sound, played } = fakeSound();
		hiddenWordSounds(sound, { now: () => 0 }).play('tap');
		expect(played).toEqual([SOUND_FILES.tap]);
	});
});
