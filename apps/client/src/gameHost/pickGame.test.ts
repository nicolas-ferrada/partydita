// What the host's press on a tile asks the room: each game the room picks, at its quick pace as the
// API's contract sets it, or at the room's defaults where it has no pace of its own; and a game the
// room starts on its own, its own action, never a pick.
import type { ActionOutcome } from '@partydita/core';
import { createLobbyRequests } from '@partydita/game-kit/lobbyRequests';
import {
	DILEMMA_PRESETS,
	HIDDEN_WORD_PRESETS,
	IMPOSTOR_PRESETS,
	openAwards,
	QUIZ_PRESETS,
	RATE_PRESETS,
	selectGame,
	SHUFFLE_PRESETS,
	TUTTI_FRUTTI_PRESETS,
	TWENTY_ONE_PRESETS,
	type Action,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './fakeCard';
import { pickGame } from './pickGame';
import { GAMES, listedGames, type ListedGame } from './registry';

const listed = (id: string): ListedGame => listedGames(GAMES).find((game) => game.id === id)!;

describe('pickGame', () => {
	it('picks every game the host picks through the room at its quick pace, as the contract’s presets set it', () => {
		const quick: Readonly<Record<string, object>> = {
			shuffle: SHUFFLE_PRESETS.quick,
			impostor: IMPOSTOR_PRESETS.quick,
			tutti_frutti: TUTTI_FRUTTI_PRESETS.quick,
			rate: RATE_PRESETS.quick,
			dilemma: DILEMMA_PRESETS.quick,
			hidden_word: HIDDEN_WORD_PRESETS.quick,
			quiz: QUIZ_PRESETS.quick,
			twenty_one: TWENTY_ONE_PRESETS.quick,
		};
		const picked = listedGames(GAMES).filter(
			({ id, entry }) => entry.opens === undefined && id !== 'cambio' && id !== 'doodle_chain',
		);
		expect(picked.map(({ id }) => id).sort()).toEqual(Object.keys(quick).sort());
		for (const game of picked) {
			expect(pickGame(game), game.id).toMatchObject({
				type: 'room.select_game',
				payload: { gameId: game.id, options: quick[game.id] },
			});
		}
	});

	it('picks Garabato en cadena, and ¡Cambio!, which has no options, at the room’s defaults', () => {
		expect(pickGame(listed('doodle_chain'))).toEqual(selectGame('doodle_chain'));
		expect(pickGame(listed('cambio'))).toEqual({
			type: 'room.select_game',
			payload: { gameId: 'cambio' },
			errors: ['public_room', 'not_host', 'in_game', 'unknown_game', 'bad_options'],
		});
	});

	it('sends a game the room starts on its own its own action, never a pick', () => {
		const open: Action<'not_host'> = { type: 'room.fake_open', errors: ['not_host'] };
		for (const waitsForNight of [true, false]) {
			const entry = {
				name: { en: 'Prize night', es: '[es] Prize night', pt: '[pt] Prize night' },
				card: fakeCard(),
				load: () => new Promise<never>(() => {}),
				available: true,
				opens: { action: () => open, waitsForNight },
			};
			expect(pickGame({ id: 'rate', entry })).toBe(open);
		}
	});

	it('opens the night’s awards with the room’s own action, as their registry line says', () => {
		expect(pickGame(listed('awards'))).toEqual(openAwards());
	});

	it('says why the room refused to open them, in the lobby’s words', async () => {
		const sent: Action<string>[] = [];
		const requests = createLobbyRequests<'game'>((action) => {
			sent.push(action);
			return Promise.resolve<ActionOutcome>({ ok: false, why: 'refused', code: 'no_awards_yet' });
		});
		requests.pick(
			'game',
			() => false,
			() => pickGame(listed('awards')),
		);
		await new Promise((settled) => setTimeout(settled, 0));
		expect(sent.map(({ type }) => type)).toEqual(['room.awards']);
		expect(requests.state.note).toEqual({ kind: 'refused', text: 'lobby.noAwardsYet' });
	});
});
