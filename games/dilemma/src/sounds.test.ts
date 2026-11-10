import { SOUND_FILES, type GameSound, type SoundEffect } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	AUDIENCE_VIEWS,
	audienceSnapshotOf,
	BETO,
	CARO,
	CLOSES_AT,
	DANI,
	snapshotOf,
	VIEWS,
	ZOE,
} from './fixtures';
import { screenOf, type Screen } from './screen';
import { DILEMMA_SOUNDS, dilemmaSounds, soundsBetween, waitsOnYou } from './sounds';
import { NO_VOTES } from './vote';

type Phase = keyof typeof VIEWS;

/** Beto's screen in `phase`, unless told otherwise, with the view changed by `change`. */
const screenIn = (
	phase: Phase,
	change: object = {},
	options: Parameters<typeof snapshotOf>[1] = {},
): Screen => screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change }, ...options }));

/** The reveal on the screen of `you`, its result as the server sends it changed by `change`. */
const revealed = (change: object, options: Parameters<typeof snapshotOf>[1] = {}): Screen =>
	screenIn('reveal', { result: { ...VIEWS.reveal.result, ...change } }, options);

/** The next dilemma, as it opens. */
const NEXT = { index: 4, picked: [], result: null };

const between = (before: Screen | null, now: Screen): SoundEffect[] => soundsBetween(before, now);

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
			for (const you of [ANA, BETO, DANI, ZOE])
				expect(between(null, screenIn(phase, {}, { you })), `${phase} ${you}`).toEqual([]);
		}
	});

	it('plays nothing as a dilemma opens, the first or the next', () => {
		expect(between(screenIn('reveal'), screenIn('choose', NEXT))).toEqual([]);
		expect(
			between(screenIn('reveal', {}, { you: ZOE }), screenIn('choose', NEXT, { you: ZOE })),
		).toEqual([]);
		// A game that a newer phase this app can't read started.
		expect(between(screenOf(snapshotOf('a_newer_phase')), screenIn('choose'))).toEqual([]);
	});

	it('plays right at the reveal for those on the side the view says more picked', () => {
		for (const you of [ANA, CARO])
			expect(
				between(screenIn('choose', {}, { you }), screenIn('reveal', {}, { you })),
				you,
			).toEqual(['correct']);
	});

	it('follows the view’s bigger side, never the counts', () => {
		expect(between(screenIn('choose'), revealed({ majority: 1, points: { [BETO]: 0 } }))).toEqual([
			'correct',
		]);
		const ana = { you: ANA };
		expect(between(screenIn('choose', {}, ana), revealed({ majority: null }, ana))).toEqual([
			'reveal',
		]);
	});

	it('plays wrong at the reveal for one alone against two or more', () => {
		// Beto's tacos, alone against Ana's and Caro's pizza.
		expect(between(screenIn('choose'), screenIn('reveal'))).toEqual(['wrong']);
	});

	it('plays the reveal for everyone else, and for one who watches', () => {
		const one = {
			picks: { [ANA]: 0, [BETO]: 1, [CARO]: null, [DANI]: null },
			points: { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 },
			counts: [1, 1],
			shares: [50, 50],
			majority: null,
		};
		expect(between(screenIn('choose'), revealed(one))).toEqual(['reveal']);
		const smaller = {
			picks: { [ANA]: 0, [BETO]: 1, [CARO]: 0, [DANI]: 1 },
			points: { [ANA]: 1, [BETO]: 1, [CARO]: 1, [DANI]: 1 },
			counts: [3, 2],
			majority: 0,
		};
		expect(between(screenIn('choose'), revealed(smaller))).toEqual(['reveal']);
		const dani = { you: DANI };
		expect(between(screenIn('choose', {}, dani), screenIn('reveal', {}, dani))).toEqual(['reveal']);
		const zoe = { you: ZOE };
		expect(between(screenIn('choose', {}, zoe), screenIn('reveal', {}, zoe))).toEqual(['reveal']);
		// The room says Beto watches, whatever the result holds.
		const watching = { watching: true };
		expect(between(screenIn('choose', {}, watching), screenIn('reveal', {}, watching))).toEqual([
			'reveal',
		]);
	});

	it("plays the game's win for its winners, and the reveal for the rest", () => {
		const ana = { you: ANA };
		expect(between(screenIn('reveal', {}, ana), screenIn('game_over', {}, ana))).toEqual([
			'gameWin',
		]);
		expect(between(screenIn('reveal'), screenIn('game_over'))).toEqual(['reveal']);
		expect(
			between(screenIn('reveal', {}, { you: ZOE }), screenIn('game_over', {}, { you: ZOE })),
		).toEqual(['reveal']);
		// The game cut short mid-dilemma, as too few were left.
		const early = { result: null, endReason: 'not_enough_players' };
		expect(between(screenIn('choose', {}, ana), screenIn('game_over', early, ana))).toEqual([
			'gameWin',
		]);
		expect(between(screenIn('choose'), screenIn('game_over', early))).toEqual(['reveal']);
	});

	it('plays nothing as the same screen comes back, as when the room opens again', () => {
		for (const phase of Object.keys(VIEWS) as Phase[]) {
			for (const you of [ANA, BETO, ZOE]) {
				const now = screenIn(phase, {}, { you });
				expect(between(now, screenIn(phase, {}, { you, live: false })), phase).toEqual([]);
				expect(between(screenIn(phase, {}, { you, live: false }), now), phase).toEqual([]);
				expect(between(now, now), phase).toEqual([]);
			}
		}
		expect(between(screenIn('choose'), screenIn('choose', { picked: [ANA, BETO, CARO] }))).toEqual(
			[],
		);
	});

	it('plays what came while the room was opening again, once', () => {
		const away = screenIn('choose', {}, { live: false });
		expect(between(away, screenIn('reveal'))).toEqual(['wrong']);
		expect(between(screenIn('reveal', {}, { live: false }), screenIn('game_over'))).toEqual([
			'reveal',
		]);
	});

	it('plays nothing for a phase this app can read no longer, nor right after one', () => {
		const unknown = screenOf(snapshotOf('a_newer_phase'));
		expect(between(screenIn('choose'), unknown)).toEqual([]);
		expect(between(unknown, screenIn('reveal'))).toEqual([]);
	});
});

describe('waitsOnYou', () => {
	it('waits on one who plays while the pick shows and they haven’t picked', () => {
		expect(waitsOnYou(screenIn('choose'), null)).toBe(true);
		expect(waitsOnYou(screenIn('choose', {}, { you: DANI }), null)).toBe(true);
	});

	it('waits no longer once they picked: as the screen shows it, as the server holds it, or as the view says', () => {
		expect(waitsOnYou(screenIn('choose'), 1)).toBe(false);
		const own = { index: 3, role: 'player', choice: 0 };
		expect(waitsOnYou(screenIn('choose', {}, { own }), null)).toBe(false);
		expect(waitsOnYou(screenIn('choose', {}, { you: ANA }), null)).toBe(false);
	});

	it('waits on nobody out of the pick, nor on one who watches', () => {
		expect(waitsOnYou(screenIn('reveal', {}, { you: DANI }), null)).toBe(false);
		expect(waitsOnYou(screenIn('game_over', {}, { you: DANI }), null)).toBe(false);
		expect(waitsOnYou(screenIn('choose', {}, { you: ZOE }), null)).toBe(false);
		expect(waitsOnYou(screenIn('choose', {}, { watching: true }), null)).toBe(false);
		expect(waitsOnYou(screenOf(snapshotOf('a_newer_phase')), null)).toBe(false);
	});
});

describe('dilemmaSounds', () => {
	it('fetches every effect it plays as it starts', () => {
		const { sound, loaded } = fakeSound();
		dilemmaSounds(sound, { now: () => 0 });
		expect(loaded).toEqual(DILEMMA_SOUNDS.map((effect) => SOUND_FILES[effect]));
	});

	it('plays what each screen brings, once, and nothing as the room opens again on it', () => {
		const { sound, names } = fakeSound();
		const sounds = dilemmaSounds(sound, { now: () => 0 });
		const ana = { you: ANA };
		sounds.hear(screenIn('choose', {}, ana));
		sounds.hear(screenIn('choose', {}, { ...ana, live: false }));
		sounds.hear(screenIn('choose', { picked: [ANA, CARO, BETO] }, ana));
		sounds.hear(screenIn('reveal', {}, ana));
		sounds.hear(screenIn('reveal', {}, { ...ana, live: false }));
		sounds.hear(screenIn('reveal', {}, ana));
		sounds.hear(screenIn('choose', NEXT, ana));
		sounds.hear(screenIn('reveal', { index: 4 }, ana));
		sounds.hear(screenIn('game_over', {}, ana));
		sounds.hear(screenIn('game_over', {}, ana));
		expect(names()).toEqual(['correct', 'correct', 'gameWin']);
	});

	it("ticks each of the pick's last seconds on the server's clock, to when it closes", () => {
		const { sound, names } = fakeSound();
		let now = 0;
		const sounds = dilemmaSounds(sound, { now: () => now });
		// The phase's deadline comes a moment after the pick closes: the ticks follow the pick.
		const choose = screenIn('choose', {}, { deadline: CLOSES_AT + 500 });
		const heard: number[] = [];
		for (now = CLOSES_AT - 6_000; now <= CLOSES_AT + 1_000; now += 250) {
			const before = names().length;
			sounds.tick(choose, null);
			if (names().length > before) heard.push(now);
		}
		expect(names()).toEqual(['tick', 'tick', 'tick', 'tick']);
		expect(heard).toEqual([
			CLOSES_AT - 4_000,
			CLOSES_AT - 3_000,
			CLOSES_AT - 2_000,
			CLOSES_AT - 1_000,
		]);
	});

	it('stops ticking once the player picked', () => {
		const { sound, names } = fakeSound();
		let now = 0;
		const sounds = dilemmaSounds(sound, { now: () => now });
		const choose = screenIn('choose');
		for (now = CLOSES_AT - 6_000; now <= CLOSES_AT; now += 250)
			sounds.tick(choose, now < CLOSES_AT - 2_500 ? null : 0);
		expect(names()).toEqual(['tick', 'tick']);
		const other = fakeSound();
		const held = dilemmaSounds(other.sound, { now: () => now });
		const own = { index: 3, role: 'player', choice: 1 };
		for (now = CLOSES_AT - 6_000; now <= CLOSES_AT; now += 250)
			held.tick(screenIn('choose', {}, { own }), null);
		for (now = CLOSES_AT - 6_000; now <= CLOSES_AT; now += 250)
			held.tick(screenIn('choose', {}, { you: ANA }), null);
		expect(other.names()).toEqual([]);
	});

	it('never ticks for one who watches, nor out of the pick', () => {
		const { sound, names } = fakeSound();
		let now = 0;
		const sounds = dilemmaSounds(sound, { now: () => now });
		for (now = CLOSES_AT - 6_000; now <= CLOSES_AT; now += 250) {
			sounds.tick(screenIn('choose', {}, { you: ZOE }), null);
			sounds.tick(screenIn('choose', {}, { watching: true }), null);
		}
		const deadline = CLOSES_AT;
		for (now = CLOSES_AT - 6_000; now <= CLOSES_AT; now += 250) {
			sounds.tick(screenIn('reveal', {}, { you: DANI, deadline }), null);
			sounds.tick(screenIn('game_over', {}, { you: DANI, deadline }), null);
		}
		expect(names()).toEqual([]);
	});

	it('taps as the player picks or changes, and for nothing else they ask', () => {
		const { sound, names } = fakeSound();
		const sounds = dilemmaSounds(sound, { now: () => 0 });
		sounds.asked('pick');
		sounds.asked('end');
		sounds.asked('finish');
		sounds.asked('pick');
		expect(names()).toEqual(['tap', 'tap']);
	});
});

describe('in the audience', () => {
	const member = (phase: Phase, view: object = AUDIENCE_VIEWS[phase]): Screen =>
		screenOf(audienceSnapshotOf(phase, { view }));

	it('plays at the reveal as the member voted, never as the seat picked', () => {
		const at = (choice: 0 | 1 | null, view?: object) =>
			soundsBetween(
				member('choose'),
				view ? member('reveal', view) : member('reveal'),
				choice === null ? NO_VOTES : { taken: { index: 3, choice }, pending: [] },
			);
		// The seat picked pizza, the bigger side, three to one.
		expect(at(0)).toEqual(['correct']);
		expect(at(1)).toEqual(['reveal']);
		expect(at(null)).toEqual(['reveal']);
		// Tacos, which nobody at the table picked, against three.
		const alone = {
			...AUDIENCE_VIEWS.reveal,
			result: {
				...AUDIENCE_VIEWS.reveal.result,
				picks: { ...AUDIENCE_VIEWS.reveal.result.picks, [BETO]: 0 },
				counts: [4, 0],
				shares: [100, 0],
			},
		};
		expect(at(1, alone)).toEqual(['wrong']);
		// A vote kept on another dilemma is none on this one.
		const earlier = { taken: { index: 2, choice: 0 as const }, pending: [] };
		expect(soundsBetween(member('choose'), member('reveal'), earlier)).toEqual(['reveal']);
	});
});
