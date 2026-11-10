import type { GameSnapshot } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, DEADLINE, snapshotOf, VIEWS, ZOE } from './fixtures';
import { roundIn, roundKeyOf, roundRoomOf } from './round';

/** The match in a round of `game`, in that game's `phase`, with its view and the player's own. */
function inRound(
	game: string,
	phase: string,
	{
		view = { game },
		own = null,
		stage = 2,
		spinAt = -1_000,
		deadline = DEADLINE,
		change = {},
	}: {
		view?: unknown;
		own?: unknown;
		stage?: number;
		spinAt?: number;
		deadline?: number | null;
		change?: Partial<GameSnapshot>;
	} = {},
): GameSnapshot {
	return {
		...snapshotOf('round', {
			roomPhase: `${game}:${phase}`,
			view: { ...VIEWS.round, stage, spinAt, current: { game, phase, deadline, view } },
		}),
		private: own,
		...change,
	};
}

describe('the round’s room', () => {
	it('is the round’s game in its own phase, with its deadline and its view as they are', () => {
		const view = { index: 0, question: { text: 'Which planet is red?' } };
		const room = roundIn(inRound('quiz', 'question', { view, deadline: 9_000 }))?.room;
		expect(room?.phase).toBe('question');
		expect(room?.deadline).toBe(9_000);
		expect(room?.view).toBe(view);
	});

	it('passes the player’s private view through, as the round’s game gives it', () => {
		const own = { role: 'impostor', word: null };
		expect(roundIn(inRound('impostor', 'clues', { own }))?.room.private).toBe(own);
		expect(roundIn(inRound('impostor', 'clues'))?.room.private).toBeNull();
	});

	it('keeps the room’s step, seats, who the player is, the host, watching and live', () => {
		const match = inRound('rate', 'writing', {
			change: { step: 31, you: ZOE, host: ANA, watching: true, live: false },
		});
		const room = roundIn(match)?.room;
		expect(room).toMatchObject({
			step: 31,
			seats: match.seats,
			you: ZOE,
			host: ANA,
			watching: true,
			live: false,
		});
	});

	it('is in streamer mode where the match is, so that the round’s game keeps its secrets in its card', () => {
		const streamed = inRound('impostor', 'clues', { change: { streamerMode: true } });
		expect(roundIn(streamed)?.room.streamerMode).toBe(true);
		expect(roundIn(inRound('impostor', 'clues'))?.room.streamerMode).toBeUndefined();
	});

	it('is the audience’s where the match is: the seat as the player, its private view and the room’s audience', () => {
		const seat = { hand: ['7h', 'Kd'] };
		const top = [{ id: ZOE, name: 'Zoe', points: 40 }];
		const crowd = { count: 3, top, last: null };
		const match = inRound('twenty_one', 'turns', {
			own: seat,
			change: { inAudience: true, you: AUDIENCE_SEAT, crowd },
		});
		expect(roundIn(match)?.room).toMatchObject({
			inAudience: true,
			you: AUDIENCE_SEAT,
			private: seat,
			crowd: { count: 3, top },
		});
		expect(roundIn(inRound('impostor', 'clues'))?.room.inAudience).toBeUndefined();
	});

	it('says it’s a round, and never that it started, whatever the room said of the match', () => {
		const started = inRound('quiz', 'question', { change: { started: true } });
		expect(roundIn(started)?.room).toMatchObject({ asRound: true, started: false });
		expect(roundIn(inRound('quiz', 'question'))?.room).toMatchObject({
			asRound: true,
			started: false,
		});
	});

	it('is built from the round in progress alone, never from the room’s prefixed phase', () => {
		const match = inRound('tutti_frutti', 'writing');
		const current = { game: 'tutti_frutti', phase: 'writing', deadline: null, view: { at: 1 } };
		expect(roundRoomOf(match, { stage: 2, spinAt: -1_000, current })).toEqual({
			...match,
			phase: 'writing',
			deadline: null,
			view: { at: 1 },
			started: false,
			asRound: true,
		});
	});
});

describe('the round in progress', () => {
	it('names its game, as the room does, one this version doesn’t have too', () => {
		expect(roundIn(inRound('rate', 'writing'))?.game).toBe('rate');
		expect(roundIn(inRound('a_newer_game', 'auction'))?.game).toBe('a_newer_game');
	});

	it('is none between rounds, nor where the view can’t be read', () => {
		expect(roundIn(snapshotOf('spin'))).toBeNull();
		expect(roundIn(snapshotOf('standings'))).toBeNull();
		expect(roundIn(snapshotOf('game_over'))).toBeNull();
		expect(roundIn(snapshotOf('round', { roomPhase: 'rate:writing' }))).toBeNull();
	});

	it('is told from another by its round, the wheel’s spin and its game', () => {
		const key = (stage: number, spinAt: number, game: string): string | undefined =>
			roundIn(inRound(game, 'play', { stage, spinAt }))?.key;
		// The same round, as its game moves from phase to phase.
		expect(roundIn(inRound('quiz', 'question'))?.key).toBe(roundIn(inRound('quiz', 'reveal'))?.key);
		expect(key(2, 100, 'quiz')).toBe(key(2, 100, 'quiz'));
		// The next round, a round that replaced a skipped one, and another game.
		expect(key(3, 100, 'quiz')).not.toBe(key(2, 100, 'quiz'));
		expect(key(2, 5_100, 'quiz')).not.toBe(key(2, 100, 'quiz'));
		expect(key(2, 100, 'rate')).not.toBe(key(2, 100, 'quiz'));
	});

	it('keys a round as its view says it', () => {
		expect(roundKeyOf({ stage: 4, spinAt: 1_234, current: { game: 'dilemma' } })).toBe(
			'4@1234:dilemma',
		);
	});
});
