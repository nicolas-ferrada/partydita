import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { ProtocolError } from './parse';
import { readRoomEvent } from './roomEvents';
import { readTuttiFruttiEvent, type TuttiFruttiEventType } from './tuttiFruttiEvents';

const a = 'player-a';
const b = 'player-b';
const scores = { [a]: 85, [b]: 60, [AUDIENCE_SEAT]: 20 };

/** Each Tutti Frutti event with data: data as the server sends it, and data that's off-shape. */
const EVENTS: {
	readonly [Type in Exclude<TuttiFruttiEventType, 'category_write_started'>]: {
		good: object;
		offShape: unknown;
	};
} = {
	ready_progress: {
		good: { phase: 'review', ready: 1, total: 3 },
		offShape: { phase: 'writing', ready: 1, total: 3 },
	},
	category_draw_started: {
		good: { candidates: 3 },
		offShape: { candidates: ['Pizza topping'] },
	},
	categories_set: {
		good: { written: 3, played: 1, fromDeck: 5 },
		offShape: { written: 3, played: 1 },
	},
	round_started: {
		good: { round: 2, letter: 'M', categories: ['animal', 'player_2'], writeEndsAt: 1794010062000 },
		offShape: { round: 2, letter: 'M', categories: 'animal', writeEndsAt: 1794010062000 },
	},
	basta_called: {
		good: { round: 2, by: a, closingAt: 1794010042800 },
		offShape: { round: 2, by: null, closingAt: 1794010042800 },
	},
	review_started: {
		good: { round: 2, closedBy: 'timeout' },
		offShape: { round: 2, closedBy: null },
	},
	review_step: {
		good: { round: 2, index: 1 },
		offShape: { round: 2 },
	},
	objection_changed: {
		good: { round: 2, index: 1, group: 2, objectors: [a, b] },
		offShape: { round: 2, index: 1, group: 2, objectors: a },
	},
	round_ended: {
		good: { round: 2, points: { [a]: 0, [b]: 25 }, scores, bastaPenalty: a },
		offShape: { round: 2, points: { [a]: 0 }, scores, bastaPenalty: undefined },
	},
	game_over: {
		good: { scores, winners: [a], tiebreak: 'unique_answers', reason: 'completed' },
		offShape: { scores, winners: [a], tiebreak: 'coin', reason: 'completed' },
	},
};

const types = Object.keys(EVENTS) as (keyof typeof EVENTS)[];

describe('readTuttiFruttiEvent', () => {
	it('reads each event’s data', () => {
		for (const type of types) {
			expect(readTuttiFruttiEvent({ type, data: EVENTS[type].good })).toEqual({
				type,
				data: EVENTS[type].good,
			});
		}
	});

	it('reads the start of the players’ categories, with no data to read', () => {
		for (const data of [undefined, null, {}]) {
			expect(readTuttiFruttiEvent({ type: 'category_write_started', data })).toEqual({
				type: 'category_write_started',
				data: {},
			});
		}
	});

	it('refuses an event whose data is off-shape', () => {
		for (const type of types) {
			expect(() => readTuttiFruttiEvent({ type, data: EVENTS[type].offShape }), type).toThrow(
				ProtocolError,
			);
		}
	});

	it('says which event is off-shape, never what it held', () => {
		expect(() =>
			readTuttiFruttiEvent({ type: 'basta_called', data: EVENTS.basta_called.offShape }),
		).toThrow(/^event\.basta_called\.data\.by: expected a string$/);
	});

	it('leaves the room’s events and newer ones unread', () => {
		for (const type of ['player_joined', 'game_ended', 'confetti', 'constructor', 'toString']) {
			expect(readTuttiFruttiEvent({ type, data: { id: a } })).toBeNull();
		}
		expect(readRoomEvent({ type: 'basta_called', data: EVENTS.basta_called.good })).toBeNull();
	});
});
