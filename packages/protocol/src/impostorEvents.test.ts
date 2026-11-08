import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { readImpostorEvent, type ImpostorEventType } from './impostorEvents';
import { ProtocolError } from './parse';
import { readRoomEvent } from './roomEvents';

const luna = 'p-luna';
const beto = 'p-beto';
const caro = 'p-caro';
const fruits = { id: 'fruits_vegetables', name: 'Fruits & vegetables', emoji: '🍎' };
const scores = { [luna]: 3, [beto]: 2, [caro]: 1, [AUDIENCE_SEAT]: 1 };
const ballot = {
	runoff: false,
	votes: { [luna]: beto, [caro]: beto, [AUDIENCE_SEAT]: beto },
	tally: { [beto]: 3 },
	accusedId: beto,
	tiedIds: [],
	accusedIsImpostor: true,
};

const ended = {
	round: 2,
	word: 'apple',
	impostorId: beto,
	outcome: 'caught',
	points: { [luna]: 2, [caro]: 1, [AUDIENCE_SEAT]: 1 },
	scores,
};

/** Each Impostor event: data as the server sends it, and data that's off-shape. */
const EVENTS: { readonly [Type in ImpostorEventType]: { good: object; offShape: unknown } } = {
	round_started: {
		good: { round: 2, totalRounds: 3, category: fruits, order: [caro, luna, beto], laps: 2 },
		offShape: { round: 2, totalRounds: 3, category: 'fruits', order: [caro], laps: 2 },
	},
	ready_progress: {
		good: { phase: 'discussion', ready: 1, total: 3 },
		offShape: { phase: 'vote', ready: 1, total: 3 },
	},
	turn_started: {
		good: { lap: 1, turn: 0, playerId: caro },
		offShape: { lap: 1, turn: 0 },
	},
	clue_given: {
		good: { by: luna, lap: 1, turn: 1, text: null, missed: 'away' },
		offShape: { by: luna, lap: 1, turn: 1, text: 3 },
	},
	suspect_marked: {
		good: { playerId: luna, targetId: null },
		offShape: { playerId: luna },
	},
	vote_started: {
		good: { runoff: true, candidates: [beto, caro] },
		offShape: { runoff: 'yes', candidates: null },
	},
	vote_progress: {
		good: { runoff: false, voted: 2, total: 3 },
		offShape: { runoff: false, voted: '2', total: 3 },
	},
	votes_revealed: { good: ballot, offShape: { ...ballot, tiedIds: null } },
	guess_started: {
		good: { impostorId: beto, options: ['apple', 'pear'], attemptsLeft: 2 },
		offShape: { impostorId: beto, options: 'apple', attemptsLeft: 2 },
	},
	guess_made: {
		good: { option: 3, correct: false, attemptsLeft: 1 },
		offShape: { option: 3, correct: 'no', attemptsLeft: 1 },
	},
	round_ended: { good: { ...ended, guess: 'pear' }, offShape: { ...ended, outcome: 'aborted' } },
	round_aborted: {
		good: {
			round: 2,
			word: 'apple',
			impostorId: beto,
			outcome: 'aborted',
			points: {},
			scores,
			reason: 'impostor_left',
		},
		offShape: { round: 2, word: 'apple', impostorId: beto, outcome: 'aborted', points: {}, scores },
	},
	game_over: {
		good: { scores, winners: [luna], reason: 'completed' },
		offShape: { scores, winners: [luna], reason: 'host_ended' },
	},
};

describe('readImpostorEvent', () => {
	it('reads each Impostor event’s data', () => {
		for (const [type, { good }] of Object.entries(EVENTS)) {
			expect(readImpostorEvent({ type, data: good }), type).toEqual({ type, data: good });
		}
	});

	it('refuses each Impostor event’s off-shape data', () => {
		for (const [type, { offShape }] of Object.entries(EVENTS)) {
			expect(() => readImpostorEvent({ type, data: offShape }), type).toThrow(ProtocolError);
		}
	});

	it('narrows the data by the event’s type', () => {
		const event = readImpostorEvent({ type: 'turn_started', data: EVENTS.turn_started.good });
		if (event?.type !== 'turn_started') throw new Error('a turn_started should read as one');
		const playerId: string = event.data.playerId;
		expect(playerId).toBe(caro);
	});

	it('keeps the data’s optional fields missing, and leaves out fields it doesn’t know', () => {
		const read = readImpostorEvent({ type: 'round_ended', data: { ...ended, at: 5 } });
		expect(read).toEqual({ type: 'round_ended', data: ended });
		expect(read !== null && 'guess' in read.data).toBe(false);
	});

	it('leaves the room’s events, and any it doesn’t know, to someone else', () => {
		const joined = { type: 'player_joined', data: { id: luna, name: 'Luna', role: 'player' } };
		expect(readImpostorEvent(joined)).toBeNull();
		expect(readRoomEvent(joined)).not.toBeNull();
		expect(readRoomEvent({ type: 'turn_started', data: EVENTS.turn_started.good })).toBeNull();
		for (const type of ['confetti', 'audience_guess', 'constructor', 'toString']) {
			expect(readImpostorEvent({ type, data: {} })).toBeNull();
		}
	});
});
