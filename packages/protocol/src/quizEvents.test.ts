import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { ProtocolError } from './parse';
import { readQuizEvent, type QuizEventType } from './quizEvents';
import { readRoomEvent } from './roomEvents';

const a = 'player-a';
const b = 'player-b';
const scores = { [a]: 2710, [b]: 1630, [AUDIENCE_SEAT]: 1750 };

/** Each Trivia event with data: data as the server sends it, and data that's off-shape. */
const EVENTS: {
	readonly [Type in Exclude<QuizEventType, 'answered'>]: { good: object; offShape: unknown };
} = {
	question: {
		good: { index: 0 },
		offShape: { index: '0' },
	},
	reveal: {
		good: { index: 3 },
		offShape: {},
	},
	game_over: {
		good: { scores, winners: [a], tiebreak: 'none', reason: 'completed' },
		offShape: { scores, winners: [a], tiebreak: 'none', reason: 'host_ended' },
	},
};

describe('readQuizEvent', () => {
	it('reads each Trivia event’s data', () => {
		for (const [type, { good }] of Object.entries(EVENTS)) {
			expect(readQuizEvent({ type, data: good }), type).toEqual({ type, data: good });
		}
	});

	it('reads an answer, which carries nothing: never what was answered', () => {
		expect(readQuizEvent({ type: 'answered' })).toEqual({ type: 'answered', data: {} });
		expect(readQuizEvent({ type: 'answered', data: { choice: 2 } })).toEqual({
			type: 'answered',
			data: {},
		});
	});

	it('reads a podium of each tiebreak, and of a game too few were left in', () => {
		const tied = { scores, winners: [a, b], tiebreak: 'shared', reason: 'completed' };
		const right = { ...tied, winners: [a], tiebreak: 'right_answers' };
		const left = { scores, winners: [a], tiebreak: 'none', reason: 'not_enough_players' };
		for (const data of [tied, right, left]) {
			expect(readQuizEvent({ type: 'game_over', data })).toEqual({ type: 'game_over', data });
		}
	});

	it('refuses each Trivia event’s off-shape data', () => {
		for (const [type, { offShape }] of Object.entries(EVENTS)) {
			expect(() => readQuizEvent({ type, data: offShape }), type).toThrow(ProtocolError);
		}
		const coin = { scores, winners: [a], tiebreak: 'coin_flip', reason: 'completed' };
		expect(() => readQuizEvent({ type: 'game_over', data: coin })).toThrow(ProtocolError);
	});

	it('narrows the data by the event’s type', () => {
		const event = readQuizEvent({ type: 'reveal', data: EVENTS.reveal.good });
		if (event?.type !== 'reveal') throw new Error('a reveal should read as one');
		const index: number = event.data.index;
		expect(index).toBe(3);
	});

	it('leaves out fields it doesn’t know', () => {
		const read = readQuizEvent({ type: 'question', data: { index: 4, at: 5 } });
		expect(read).toEqual({ type: 'question', data: { index: 4 } });
	});

	it('leaves the room’s events, and any it doesn’t know, to someone else', () => {
		const joined = { type: 'player_joined', data: { id: a, name: 'Ana', role: 'player' } };
		expect(readQuizEvent(joined)).toBeNull();
		expect(readRoomEvent(joined)).not.toBeNull();
		for (const type of ['options_open', 'round_started', 'constructor', 'toString']) {
			expect(readQuizEvent({ type, data: {} })).toBeNull();
		}
	});
});
