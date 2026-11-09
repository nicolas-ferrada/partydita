import { describe, expect, it } from 'vitest';
import { readDilemmaEvent, type DilemmaEventType } from './dilemmaEvents';
import { AUDIENCE_SEAT } from './games';
import { ProtocolError } from './parse';
import { readRoomEvent } from './roomEvents';

const a = 'player-a';
const b = 'player-b';
const scores = { [a]: 7, [b]: 3, [AUDIENCE_SEAT]: 5 };

/** Each Dilemma event with data: data as the server sends it, and data that's off-shape. */
const EVENTS: {
	readonly [Type in Exclude<DilemmaEventType, 'picked'>]: { good: object; offShape: unknown };
} = {
	dilemma: {
		good: { index: 0 },
		offShape: { index: '0' },
	},
	reveal: {
		good: { index: 3 },
		offShape: {},
	},
	game_over: {
		good: { scores, winners: [a], reason: 'completed' },
		offShape: { scores, winners: [a], reason: 'host_ended' },
	},
};

describe('readDilemmaEvent', () => {
	it('reads each Dilemma event’s data', () => {
		for (const [type, { good }] of Object.entries(EVENTS)) {
			expect(readDilemmaEvent({ type, data: good }), type).toEqual({ type, data: good });
		}
	});

	it('reads a pick, which carries nothing: never what was picked', () => {
		expect(readDilemmaEvent({ type: 'picked' })).toEqual({ type: 'picked', data: {} });
		expect(readDilemmaEvent({ type: 'picked', data: { choice: 1 } })).toEqual({
			type: 'picked',
			data: {},
		});
	});

	it('reads a podium with no winners, and one of a game too few were left in', () => {
		const none = { scores: { [a]: 0, [b]: 0 }, winners: [], reason: 'completed' };
		const left = { scores, winners: [a, AUDIENCE_SEAT], reason: 'not_enough_players' };
		for (const data of [none, left]) {
			expect(readDilemmaEvent({ type: 'game_over', data })).toEqual({ type: 'game_over', data });
		}
	});

	it('refuses each Dilemma event’s off-shape data', () => {
		for (const [type, { offShape }] of Object.entries(EVENTS)) {
			expect(() => readDilemmaEvent({ type, data: offShape }), type).toThrow(ProtocolError);
		}
		const noScores = { winners: [a], reason: 'completed' };
		expect(() => readDilemmaEvent({ type: 'game_over', data: noScores })).toThrow(ProtocolError);
	});

	it('narrows the data by the event’s type', () => {
		const event = readDilemmaEvent({ type: 'reveal', data: EVENTS.reveal.good });
		if (event?.type !== 'reveal') throw new Error('a reveal should read as one');
		const index: number = event.data.index;
		expect(index).toBe(3);
	});

	it('leaves out fields it doesn’t know', () => {
		const read = readDilemmaEvent({ type: 'dilemma', data: { index: 4, at: 5 } });
		expect(read).toEqual({ type: 'dilemma', data: { index: 4 } });
	});

	it('leaves the room’s events, and any it doesn’t know, to someone else', () => {
		const joined = { type: 'player_joined', data: { id: a, name: 'Ana', role: 'player' } };
		expect(readDilemmaEvent(joined)).toBeNull();
		expect(readRoomEvent(joined)).not.toBeNull();
		for (const type of ['question', 'answered', 'constructor', 'toString']) {
			expect(readDilemmaEvent({ type, data: {} })).toBeNull();
		}
	});
});
