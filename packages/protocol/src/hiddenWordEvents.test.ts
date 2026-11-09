import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { readHiddenWordEvent, type HiddenWordEventType } from './hiddenWordEvents';
import { ProtocolError } from './parse';
import { readRoomEvent } from './roomEvents';

const a = 'player-a';
const b = 'player-b';
const c = 'player-c';
const animals = { id: 'animals', name: 'Animals' };
const scores = { [a]: 17, [b]: 7, [c]: 13, [AUDIENCE_SEAT]: 2 };

const ended = {
	round: 2,
	word: 'POLAR BEAR',
	outcome: 'guessed',
	by: a,
	points: { [a]: 10, [b]: 3, [c]: 1 },
	scores,
};

/** Each Hidden Word event: data as the server sends it, and data that's off-shape. */
const EVENTS: { readonly [Type in HiddenWordEventType]: { good: object; offShape: unknown } } = {
	word_started: {
		good: { round: 2, category: animals, length: 9 },
		offShape: { round: 2, category: 'animals', length: 9 },
	},
	turn_started: {
		good: { turn: 20, playerId: a },
		offShape: { turn: 20 },
	},
	letter_asked: {
		good: { by: b, letter: 'o', hits: 1 },
		offShape: { by: b, letter: 'o', hits: '1' },
	},
	guess_missed: {
		good: { by: c, text: 'POLAR STAR' },
		offShape: { by: c, text: null },
	},
	turn_timeout: {
		good: { by: AUDIENCE_SEAT },
		offShape: {},
	},
	word_ended: {
		good: ended,
		offShape: { ...ended, outcome: 'abandoned' },
	},
	ready_progress: {
		good: { phase: 'word_result', ready: 1, total: 3 },
		offShape: { phase: 'turn', ready: 1, total: 3 },
	},
	game_over: {
		good: { scores, winners: [a], reason: 'completed' },
		offShape: { scores, winners: [a], reason: 'host_ended' },
	},
};

describe('readHiddenWordEvent', () => {
	it('reads each Hidden Word event’s data', () => {
		for (const [type, { good }] of Object.entries(EVENTS)) {
			expect(readHiddenWordEvent({ type, data: good }), type).toEqual({ type, data: good });
		}
	});

	it('reads a popped word, which nobody got', () => {
		const popped = { ...ended, outcome: 'popped', by: null };
		expect(readHiddenWordEvent({ type: 'word_ended', data: popped })).toEqual({
			type: 'word_ended',
			data: popped,
		});
	});

	it('refuses each Hidden Word event’s off-shape data', () => {
		for (const [type, { offShape }] of Object.entries(EVENTS)) {
			expect(() => readHiddenWordEvent({ type, data: offShape }), type).toThrow(ProtocolError);
		}
	});

	it('narrows the data by the event’s type', () => {
		const event = readHiddenWordEvent({ type: 'letter_asked', data: EVENTS.letter_asked.good });
		if (event?.type !== 'letter_asked') throw new Error('a letter_asked should read as one');
		const hits: number = event.data.hits;
		expect(hits).toBe(1);
	});

	it('leaves out fields it doesn’t know', () => {
		const read = readHiddenWordEvent({
			type: 'turn_started',
			data: { turn: 20, playerId: a, at: 5 },
		});
		expect(read).toEqual({ type: 'turn_started', data: { turn: 20, playerId: a } });
	});

	it('leaves the room’s events, and any it doesn’t know, to someone else', () => {
		const joined = { type: 'player_joined', data: { id: a, name: 'Ana', role: 'player' } };
		expect(readHiddenWordEvent(joined)).toBeNull();
		expect(readRoomEvent(joined)).not.toBeNull();
		for (const type of ['balloon_popped', 'round_started', 'constructor', 'toString']) {
			expect(readHiddenWordEvent({ type, data: {} })).toBeNull();
		}
	});
});
