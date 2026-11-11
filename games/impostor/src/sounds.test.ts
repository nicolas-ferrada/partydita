import { SOUND_FILES, type GameSound, type SoundEffect } from '@partydita/game-kit';
import { IMPOSTOR_PHASES, type ImpostorPhase } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	audienceOf,
	BETO,
	CARO,
	CLUES,
	DANI,
	PRIVATE,
	snapshotOf,
	VIEWS,
	ZOE,
} from './fixtures';
import { screenOf, type Screen } from './screen';
import { IMPOSTOR_SOUNDS, impostorSounds, soundsBetween, verdictOf, waitsOnYou } from './sounds';

/** Beto's screen in `phase`, unless told otherwise, with the view changed by `change`. */
const screenIn = (
	phase: ImpostorPhase,
	change: object = {},
	options: Parameters<typeof snapshotOf>[1] = {},
): Screen => screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change }, ...options }));

/** The effects that going from `before` to `now` plays, by name. */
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
		for (const phase of Object.keys(VIEWS) as ImpostorPhase[])
			expect(between(null, screenIn(phase)), phase).toEqual([]);
	});

	it('flips a card as a round deals the roles', () => {
		expect(between(screenIn('round_result'), screenIn('role_reveal'))).toEqual(['flip']);
	});

	it.each(['clues', 'discussion', 'vote', 'impostor_guess'] as const)(
		'opens %s with the reveal',
		(phase) => {
			expect(between(screenIn('role_reveal'), screenIn(phase))).toEqual(['reveal']);
		},
	);

	it('opens a runoff with the reveal, after the tie', () => {
		const runoff = screenIn('vote', {
			runoff: true,
			candidates: [ANA, DANI],
			reveal: (VIEWS.vote_result as { reveal: object }).reveal,
		});
		expect(between(screenIn('vote_result'), runoff)).toEqual(['reveal']);
	});

	it('drops the votes as their result comes, and holds the verdict back for its suspense', () => {
		expect(between(screenIn('vote'), screenIn('vote_result'))).toEqual(['vote']);
		const view = VIEWS.vote_result as { reveal: object };
		const caught = { accusedId: DANI, tiedIds: [], accusedIsImpostor: true };
		expect(
			between(screenIn('vote'), screenIn('vote_result', { reveal: { ...view.reveal, ...caught } })),
		).toEqual(['vote']);
	});

	describe('the verdict', () => {
		const caught = { accusedId: DANI, tiedIds: [], accusedIsImpostor: true };
		const innocent = { accusedId: DANI, tiedIds: [], accusedIsImpostor: false };
		const result = (reveal: object, own: unknown, you = BETO, streamerMode?: boolean) => {
			const view = VIEWS.vote_result as { reveal: object };
			const room = snapshotOf('vote_result', {
				view: { ...view, reveal: { ...view.reveal, ...reveal } },
				own,
				you,
			});
			return verdictOf(screenOf(streamerMode === undefined ? room : { ...room, streamerMode }));
		};

		it('is right for a civilian when the impostor is caught, and wrong when an innocent is', () => {
			for (const streamerMode of [undefined, false]) {
				expect(result(caught, PRIVATE.civilian(), BETO, streamerMode)).toEqual(['correct']);
				expect(result(innocent, PRIVATE.civilian(), BETO, streamerMode)).toEqual(['wrong']);
			}
		});

		it('is wrong for the impostor when caught, and right when an innocent is voted out', () => {
			for (const streamerMode of [undefined, false]) {
				expect(result(caught, PRIVATE.impostor(), BETO, streamerMode)).toEqual(['wrong']);
				expect(result(innocent, PRIVATE.impostor(), BETO, streamerMode)).toEqual(['correct']);
			}
		});

		it('in streamer mode, is the outcome’s for either role, so that it tells nothing of which', () => {
			for (const own of [PRIVATE.civilian(), PRIVATE.impostor()]) {
				expect(result(caught, own, BETO, true), own.role).toEqual(['correct']);
				expect(result(innocent, own, BETO, true), own.role).toEqual(['wrong']);
			}
			expect(result(caught, PRIVATE.spectator(), ZOE, true)).toEqual(['correct']);
			expect(result(innocent, PRIVATE.spectator(), ZOE, true)).toEqual(['wrong']);
		});

		it("is the civilians' for one who watches", () => {
			expect(result(caught, PRIVATE.spectator(), ZOE)).toEqual(['correct']);
		});

		it("is none while the view doesn't say whether they were the impostor", () => {
			expect(result({ ...caught, accusedIsImpostor: null }, PRIVATE.civilian())).toEqual([]);
			expect(verdictOf(screenIn('vote'))).toEqual([]);
		});
	});

	it('plays a win for those who scored the round, and the reveal for the rest', () => {
		const before = screenIn('impostor_guess');
		expect(between(before, screenIn('round_result'))).toEqual(['roundWin']);
		expect(between(before, screenIn('round_result', {}, { you: DANI }))).toEqual(['reveal']);
	});

	it("plays the game's win for its winners, and the reveal for the rest", () => {
		const before = screenIn('round_result');
		expect(between(before, screenIn('game_over', {}, { you: ANA }))).toEqual(['gameWin']);
		expect(between(before, screenIn('game_over', {}, { you: CARO }))).toEqual(['gameWin']);
		expect(between(before, screenIn('game_over'))).toEqual(['reveal']);
	});

	it('taps as a clue comes, a missed one included, and once for several at once', () => {
		const clues = (count: number) => screenIn('clues', { clues: CLUES.slice(0, count) });
		expect(between(clues(1), clues(2))).toEqual(['tap']);
		expect(between(clues(2), clues(3))).toEqual(['tap']);
		expect(between(clues(1), clues(3))).toEqual(['tap']);
	});

	it('plays nothing as the same phase comes back, as when the room opens again', () => {
		for (const phase of Object.keys(VIEWS) as ImpostorPhase[]) {
			const now = screenIn(phase);
			expect(between(now, screenIn(phase, {}, { live: false })), phase).toEqual([]);
			expect(between(screenIn(phase, {}, { live: false }), screenIn(phase)), phase).toEqual([]);
		}
	});

	it('plays nothing for a phase this app can read no longer, nor right after one', () => {
		const unknown = screenOf(snapshotOf('a_newer_phase'));
		expect(between(screenIn('clues'), unknown)).toEqual([]);
		expect(between(unknown, screenIn('vote'))).toEqual([]);
	});
});

describe('waitsOnYou', () => {
	it('waits on a card not yet confirmed, and not once it is', () => {
		expect(waitsOnYou(screenIn('role_reveal'))).toBe(true);
		expect(waitsOnYou(screenIn('role_reveal', { acks: [ANA, BETO] }))).toBe(false);
	});

	it("waits on the player's clue only on their turn", () => {
		expect(waitsOnYou(screenIn('clues'))).toBe(true);
		expect(waitsOnYou(screenIn('clues', { currentTurn: CARO }))).toBe(false);
	});

	it('waits on the player until they are ready, and until they vote', () => {
		expect(waitsOnYou(screenIn('discussion'))).toBe(true);
		expect(waitsOnYou(screenIn('discussion', { ready: [BETO] }))).toBe(false);
		expect(waitsOnYou(screenIn('vote'))).toBe(true);
		expect(waitsOnYou(screenIn('vote', { voted: [BETO] }))).toBe(false);
	});

	it('waits on the caught impostor alone for their guess', () => {
		expect(waitsOnYou(screenIn('impostor_guess', {}, { you: DANI }))).toBe(true);
		expect(waitsOnYou(screenIn('impostor_guess'))).toBe(false);
	});

	it('waits on nobody once the votes are in, and on nothing from one who watches', () => {
		for (const phase of ['vote_result', 'round_result', 'game_over'] as const)
			expect(waitsOnYou(screenIn(phase)), phase).toBe(false);
		expect(waitsOnYou(screenIn('vote', {}, { you: ZOE, watching: true }))).toBe(false);
	});

	it('waits on nothing from someone in the audience, whose seat plays with their vote or without', () => {
		for (const phase of IMPOSTOR_PHASES) {
			expect(waitsOnYou(screenOf(audienceOf(phase))), phase).toBe(false);
		}
	});
});

describe('impostorSounds', () => {
	it('fetches every effect it plays as it starts', () => {
		const { sound, loaded } = fakeSound();
		impostorSounds(sound, { now: () => 0 });
		expect(loaded).toEqual(IMPOSTOR_SOUNDS.map((effect) => SOUND_FILES[effect]));
	});

	it('plays what each screen brings, once, and nothing as the room opens again on it', () => {
		const { sound, names } = fakeSound();
		const sounds = impostorSounds(sound, { now: () => 0 });
		sounds.hear(screenIn('role_reveal'));
		sounds.hear(screenIn('clues'));
		sounds.hear(screenIn('clues', {}, { live: false }));
		sounds.hear(screenIn('clues'));
		sounds.hear(screenIn('clues', { clues: CLUES }));
		sounds.hear(screenIn('discussion'));
		expect(names()).toEqual(['reveal', 'tap', 'reveal']);
	});

	it("ticks each of the phase's last seconds on the server's clock, while it waits on the player", () => {
		const { sound, names } = fakeSound();
		let now = 0;
		const sounds = impostorSounds(sound, { now: () => now });
		const deadline = 60_000;
		const mine = screenIn('clues', {}, { deadline });
		const theirs = screenIn('clues', { currentTurn: CARO }, { deadline });
		for (now = 50_000; now <= 61_000; now += 250) sounds.tick(mine);
		expect(names()).toEqual(['tick', 'tick', 'tick', 'tick']);
		const other = fakeSound();
		const quiet = impostorSounds(other.sound, { now: () => now });
		for (now = 50_000; now <= 61_000; now += 250) quiet.tick(theirs);
		expect(other.names()).toEqual([]);
	});
});

describe('impostorSounds: the verdict', () => {
	it('plays the verdict’s sound for the player’s side as it shows, and nothing on a tie', () => {
		const { sound, played } = fakeSound();
		const sounds = impostorSounds(sound, { now: () => 0 });
		const view = VIEWS.vote_result as { reveal: object };
		const caught = { accusedId: DANI, tiedIds: [], accusedIsImpostor: true };
		sounds.verdict(
			screenIn(
				'vote_result',
				{ reveal: { ...view.reveal, ...caught } },
				{ own: PRIVATE.civilian() },
			),
		);
		expect(played).toEqual([SOUND_FILES.correct]);
		sounds.verdict(screenIn('vote_result'));
		expect(played).toEqual([SOUND_FILES.correct]);
	});

	it('plays the impostor and an innocent the same sound for each outcome in streamer mode, and each their side’s out of it', () => {
		const view = VIEWS.vote_result as { reveal: object };
		const heard = (accusedIsImpostor: boolean, own: unknown, streamerMode: boolean) => {
			const { sound, names } = fakeSound();
			const reveal = { ...view.reveal, accusedId: DANI, tiedIds: [], accusedIsImpostor };
			const room = snapshotOf('vote_result', { view: { ...view, reveal }, own });
			impostorSounds(sound, { now: () => 0 }).verdict(screenOf({ ...room, streamerMode }));
			return names();
		};
		for (const caught of [true, false]) {
			const outcome = caught ? 'correct' : 'wrong';
			expect(heard(caught, PRIVATE.impostor(), true)).toEqual([outcome]);
			expect(heard(caught, PRIVATE.civilian(), true)).toEqual([outcome]);
			expect(heard(caught, PRIVATE.civilian(), false)).toEqual([outcome]);
			expect(heard(caught, PRIVATE.impostor(), false)).toEqual([caught ? 'wrong' : 'correct']);
		}
	});
});
