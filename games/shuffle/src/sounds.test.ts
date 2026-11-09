// The Zapping's sounds at the standings and the podium, as the production client plays them, each
// brought by the room's news: a round's win for those first in the round just played, a shared first
// place included, and the match's win for its winners; the reveal for everyone else, one who watches
// included. Nothing for the first screen, nor the same phase coming back as the room opens again.
import { SOUND_FILES, type GameSound } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, snapshotOf, VIEWS, ZOE, type FixturePhase } from './fixtures';
import { screenOf, type Screen } from './screen';
import { SHUFFLE_SOUNDS, shuffleSounds, soundsBetween } from './sounds';

/** The screen in `phase`, as `you` sees it, with whatever `change` makes of its view. */
const at = (phase: FixturePhase, you: string = BETO, change: object = {}): Screen =>
	screenOf(snapshotOf(phase, { you, view: { ...VIEWS[phase], ...change } }));

describe('soundsBetween', () => {
	it('plays a round’s win at the standings for the round’s first, and the reveal for everyone else', () => {
		// Trivia's round: Beto first, Ana and Caro tied second, Dani with nothing, Zoe watching.
		expect(soundsBetween(at('round'), at('standings', BETO))).toEqual(['roundWin']);
		for (const you of [ANA, CARO, DANI, ZOE]) {
			expect(soundsBetween(at('round', you), at('standings', you)), you).toEqual(['reveal']);
		}
	});

	it('plays a round’s win for each who shares the first place', () => {
		const shared = {
			history: [
				...VIEWS.standings.history.slice(0, -1),
				{
					game: 'quiz',
					places: { [ANA]: 1, [BETO]: 1, [CARO]: 3, [DANI]: null },
					points: { [ANA]: 10, [BETO]: 10, [CARO]: 5, [DANI]: 0 },
					double: false,
				},
			],
		};
		for (const you of [ANA, BETO]) {
			expect(soundsBetween(at('round', you), at('standings', you, shared)), you).toEqual([
				'roundWin',
			]);
		}
		expect(soundsBetween(at('round', CARO), at('standings', CARO, shared))).toEqual(['reveal']);
	});

	it('plays the game’s win on the podium for its winners, and the reveal for everyone else', () => {
		expect(soundsBetween(at('round', ANA), at('game_over', ANA))).toEqual(['gameWin']);
		expect(soundsBetween(at('standings', BETO), at('game_over', BETO))).toEqual(['reveal']);
		expect(soundsBetween(at('round', ZOE), at('game_over', ZOE))).toEqual(['reveal']);
		const shared = { winners: [ANA, BETO], tiebreak: 'shared' };
		expect(soundsBetween(at('round', BETO), at('game_over', BETO, shared))).toEqual(['gameWin']);
		// A match that ended for too few players names no winners.
		const early = { winners: [], endReason: 'not_enough_players' };
		expect(soundsBetween(at('spin', ANA), at('game_over', ANA, early))).toEqual(['reveal']);
	});

	it('plays nothing as the wheel spins or a round plays: their own sounds are theirs', () => {
		expect(soundsBetween(at('standings'), at('spin'))).toEqual([]);
		expect(soundsBetween(at('spin'), at('round'))).toEqual([]);
	});

	it('plays nothing for the first screen, a phase this app can’t draw, nor the same phase coming back', () => {
		expect(soundsBetween(null, at('standings'))).toEqual([]);
		expect(soundsBetween(null, at('game_over', ANA))).toEqual([]);
		const unknown = screenOf(snapshotOf('spin', { roomPhase: 'auction' }));
		expect(soundsBetween(unknown, at('standings'))).toEqual([]);
		expect(soundsBetween(at('round'), unknown)).toEqual([]);
		expect(soundsBetween(at('standings'), at('standings'))).toEqual([]);
		expect(soundsBetween(at('game_over', ANA), at('game_over', ANA))).toEqual([]);
	});

	it('plays the next round’s standings anew', () => {
		const third = { stage: 3, spinAt: 60_000 };
		expect(soundsBetween(at('standings'), at('standings', BETO, third))).toEqual(['roundWin']);
	});
});

describe('shuffleSounds', () => {
	it('fetches its sounds as it mounts, and plays what each screen brings, once', () => {
		const loaded: string[][] = [];
		const played: string[] = [];
		const sound: GameSound = {
			load: (urls) => loaded.push([...urls]),
			play: (url) => played.push(url),
		};
		const sounds = shuffleSounds(sound);
		expect(loaded).toEqual([SHUFFLE_SOUNDS.map((effect) => SOUND_FILES[effect])]);
		sounds.hear(at('round'));
		sounds.hear(at('standings'));
		sounds.hear(at('standings'));
		sounds.hear(at('spin'));
		sounds.hear(at('game_over'));
		expect(played).toEqual([SOUND_FILES.roundWin, SOUND_FILES.reveal]);
	});
});
