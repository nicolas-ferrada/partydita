// 21's sounds, as the production client plays them, each brought by the room's news and the
// server's clock: a card dealt as each hand starts and as each card of the player's comes, the epic
// one for their 21 on the deal and right for a 21 a hit made, the flip as every hand turns and then
// their outcome, the game's end, and the hand's last seconds while it waits on them.
import {
	SOUND_FILES,
	type GameSnapshot,
	type GameSound,
	type SoundEffect,
} from '@partydita/game-kit';
import { TWENTY_ONE_PHASES, twentyOneTurnAt } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { cheerAfter, heldOf, NATURAL_NEWS_MS, type Cheer, type Held } from './cheer';
import { ANA, BETO, CARO, DANI, OWN, PLAY_ENDS_AT, snapshotOf, VIEWS, ZOE } from './fixtures';
import { screenOf } from './screen';
import {
	heardOf,
	soundsBetween,
	TWENTY_ONE_SOUNDS,
	twentyOneSounds,
	waitsOnYou,
	type Heard,
} from './sounds';
import { followTurn } from './turn';

type Options = NonNullable<Parameters<typeof snapshotOf>[1]>;

/** When the fixtures' hand is dealt, on the server's clock. */
const DEALT_AT = VIEWS.play.dealtAt;

/** When the fixtures' hand turns face up, on the server's clock. */
const AT = twentyOneTurnAt(VIEWS.result);

/** The fixtures' hand as it's dealt: everyone's first card and a back. */
const DEALT = {
	...VIEWS.play,
	hands: {
		[ANA]: { cards: ['KD'], hidden: 1, done: false },
		[BETO]: { cards: ['9S'], hidden: 1, done: false },
		[CARO]: { cards: ['AH'], hidden: 1, done: false },
		[DANI]: { cards: ['5C'], hidden: 1, done: false },
	},
};

/** Beto's own two cards, as his view of the hand brings them. */
const TWO = { hand: 3, cards: ['9S', '7D'], done: false };

/** Beto's 21 on the deal, as his own view brings it, and the table's first card of it. */
const NATURAL = { hand: 3, cards: ['AS', 'KH'], done: true };
const NATURAL_SHOWN = {
	...DEALT,
	hands: { ...DEALT.hands, [BETO]: { cards: ['AS'], hidden: 1, done: false } },
};

/** The last hand's result, turned long before this one was dealt. */
const LAST = { ...VIEWS.result, hand: 2, revealAt: DEALT_AT - 5_000 };

/** The fixtures' hand as it's dealt, on the screen of Beto unless told otherwise. */
const dealt = (options: Options = {}): GameSnapshot =>
	snapshotOf('play', { view: DEALT, own: TWO, ...options });

/** The fixtures' hand as it's played, its view changed by `change`. */
const played = (change: object, options: Options = {}): GameSnapshot =>
	snapshotOf('play', { view: { ...DEALT, ...change }, own: TWO, ...options });

/** Beto's hand, once he hit: one more card face down to the table. */
const BETO_HIT = { hands: { ...DEALT.hands, [BETO]: { cards: ['9S'], hidden: 2, done: false } } };

/** The fixtures' hand settled, its view changed by `change`. */
const settled = (change: object = {}, options: Options = {}): GameSnapshot =>
	snapshotOf('result', { view: { ...VIEWS.result, ...change }, ...options });

/** The last hand settled, long turned. */
const last = (options: Options = {}): GameSnapshot =>
	snapshotOf('result', { view: LAST, ...options });

/**
 * The fixtures' hand late in its play, every card in it that the result shows: Beto's own view
 * on his screen alone.
 */
const midHand = (options: Options = {}): GameSnapshot =>
	snapshotOf('play', { own: (options.you ?? BETO) === BETO ? OWN : null, ...options });

/**
 * A screen of the game as `Game.svelte` follows it: each snapshot read at `now` on the server's
 * clock, its hand turned as `followTurn` holds it, and what it cheers of the player's own hand.
 */
function follower(): (snapshot: GameSnapshot, now: number | null) => Heard {
	const turn = followTurn();
	let held: Held | null = null;
	let cheer: Cheer | null = null;
	return (snapshot, now) => {
		const screen = screenOf(snapshot);
		const next = heldOf(screen.game, screen.own, screen.you);
		cheer = cheerAfter(cheer, held, next, now);
		held = next;
		return heardOf(screen, turn.of(screen.game, now), cheer);
	};
}

/** What a scripted game plays at each step: a snapshot, at its time on the server's clock. */
function script(steps: readonly (readonly [GameSnapshot, number | null])[]): SoundEffect[][] {
	const see = follower();
	let before: Heard | null = null;
	return steps.map(([snapshot, now]) => {
		const heard = see(snapshot, now);
		const sounds = soundsBetween(before, heard);
		before = heard;
		return sounds;
	});
}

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
	it('plays nothing on the first screen, which may come mid-hand or after the turn', () => {
		for (const phase of TWENTY_ONE_PHASES) {
			for (const you of [ANA, BETO, DANI, ZOE]) {
				for (const turned of [false, true]) {
					const now = heardOf(screenOf(snapshotOf(phase, { you })), turned, null);
					expect(soundsBetween(null, now), `${phase} ${you} ${turned}`).toEqual([]);
				}
			}
		}
		// A 21 on the deal that the screen came in on long after it.
		expect(
			script([[played(NATURAL_SHOWN, { own: NATURAL }), DEALT_AT + NATURAL_NEWS_MS + 1]]),
		).toEqual([[]]);
	});

	it('deals as each new hand starts, for everyone, one who watches included', () => {
		for (const you of [BETO, ANA, ZOE]) {
			const own = you === BETO ? TWO : null;
			expect(
				script([
					[last({ you }), DEALT_AT - 1_000],
					[dealt({ you, own }), DEALT_AT + 100],
				]),
				you,
			).toEqual([[], ['deal']]);
		}
	});

	it('deals a card of the player’s own as it comes, and plays right for one that makes 21', () => {
		const hit = (cards: readonly string[], done: boolean) =>
			script([
				[dealt(), DEALT_AT + 100],
				// The table's view comes first, with Beto's own view still of two cards.
				[played(BETO_HIT), DEALT_AT + 2_000],
				[played(BETO_HIT, { own: { hand: 3, cards, done } }), DEALT_AT + 2_100],
				[played(BETO_HIT, { own: { hand: 3, cards, done } }), DEALT_AT + 2_500],
			]);
		expect(hit(['9S', '7D', '4H'], false)).toEqual([[], [], ['deal'], []]);
		expect(hit(['9S', '7D', '5H'], true)).toEqual([[], [], ['correct'], []]);
		// Over 21.
		expect(hit(['9S', '7D', 'KH'], true)).toEqual([[], [], ['deal'], []]);
		// Before the player's own view of the hand came, by the table's view alone.
		expect(
			script([
				[dealt({ own: null }), DEALT_AT + 100],
				[played(BETO_HIT, { own: null }), DEALT_AT + 2_000],
			]),
		).toEqual([[], ['deal']]);
	});

	it('plays nothing as anyone else hits or stands', () => {
		const others = {
			hands: {
				...DEALT.hands,
				[ANA]: { cards: ['KD'], hidden: 2, done: false },
				[CARO]: { cards: ['AH'], hidden: 1, done: true },
			},
		};
		for (const you of [BETO, ZOE]) {
			const own = you === BETO ? TWO : null;
			expect(
				script([
					[dealt({ you, own }), DEALT_AT + 100],
					[played(others, { you, own }), DEALT_AT + 2_000],
				]),
				you,
			).toEqual([[], []]);
		}
	});

	it('plays the epic one for a 21 on the deal, after the deal, only within 3 s of it', () => {
		const stale = { hand: 2, cards: ['4S', '6D', 'KC'], done: true };
		const natural = (at: number) =>
			script([
				[last(), DEALT_AT - 1_000],
				// The hand's view comes first, the player's own a moment after it.
				[played(NATURAL_SHOWN, { own: stale }), DEALT_AT + 100],
				[played(NATURAL_SHOWN, { own: NATURAL }), at],
				[played(NATURAL_SHOWN, { own: NATURAL }), at + 500],
			]);
		expect(natural(DEALT_AT + 300)).toEqual([[], ['deal'], ['blackjack'], []]);
		expect(natural(DEALT_AT + NATURAL_NEWS_MS)).toEqual([[], ['deal'], ['blackjack'], []]);
		expect(natural(DEALT_AT + NATURAL_NEWS_MS + 1)).toEqual([[], ['deal'], [], []]);
		// Both views at once: the epic one alone, as the production client plays it.
		expect(
			script([
				[last(), DEALT_AT - 1_000],
				[played(NATURAL_SHOWN, { own: NATURAL }), DEALT_AT + 100],
			]),
		).toEqual([[], ['blackjack']]);
	});

	it('plays the epic one with its cheer on a first screen within 3 s of the deal, as the production client does', () => {
		expect(script([[played(NATURAL_SHOWN, { own: NATURAL }), DEALT_AT + 1_000]])).toEqual([
			['blackjack'],
		]);
	});

	it('turns every hand with the flip, then the player’s outcome, at the moment on the server’s clock', () => {
		const turning = (options: Options = {}) =>
			script([
				[midHand(options), 15_000],
				[settled({}, options), VIEWS.result.revealAt + 100],
				[settled({}, options), AT - 1],
				[settled({}, options), AT],
				[settled({}, options), AT + 1_000],
			]);
		expect(turning()).toEqual([[], [], [], ['flip', 'roundWin'], []]);
		// Ana lost the hand to Beto, Dani went over, and Zoe watches.
		expect(turning({ you: ANA })).toEqual([[], [], [], ['flip', 'lose'], []]);
		expect(turning({ you: DANI })).toEqual([[], [], [], ['flip', 'lose'], []]);
		expect(turning({ you: ZOE })).toEqual([[], [], [], ['flip'], []]);
		expect(turning({ watching: true })).toEqual([[], [], [], ['flip'], []]);
	});

	it('plays the reveal for a tie, as the view says it', () => {
		const tie = {
			result: {
				outcomes: {
					[ANA]: { outcome: 'push', points: 1 },
					[BETO]: { outcome: 'push', points: 1 },
					[CARO]: { outcome: 'win', points: 1 },
					[DANI]: { outcome: 'bust', points: 0 },
				},
			},
		};
		expect(
			script([
				[settled(tie), VIEWS.result.revealAt + 100],
				[settled(tie), AT],
			]),
		).toEqual([[], ['flip', 'reveal']]);
	});

	it('turns once: a new estimate that moves the clock back turns nothing again', () => {
		expect(
			script([
				[midHand(), 15_000],
				[settled(), AT],
				[settled(), AT - 300],
				[settled(), AT + 10],
			]),
		).toEqual([[], ['flip', 'roundWin'], [], []]);
	});

	it('turns on a screen that came in before the moment, never on one that came after it', () => {
		expect(
			script([
				[settled(), VIEWS.result.revealAt + 100],
				[settled(), AT],
			]),
		).toEqual([[], ['flip', 'roundWin']]);
		expect(
			script([
				[settled(), AT + 100],
				[settled(), AT + 300],
			]),
		).toEqual([[], []]);
		// Without the server's time, nothing turns, and nothing plays.
		expect(
			script([
				[settled(), null],
				[settled(), null],
			]),
		).toEqual([[], []]);
	});

	it('turns once a result that came past its moment, as the room opened again on a hand face down', () => {
		expect(
			script([
				[midHand(), 15_000],
				[midHand({ live: false }), 16_000],
				[settled(), AT + 2_000],
				[settled({}, { live: false }), AT + 2_500],
				[settled(), AT + 3_000],
			]),
		).toEqual([[], [], ['flip', 'roundWin'], [], []]);
	});

	it('deals and turns a hand dealt straight to its result, at its own moment', () => {
		const dealtAt = AT + 4_000;
		const straight = {
			hand: 4,
			dealtAt,
			revealAt: dealtAt,
			hands: {
				[ANA]: { cards: ['AS', 'KD'], done: true },
				[BETO]: { cards: ['AH', 'QS'], done: true },
				[CARO]: { cards: ['AD', 'JC'], done: true },
				[DANI]: { cards: ['AC', '10H'], done: true },
			},
			result: {
				outcomes: Object.fromEntries(
					[ANA, BETO, CARO, DANI].map((id) => [id, { outcome: 'push', points: 1 }]),
				),
			},
		};
		const at = twentyOneTurnAt({ revealAt: dealtAt });
		const steps = (options: Options) =>
			script([
				[settled({}, options), AT + 100],
				[settled(straight, options), dealtAt + 100],
				[settled(straight, options), at],
			]);
		// Beto's own 21 on the deal stands for the deal.
		expect(steps({})).toEqual([[], ['blackjack'], ['flip', 'reveal']]);
		expect(steps({ you: ZOE })).toEqual([[], ['deal'], ['flip']]);
		// The room says Beto watches, though the view deals him in: no hand of his own.
		expect(steps({ watching: true })).toEqual([[], ['deal'], ['flip']]);
	});

	it('follows no hand of the player’s own where the room says they watch', () => {
		const watching = { watching: true };
		expect(
			script([
				[dealt({ ...watching, own: null }), DEALT_AT + 100],
				[played(BETO_HIT, { ...watching, own: null }), DEALT_AT + 2_000],
				[midHand(watching), 15_000],
				[settled({}, watching), VIEWS.result.revealAt + 100],
				[settled({}, watching), AT],
			]),
		).toEqual([[], [], [], [], ['flip']]);
	});

	it('plays the game’s win for its winners, and the reveal for everyone else', () => {
		const ending = (you: string, before: GameSnapshot, change: object = {}) =>
			script([
				[before, AT + 100],
				[snapshotOf('game_over', { view: { ...VIEWS.game_over, ...change }, you }), AT + 5_000],
			]);
		expect(ending(ANA, settled({}, { you: ANA }))).toEqual([[], ['gameWin']]);
		expect(ending(BETO, settled())).toEqual([[], ['reveal']]);
		expect(ending(ZOE, settled({}, { you: ZOE }))).toEqual([[], ['reveal']]);
		// The game cut short mid-hand, as too few were left.
		const early = { result: null, endReason: 'not_enough_players' };
		expect(ending(ANA, midHand({ you: ANA }), early)).toEqual([[], ['gameWin']]);
		expect(ending(BETO, midHand(), early)).toEqual([[], ['reveal']]);
	});

	it('plays nothing as the same screen comes back, as when the room opens again', () => {
		const times = { play: DEALT_AT + 5_000, result: AT + 100, game_over: AT + 5_000 } as const;
		for (const phase of TWENTY_ONE_PHASES) {
			for (const you of [ANA, BETO, ZOE]) {
				const now = times[phase];
				expect(
					script([
						[snapshotOf(phase, { you }), now],
						[snapshotOf(phase, { you, live: false }), now + 100],
						[snapshotOf(phase, { you }), now + 200],
					]),
					`${phase} ${you}`,
				).toEqual([[], [], []]);
			}
		}
	});

	it('plays nothing for a phase this app can’t read, nor right after one', () => {
		expect(
			script([
				[midHand(), 15_000],
				[snapshotOf('a_newer_phase'), 16_000],
				[settled(), AT + 100],
				[snapshotOf('a_newer_phase'), AT + 200],
				[dealt(), DEALT_AT + 100],
			]),
		).toEqual([[], [], [], [], []]);
	});
});

describe('waitsOnYou', () => {
	const screenIn = (snapshot: GameSnapshot) => screenOf(snapshot);

	it('waits on the player while their hand is open: dealt in and not done', () => {
		expect(waitsOnYou(screenIn(dealt()))).toBe(true);
		// Before their own view of the hand came, by the table's.
		expect(waitsOnYou(screenIn(dealt({ own: null })))).toBe(true);
	});

	it('waits no longer once they stood, made 21 or went over', () => {
		const stood = {
			hands: { ...DEALT.hands, [BETO]: { cards: ['9S'], hidden: 1, done: true } },
		};
		expect(waitsOnYou(screenIn(played(stood)))).toBe(false);
		expect(waitsOnYou(screenIn(played(stood, { own: null })))).toBe(false);
		const over = { hand: 3, cards: ['9S', '7D', 'KH'], done: true };
		expect(waitsOnYou(screenIn(played(BETO_HIT, { own: over })))).toBe(false);
		expect(waitsOnYou(screenIn(played(NATURAL_SHOWN, { own: NATURAL })))).toBe(false);
	});

	it('waits in streamer mode as the table sees the hand: on through a 21 or a bust, until they stood', () => {
		const streaming = (snapshot: GameSnapshot) => screenIn({ ...snapshot, streamerMode: true });
		const over = { hand: 3, cards: ['9S', '7D', 'KH'], done: true };
		expect(waitsOnYou(streaming(played(BETO_HIT, { own: over })))).toBe(true);
		expect(waitsOnYou(streaming(played(NATURAL_SHOWN, { own: NATURAL })))).toBe(true);
		const stood = {
			hands: { ...DEALT.hands, [BETO]: { cards: ['9S'], hidden: 1, done: true } },
		};
		expect(waitsOnYou(streaming(played(stood)))).toBe(false);
		expect(waitsOnYou(streaming(settled()))).toBe(false);
		expect(waitsOnYou(streaming(dealt({ watching: true })))).toBe(false);
	});

	it('waits on nobody once the hand ended, nor on one who watches', () => {
		expect(waitsOnYou(screenIn(settled()))).toBe(false);
		expect(waitsOnYou(screenIn(snapshotOf('game_over')))).toBe(false);
		expect(waitsOnYou(screenIn(dealt({ you: ZOE, own: null })))).toBe(false);
		expect(waitsOnYou(screenIn(dealt({ watching: true })))).toBe(false);
		expect(waitsOnYou(screenIn(snapshotOf('a_newer_phase')))).toBe(false);
	});
});

describe('twentyOneSounds', () => {
	it('fetches its nine effects as it starts, the deal’s and the 21 on the deal’s among them', () => {
		const { sound, loaded } = fakeSound();
		twentyOneSounds(sound, { now: () => 0 });
		expect(TWENTY_ONE_SOUNDS).toHaveLength(9);
		expect(TWENTY_ONE_SOUNDS).toContain('deal');
		expect(TWENTY_ONE_SOUNDS).toContain('blackjack');
		expect(loaded).toEqual(TWENTY_ONE_SOUNDS.map((effect) => SOUND_FILES[effect]));
	});

	it('plays what each screen brings, once', () => {
		const { sound, names } = fakeSound();
		const sounds = twentyOneSounds(sound, { now: () => 0 });
		const see = follower();
		const steps: (readonly [GameSnapshot, number])[] = [
			[last(), DEALT_AT - 1_000],
			[dealt(), DEALT_AT + 100],
			[played(BETO_HIT), DEALT_AT + 2_000],
			[played(BETO_HIT, { own: { hand: 3, cards: ['9S', '7D', '4H'], done: false } }), 2_100],
			[settled(), VIEWS.result.revealAt + 100],
			[settled(), AT],
			[settled({}, { live: false }), AT + 500],
			[settled(), AT + 1_000],
			[snapshotOf('game_over'), AT + 5_000],
			[snapshotOf('game_over'), AT + 6_000],
		];
		for (const [snapshot, now] of steps) sounds.hear(see(snapshot, now));
		expect(names()).toEqual(['deal', 'deal', 'flip', 'roundWin', 'reveal']);
	});

	it('ticks each of the hand’s last seconds on the server’s clock, to the hand’s own clock', () => {
		const { sound, names } = fakeSound();
		let now = 0;
		const sounds = twentyOneSounds(sound, { now: () => now });
		// The phase's deadline comes long after the hand's clock: the ticks follow the hand's.
		const open = screenOf(dealt());
		const heard: number[] = [];
		for (now = PLAY_ENDS_AT - 6_000; now <= PLAY_ENDS_AT + 1_000; now += 250) {
			const before = names().length;
			sounds.tick(open);
			if (names().length > before) heard.push(now);
		}
		expect(names()).toEqual(['tick', 'tick', 'tick', 'tick']);
		expect(heard).toEqual([
			PLAY_ENDS_AT - 4_000,
			PLAY_ENDS_AT - 3_000,
			PLAY_ENDS_AT - 2_000,
			PLAY_ENDS_AT - 1_000,
		]);
	});

	it('stops ticking once the player stood or their hand ended', () => {
		const stood = screenOf(
			played({ hands: { ...DEALT.hands, [BETO]: { cards: ['9S'], hidden: 1, done: true } } }),
		);
		const open = screenOf(dealt());
		const { sound, names } = fakeSound();
		let now = 0;
		const sounds = twentyOneSounds(sound, { now: () => now });
		for (now = PLAY_ENDS_AT - 6_000; now <= PLAY_ENDS_AT; now += 250)
			sounds.tick(now < PLAY_ENDS_AT - 2_500 ? open : stood);
		expect(names()).toEqual(['tick', 'tick']);
		// A bust, or a hand that ended on the room's clock, as its result comes.
		const other = fakeSound();
		const ended = twentyOneSounds(other.sound, { now: () => now });
		const over = screenOf(
			played(BETO_HIT, { own: { hand: 3, cards: ['9S', '7D', 'KH'], done: true } }),
		);
		for (now = PLAY_ENDS_AT - 6_000; now <= PLAY_ENDS_AT; now += 250) ended.tick(over);
		const deadline = PLAY_ENDS_AT;
		for (now = PLAY_ENDS_AT - 6_000; now <= PLAY_ENDS_AT; now += 250) {
			ended.tick(screenOf(settled({}, { deadline })));
			ended.tick(screenOf(snapshotOf('game_over', { deadline })));
		}
		expect(other.names()).toEqual([]);
	});

	it('never ticks for one who watches', () => {
		const { sound, names } = fakeSound();
		let now = 0;
		const sounds = twentyOneSounds(sound, { now: () => now });
		for (now = PLAY_ENDS_AT - 6_000; now <= PLAY_ENDS_AT; now += 250) {
			sounds.tick(screenOf(dealt({ you: ZOE, own: null })));
			sounds.tick(screenOf(dealt({ watching: true })));
		}
		expect(names()).toEqual([]);
	});
});
