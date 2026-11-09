import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { ProtocolError } from './parse';
import { readRateEvent, type RateEventType } from './rateEvents';
import { readRoomEvent } from './roomEvents';

const ana = 'u-ana';
const beto = 'u-beto';
const points = { [ana]: 5, [beto]: 6 };
const scores = { [ana]: 9, [beto]: 12, [AUDIENCE_SEAT]: 4 };

/** Each Rate event: data as the server sends it, and data that's off-shape. */
const EVENTS: { readonly [Type in RateEventType]: { good: object; offShape: unknown } } = {
	round_started: {
		good: { round: 1, subject: 'Your boss' },
		offShape: { round: 1, subject: null },
	},
	ready_progress: {
		good: { phase: 'writing', ready: 2, total: 4 },
		offShape: { phase: 'rating', ready: 2, total: 4 },
	},
	writing_closed: {
		good: { round: 1, buts: 4 },
		offShape: { round: 1 },
	},
	rating_started: {
		good: { round: 1, index: 0 },
		offShape: { round: 1, index: '0' },
	},
	rate_progress: {
		good: { index: 1, rated: 2, total: 3 },
		offShape: { index: 1, rated: [ana, beto], total: 3 },
	},
	but_revealed: {
		good: { round: 1, index: 1 },
		offShape: {},
	},
	round_ended: {
		good: { round: 1, points, scores },
		offShape: { round: 1, points: [], scores },
	},
	game_over: {
		good: { scores, winners: [beto], reason: 'completed' },
		offShape: { scores, winners: [beto], reason: 'host_ended' },
	},
};

describe('readRateEvent', () => {
	it('reads each Rate event’s data', () => {
		for (const [type, { good }] of Object.entries(EVENTS)) {
			expect(readRateEvent({ type, data: good }), type).toEqual({ type, data: good });
		}
	});

	it('reads the round result’s Ready, and a podium of a game too few were left in', () => {
		const ready = { phase: 'round_result', ready: 1, total: 3 };
		expect(readRateEvent({ type: 'ready_progress', data: ready })).toEqual({
			type: 'ready_progress',
			data: ready,
		});
		const left = { scores, winners: [], reason: 'not_enough_players' };
		expect(readRateEvent({ type: 'game_over', data: left })).toEqual({
			type: 'game_over',
			data: left,
		});
	});

	it('refuses each Rate event’s off-shape data', () => {
		for (const [type, { offShape }] of Object.entries(EVENTS)) {
			expect(() => readRateEvent({ type, data: offShape }), type).toThrow(ProtocolError);
		}
		expect(() => readRateEvent({ type: 'but_revealed' })).toThrow(ProtocolError);
	});

	it('narrows the data by the event’s type', () => {
		const event = readRateEvent({ type: 'rate_progress', data: EVENTS.rate_progress.good });
		if (event?.type !== 'rate_progress') throw new Error('a guess’s progress should read as one');
		const total: number = event.data.total;
		expect(total).toBe(3);
	});

	it('leaves out fields it doesn’t know', () => {
		const read = readRateEvent({ type: 'rating_started', data: { round: 1, index: 2, at: 5 } });
		expect(read).toEqual({ type: 'rating_started', data: { round: 1, index: 2 } });
	});

	it('leaves the room’s events, and any it doesn’t know, to someone else', () => {
		const joined = { type: 'player_joined', data: { id: ana, name: 'Ana', role: 'player' } };
		expect(readRateEvent(joined)).toBeNull();
		expect(readRoomEvent(joined)).not.toBeNull();
		for (const type of ['answered', 'review_step', 'constructor', 'toString']) {
			expect(readRateEvent({ type, data: {} })).toBeNull();
		}
	});
});
