import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { ProtocolError } from './parse';
import { readRoomEvent } from './roomEvents';
import { readShuffleEvent, type ShuffleEventType } from './shuffleEvents';

const a = 'u-ana';
const b = 'u-beto';
const points = { [a]: 10, [b]: 0, [AUDIENCE_SEAT]: 7 };

/** Each of the Zapping's events: data as the server sends it, and data that's off-shape. */
const EVENTS: { readonly [Type in ShuffleEventType]: { good: object; offShape: unknown[] } } = {
	stage_spin: {
		good: { stage: 3, game: 'rate' },
		offShape: [{ stage: '3', game: 'rate' }, { stage: 3 }, { stage: 3, game: null }],
	},
	stage_started: {
		good: { stage: 3, game: 'rate' },
		offShape: [{ game: 'rate' }, { stage: 3, game: 7 }],
	},
	stage_skipped: {
		good: { stage: 3, game: 'quiz' },
		offShape: [{ stage: null, game: 'quiz' }, null],
	},
	stage_ended: {
		good: { stage: 3, game: 'rate', points },
		offShape: [
			{ stage: 3, game: 'rate' },
			{ stage: 3, game: 'rate', points: { [a]: '10' } },
			{ stage: 3, game: 'rate', points: [10, 0] },
		],
	},
	game_over: {
		good: { scores: points, winners: [a], tiebreak: 'none', reason: 'completed' },
		offShape: [
			{ scores: points, winners: [a], tiebreak: 'right_answers', reason: 'completed' },
			{ scores: points, winners: [a], tiebreak: 'none', reason: 'host_ended' },
			{ scores: points, winners: [a], reason: 'completed' },
			{ winners: [a], tiebreak: 'none', reason: 'completed' },
		],
	},
};

describe('readShuffleEvent', () => {
	it('reads each of the Zapping’s events’ data', () => {
		for (const [type, { good }] of Object.entries(EVENTS)) {
			expect(readShuffleEvent({ type, data: good }), type).toEqual({ type, data: good });
		}
	});

	it('reads a round of a game this app doesn’t know', () => {
		for (const type of ['stage_spin', 'stage_started', 'stage_skipped'] as const) {
			const data = { stage: 2, game: 'doubt' };
			expect(readShuffleEvent({ type, data }), type).toEqual({ type, data });
		}
	});

	it('reads a podium with a tie, a shared win, and one of a match too few were left in', () => {
		const tied = { scores: points, winners: [a], tiebreak: 'stage_wins', reason: 'completed' };
		const shared = { scores: points, winners: [a, b], tiebreak: 'shared', reason: 'completed' };
		const left = { scores: points, winners: [], tiebreak: 'none', reason: 'not_enough_players' };
		for (const data of [tied, shared, left]) {
			expect(readShuffleEvent({ type: 'game_over', data })).toEqual({ type: 'game_over', data });
		}
	});

	it('refuses each of the Zapping’s events’ off-shape data', () => {
		for (const [type, { offShape }] of Object.entries(EVENTS)) {
			for (const data of offShape) {
				expect(() => readShuffleEvent({ type, data }), `${type}: ${JSON.stringify(data)}`).toThrow(
					ProtocolError,
				);
			}
		}
	});

	it('narrows the data by the event’s type', () => {
		const event = readShuffleEvent({ type: 'stage_ended', data: EVENTS.stage_ended.good });
		if (event?.type !== 'stage_ended') throw new Error('a round’s end should read as one');
		const won: number | undefined = event.data.points[a];
		expect(won).toBe(10);
	});

	it('leaves out fields it doesn’t know', () => {
		const read = readShuffleEvent({ type: 'stage_spin', data: { stage: 4, game: 'quiz', at: 5 } });
		expect(read).toEqual({ type: 'stage_spin', data: { stage: 4, game: 'quiz' } });
	});

	it('leaves a round game’s events, the room’s, and any it doesn’t know, to someone else', () => {
		const joined = { type: 'player_joined', data: { id: a, name: 'Ana', role: 'player' } };
		expect(readShuffleEvent(joined)).toBeNull();
		expect(readRoomEvent(joined)).not.toBeNull();
		for (const type of ['round_started', 'but_revealed', 'question', 'constructor', 'toString']) {
			expect(readShuffleEvent({ type, data: {} }), type).toBeNull();
		}
	});
});
