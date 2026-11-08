import { translator, type RoomSnapshot } from '@partydita/core';
import type { GameState, RoomPlayer, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { gameName, runningGame } from './runningGame';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';

function player(id: string, role: RoomPlayer['role'] = 'player'): RoomPlayer {
	return { id, name: id, role, platform: 'web', avatar: null, character: null, level: 1 };
}

function game(id: string): GameState {
	return { id, phase: 'question', deadline: null, view: {} };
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
		audience: { count: 0 },
	};
}

/** The room as Luna's connection keeps it. */
function snapshot(roomView: RoomView): RoomSnapshot {
	return { you: LUNA, seq: roomView.seq, view: roomView, private: null, online: [SOL, LUNA] };
}

describe('a game’s name', () => {
	it('comes from the id the room gives it', () => {
		expect(gameName('shuffle')).toBe('game.shuffle');
		expect(gameName('impostor')).toBe('game.impostor');
		expect(gameName('tutti_frutti')).toBe('game.tuttiFrutti');
		expect(gameName('rate')).toBe('game.rate');
		expect(gameName('dilemma')).toBe('game.dilemma');
		expect(gameName('hidden_word')).toBe('game.hiddenWord');
		expect(gameName('quiz')).toBe('game.quiz');
		expect(gameName('twenty_one')).toBe('game.twentyOne');
		expect(gameName('awards')).toBe('game.awards');
	});

	it('is "a game" for one this app doesn’t know, nor an Object’s own key', () => {
		expect(gameName('limbo')).toBe('game.unknown');
		expect(gameName('constructor')).toBe('game.unknown');
		expect(gameName('')).toBe('game.unknown');
	});

	it('reads in both languages', () => {
		const names = (locale: 'en' | 'es') =>
			['dilemma', 'hidden_word', 'limbo'].map((id) => translator(locale)(gameName(id)));
		expect(names('en')).toEqual(['Tough Call', 'Hidden Word', 'a game']);
		expect(names('es')).toEqual(['¿Qué prefieres?', 'Palabra secreta', 'un juego']);
	});
});

describe('the game running', () => {
	it('is none in the lobby, or in no room', () => {
		expect(runningGame(snapshot(view([player(SOL), player(LUNA)], null)))).toBeUndefined();
		expect(runningGame(undefined)).toBeUndefined();
	});

	it('is named, with the player playing it', () => {
		const room = snapshot(view([player(SOL), player(LUNA)], game('quiz')));
		expect(runningGame(room)).toEqual({ name: 'game.quiz', watching: false });
	});

	it('tells a spectator they watch it, until the room seats them, and goes when it ends', () => {
		// Luna came in during the game: the room made her a spectator.
		const during = snapshot(view([player(SOL), player(LUNA, 'spectator')], game('rate'), 4));
		expect(runningGame(during)).toEqual({ name: 'game.rate', watching: true });

		// The next round seats her.
		const seated = snapshot(view([player(SOL), player(LUNA)], game('rate'), 5));
		expect(runningGame(seated)).toEqual({ name: 'game.rate', watching: false });

		// Back in the lobby.
		expect(runningGame(snapshot(view([player(SOL), player(LUNA)], null, 6)))).toBeUndefined();
	});

	it('names one this app doesn’t know as "a game"', () => {
		const room = snapshot(view([player(SOL), player(LUNA)], game('limbo')));
		expect(runningGame(room)?.name).toBe('game.unknown');
	});
});
