import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { ProtocolError } from './parse';
import { readRoomEvent } from './roomEvents';
import { readTwentyOneEvent, type TwentyOneEventType } from './twentyOneEvents';

const a = 'player-a';
const b = 'player-b';
const scores = { [a]: 7, [b]: 7, [AUDIENCE_SEAT]: 4 };

/** Each 21 event with data: data as the server sends it, and data that's off-shape. */
const EVENTS: {
	readonly [Type in Exclude<TwentyOneEventType, 'hit' | 'stand'>]: {
		good: object;
		offShape: unknown;
	};
} = {
	hand_dealt: {
		good: { hand: 1 },
		offShape: { hand: '1' },
	},
	hand_result: {
		good: { hand: 3 },
		offShape: {},
	},
	game_over: {
		good: { scores, winners: [a], tiebreak: 'hands_won', reason: 'completed' },
		offShape: { scores, winners: [a], tiebreak: 'coin', reason: 'completed' },
	},
};

describe('readTwentyOneEvent', () => {
	it('reads each 21 event’s data', () => {
		for (const [type, { good }] of Object.entries(EVENTS)) {
			expect(readTwentyOneEvent({ type, data: good }), type).toEqual({ type, data: good });
		}
	});

	it('reads a hit and a stand, which carry nothing: never who, nor what card', () => {
		for (const type of ['hit', 'stand'] as const) {
			expect(readTwentyOneEvent({ type })).toEqual({ type, data: {} });
			expect(readTwentyOneEvent({ type, data: { card: 'KD' } })).toEqual({ type, data: {} });
		}
	});

	it('reads a shared podium, and one of a game too few were left in', () => {
		const shared = { scores, winners: [a, b], tiebreak: 'shared', reason: 'completed' };
		const left = { scores, winners: [a], tiebreak: 'none', reason: 'not_enough_players' };
		for (const data of [shared, left]) {
			expect(readTwentyOneEvent({ type: 'game_over', data })).toEqual({ type: 'game_over', data });
		}
	});

	it('refuses each 21 event’s off-shape data', () => {
		for (const [type, { offShape }] of Object.entries(EVENTS)) {
			expect(() => readTwentyOneEvent({ type, data: offShape }), type).toThrow(ProtocolError);
		}
		const noTiebreak = { scores, winners: [a], reason: 'completed' };
		expect(() => readTwentyOneEvent({ type: 'game_over', data: noTiebreak })).toThrow(
			ProtocolError,
		);
		const hostEnded = { scores, winners: [a], tiebreak: 'none', reason: 'host_ended' };
		expect(() => readTwentyOneEvent({ type: 'game_over', data: hostEnded })).toThrow(ProtocolError);
		expect(() => readTwentyOneEvent({ type: 'hand_dealt' })).toThrow(ProtocolError);
	});

	it('narrows the data by the event’s type', () => {
		const event = readTwentyOneEvent({ type: 'hand_result', data: EVENTS.hand_result.good });
		if (event?.type !== 'hand_result') throw new Error('a hand’s result should read as one');
		const hand: number = event.data.hand;
		expect(hand).toBe(3);
	});

	it('leaves out fields it doesn’t know', () => {
		const read = readTwentyOneEvent({ type: 'hand_dealt', data: { hand: 4, tables: 2 } });
		expect(read).toEqual({ type: 'hand_dealt', data: { hand: 4 } });
	});

	it('leaves the room’s events, and any it doesn’t know, to someone else', () => {
		const joined = { type: 'player_joined', data: { id: a, name: 'Ana', role: 'player' } };
		expect(readTwentyOneEvent(joined)).toBeNull();
		expect(readRoomEvent(joined)).not.toBeNull();
		for (const type of ['dealer_draw', 'reveal', 'picked', 'constructor', 'toString']) {
			expect(readTwentyOneEvent({ type, data: {} })).toBeNull();
		}
	});
});
