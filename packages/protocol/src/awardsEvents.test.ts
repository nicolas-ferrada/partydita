import { describe, expect, it } from 'vitest';
import { readAwardsEvent, type AwardsEventType } from './awardsEvents';
import { ProtocolError } from './parse';
import { readRoomEvent } from './roomEvents';

/** Each awards event with data: data as the server sends it, and data that's off-shape. */
const EVENTS: {
	readonly [Type in Exclude<AwardsEventType, 'awards_table'>]: { good: object; offShape: unknown };
} = {
	awards_started: {
		good: { awards: 8 },
		offShape: { awards: '8' },
	},
	award_shown: {
		good: { index: 3 },
		offShape: {},
	},
};

describe('readAwardsEvent', () => {
	it('reads each awards event’s data', () => {
		for (const [type, { good }] of Object.entries(EVENTS)) {
			expect(readAwardsEvent({ type, data: good }), type).toEqual({ type, data: good });
		}
	});

	it('reads a ceremony with no awards to show', () => {
		const data = { awards: 0 };
		expect(readAwardsEvent({ type: 'awards_started', data })).toEqual({
			type: 'awards_started',
			data,
		});
	});

	it('reads the table’s start, which carries nothing', () => {
		expect(readAwardsEvent({ type: 'awards_table' })).toEqual({ type: 'awards_table', data: {} });
		expect(readAwardsEvent({ type: 'awards_table', data: { index: 8 } })).toEqual({
			type: 'awards_table',
			data: {},
		});
	});

	it('refuses each awards event’s off-shape data', () => {
		for (const [type, { offShape }] of Object.entries(EVENTS)) {
			expect(() => readAwardsEvent({ type, data: offShape }), type).toThrow(ProtocolError);
		}
		expect(() => readAwardsEvent({ type: 'award_shown' })).toThrow(ProtocolError);
		expect(() => readAwardsEvent({ type: 'awards_started', data: null })).toThrow(ProtocolError);
	});

	it('narrows the data by the event’s type', () => {
		const event = readAwardsEvent({ type: 'award_shown', data: EVENTS.award_shown.good });
		if (event?.type !== 'award_shown') throw new Error('an award shown should read as one');
		const index: number = event.data.index;
		expect(index).toBe(3);
	});

	it('leaves out fields it doesn’t know', () => {
		const read = readAwardsEvent({ type: 'awards_started', data: { awards: 4, at: 5 } });
		expect(read).toEqual({ type: 'awards_started', data: { awards: 4 } });
	});

	it('leaves the room’s events, and any it doesn’t know, to someone else', () => {
		const started = { type: 'game_started', data: { gameId: 'awards', players: ['u-ana'] } };
		expect(readAwardsEvent(started)).toBeNull();
		expect(readRoomEvent(started)).not.toBeNull();
		for (const type of ['reveal', 'game_over', 'constructor', 'toString']) {
			expect(readAwardsEvent({ type, data: {} })).toBeNull();
		}
	});
});
