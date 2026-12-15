import { translator, type Locale, type RoomSnapshot } from '@partydita/core';
import type { GameState, RoomPlayer, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './gameHost/fakeCard';
import type { GameRegistry } from './gameHost/registry';
import { runningGame, sayGame } from './runningGame';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';

/** A game this app has, by the name it ships: the other language's is marked, not translated. */
const QUIZ = { en: 'Trivia night', es: '[es] Trivia night', pt: '[pt] Trivia night' };

/** The game that plays rounds of the others, by the name it ships. */
const MATCH = { en: 'Match of games', es: '[es] Match of games', pt: '[pt] Match of games' };

const GAMES: GameRegistry = {
	quiz: { name: QUIZ, card: fakeCard(), load: () => new Promise(() => {}), available: true },
	shuffle: {
		name: MATCH,
		card: fakeCard(),
		load: () => new Promise(() => {}),
		available: true,
		playsRounds: true,
	},
};

function player(id: string, role: RoomPlayer['role'] = 'player'): RoomPlayer {
	return { id, name: id, role, platform: 'web', avatar: null, character: null, level: 1 };
}

function game(id: string, phase = 'question'): GameState {
	return { id, phase, deadline: null, view: {} };
}

function view(players: readonly RoomPlayer[], running: GameState | null, seq = 1): RoomView {
	return {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq,
		step: 0,
		hostId: SOL,
		players,
		contentLocale: 'en',
		selectedGame: null,
		game: running,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: {
			top: [],
			last: null,
			invite: null,
			first: false,
			count: 0,
			hands: [],
			seats: 0,
			hostPicks: false,
		},
	};
}

/** The room as Luna's connection keeps it. */
function snapshot(roomView: RoomView): RoomSnapshot {
	return { you: LUNA, seq: roomView.seq, view: roomView, private: null, online: [SOL, LUNA] };
}

describe('the game running', () => {
	it('is none in the lobby, or in no room', () => {
		expect(runningGame(snapshot(view([player(SOL), player(LUNA)], null)), GAMES)).toBeUndefined();
		expect(runningGame(undefined, GAMES)).toBeUndefined();
	});

	it('is named by the name its game ships, with the player playing it', () => {
		const room = snapshot(view([player(SOL), player(LUNA)], game('quiz')));
		expect(runningGame(room, GAMES)).toEqual({ name: QUIZ, watching: false, nextRound: false });
	});

	it('tells a spectator they watch it, until the room seats them, and goes when it ends', () => {
		// Luna came in during the game: the room made her a spectator.
		const during = snapshot(view([player(SOL), player(LUNA, 'spectator')], game('quiz'), 4));
		expect(runningGame(during, GAMES)).toEqual({ name: QUIZ, watching: true, nextRound: false });

		// The next round seats her.
		const seated = snapshot(view([player(SOL), player(LUNA)], game('quiz'), 5));
		expect(runningGame(seated, GAMES)).toEqual({ name: QUIZ, watching: false, nextRound: false });

		// Back in the lobby.
		const back = snapshot(view([player(SOL), player(LUNA)], null, 6));
		expect(runningGame(back, GAMES)).toBeUndefined();
	});

	it('seats one who watches a game that plays rounds at its next round, until its podium', () => {
		const watching = [player(SOL), player(LUNA, 'spectator')];
		// Luna came in during a round of the match: its next spin seats her.
		for (const phase of ['quiz:question', 'standings', 'spin']) {
			const room = snapshot(view(watching, game('shuffle', phase)));
			expect(runningGame(room, GAMES), phase).toEqual({
				name: MATCH,
				watching: true,
				nextRound: true,
			});
		}
		// On its podium, there's no round to come.
		const podium = snapshot(view(watching, game('shuffle', 'game_over')));
		expect(runningGame(podium, GAMES)?.nextRound).toBe(false);
		// Seated, she plays it.
		const seated = snapshot(view([player(SOL), player(LUNA)], game('shuffle', 'spin')));
		expect(runningGame(seated, GAMES)?.nextRound).toBe(false);
	});

	it('names no game this app doesn’t have, known to the API or not', () => {
		for (const id of ['rate', 'limbo', 'constructor']) {
			const room = snapshot(view([player(SOL), player(LUNA)], game(id)));
			expect(runningGame(room, GAMES)?.name, id).toBeNull();
		}
	});
});

describe('a game’s name, as a sentence says it', () => {
	const i18n = (locale: Locale) => ({ locale, t: translator(locale) });

	it('is the one its game ships, in the language on screen', () => {
		expect(sayGame(i18n('en'), QUIZ)).toBe('Trivia night');
		expect(sayGame(i18n('es'), QUIZ)).toBe('[es] Trivia night');
	});

	it('is "a game" for one this app doesn’t have', () => {
		expect(sayGame(i18n('en'), null)).toBe('a game');
		expect(sayGame(i18n('es'), null)).toBe('un juego');
	});
});
