import { readShuffleGame, type ShuffleGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { bannerOf, enterOf, labelOf } from './banner';
import { gamesOf, ROOM_PHASES, translatorOf, VIEWS, type FixturePhase } from './fixtures';
import { en } from './texts/en';
import { es } from './texts/es';

const gameOf = (phase: FixturePhase, change: object = {}): ShuffleGame => {
	const game = readShuffleGame({ phase: ROOM_PHASES[phase], view: { ...VIEWS[phase], ...change } });
	if (game === null) throw new Error(phase);
	return game;
};

const LANGUAGES = { en, es } as const;

describe('the banner', () => {
	it('shows over every phase but the podium', () => {
		for (const phase of ['spin', 'round', 'standings'] as const) {
			expect(bannerOf(gameOf(phase), false), phase).not.toBeNull();
		}
		expect(bannerOf(gameOf('game_over'), true)).toBeNull();
	});

	it('names the round, after the round’s game while one plays, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const t = translatorOf(texts);
			const games = gamesOf(language as keyof typeof LANGUAGES);
			const round = t('round', { n: 2, total: 5 });
			expect(labelOf(t, games, gameOf('spin')), language).toBe(round);
			expect(labelOf(t, games, gameOf('standings')), language).toBe(round);
			expect(labelOf(t, games, gameOf('round')), language).toBe(
				t('gameRound', { game: games.name('quiz') ?? '', round }),
			);
		}
	});

	it('names a game this version doesn’t have "a game"', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const t = translatorOf(texts);
			const games = gamesOf(language as keyof typeof LANGUAGES);
			const read = readShuffleGame({
				phase: 'a_newer_game:question',
				view: { ...VIEWS.round, current: { ...VIEWS.round.current, game: 'a_newer_game' } },
			});
			if (read === null) throw new Error('round');
			expect(labelOf(t, games, read), language).toBe(
				t('gameRound', { game: texts.unknownGame, round: t('round', { n: 2, total: 5 }) }),
			);
		}
	});

	it('marks a round that counts double', () => {
		expect(bannerOf(gameOf('spin'), false)?.double).toBe(false);
		expect(bannerOf(gameOf('spin', { double: true }), false)?.double).toBe(true);
		expect(bannerOf(gameOf('round', { double: true }), false)?.double).toBe(true);
	});

	it('counts down between rounds, never in one, whose game has its own timer', () => {
		expect(bannerOf(gameOf('spin'), false)?.timer).toBe(true);
		expect(bannerOf(gameOf('standings'), false)?.timer).toBe(true);
		expect(bannerOf(gameOf('round'), false)?.timer).toBe(false);
	});

	it('gives the host the skip of the wheel’s pick, and of the round’s game', () => {
		expect(bannerOf(gameOf('spin'), true)?.skip).toBe(VIEWS.spin.next);
		expect(bannerOf(gameOf('round'), true)?.skip).toBe('quiz');
		expect(bannerOf(gameOf('standings'), true)?.skip).toBeNull();
		for (const phase of ['spin', 'round', 'standings'] as const) {
			expect(bannerOf(gameOf(phase), false)?.skip, phase).toBeNull();
		}
	});

	it('gives everyone the rules between rounds, but the host where the skip shows', () => {
		expect(bannerOf(gameOf('spin'), false)?.rules).toBe(true);
		expect(bannerOf(gameOf('standings'), false)?.rules).toBe(true);
		expect(bannerOf(gameOf('standings'), true)?.rules).toBe(true);
		expect(bannerOf(gameOf('spin'), true)?.rules).toBe(false);
		// In a round, the round's game says how it's played.
		expect(bannerOf(gameOf('round'), false)?.rules).toBe(false);
		expect(bannerOf(gameOf('round'), true)?.rules).toBe(false);
	});

	it('gives the host "End game" between rounds, and the round’s game in a round', () => {
		expect(bannerOf(gameOf('spin'), true)?.endGame).toBe(true);
		expect(bannerOf(gameOf('standings'), true)?.endGame).toBe(true);
		expect(bannerOf(gameOf('round'), true)?.endGame).toBe(false);
		expect(bannerOf(gameOf('spin'), false)?.endGame).toBe(false);
	});
});

describe('what the phase comes in again on', () => {
	it('is the phase, the round and the spin, so that a skipped round’s new spin comes in anew', () => {
		const spin = enterOf(gameOf('spin'));
		expect(enterOf(gameOf('spin', { spinAt: VIEWS.spin.spinAt + 9_000 }))).not.toBe(spin);
		expect(enterOf(gameOf('spin', { stage: 3 }))).not.toBe(spin);
		expect(enterOf(gameOf('standings'))).not.toBe(spin);
		// A round's own phases come in as its own game says, under the banner.
		const round = enterOf(gameOf('round'));
		const next = readShuffleGame({
			phase: 'quiz:reveal',
			view: { ...VIEWS.round, current: { ...VIEWS.round.current, phase: 'reveal' } },
		});
		if (next === null) throw new Error('round');
		expect(enterOf(next)).toBe(round);
	});
});
