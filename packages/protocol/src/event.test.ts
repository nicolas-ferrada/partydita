import { describe, expect, it } from 'vitest';
import { CONSENT_VERSION } from './consent';
import {
	answerEvent,
	eventAct,
	eventCodeIn,
	eventExitOf,
	eventInfo,
	eventPath,
	eventSocketPath,
	hostEvent,
	joinEvent,
	nextInEvent,
	readEventMessage,
	returnToEvent,
} from './event';
import { ProtocolError } from './parse';

const VIEW = {
	code: 'ABCDE',
	title: 'The big night',
	locale: 'en',
	phase: 'question',
	index: 1,
	total: 8,
	question: { text: 'Who sings first?', options: ['Ana', 'Leo'], double: false },
	opensAt: 1_000,
	closesAt: 21_000,
	deadline: 21_000,
	hold: false,
	reveal: null,
	top: [{ id: 'a', name: 'Ana', points: 900, place: 1 }],
	players: 1,
};
const ME = { id: 'a', name: 'Ana', points: 900, right: 1, choice: null, gained: null, place: 1 };

const read = (message: object) => readEventMessage(JSON.stringify(message));

describe('an event’s address', () => {
	it('names its code, in either case', () => {
		expect(eventCodeIn('/e/ABCDE')).toBe('ABCDE');
		expect(eventCodeIn('/e/abcde/')).toBe('ABCDE');
		expect(eventCodeIn(eventPath('QWERT'))).toBe('QWERT');
	});

	it('names none in any other shape, nor with a letter that reads as a digit', () => {
		for (const path of [
			'/',
			'/event/',
			'/e/ABCD',
			'/e/ABCDEF',
			'/e/ABCDI',
			'/e/ABCDO',
			'/e/ABCDE/x',
		]) {
			expect(eventCodeIn(path)).toBeNull();
		}
	});
});

describe('an event’s calls', () => {
	it('ask what it is', () => {
		const call = eventInfo('ABCDE');
		expect(call.path).toBe('/api/events/ABCDE');
		expect(call.parse({ title: 'The big night', locale: 'en', more: 1 })).toEqual({
			title: 'The big night',
			locale: 'en',
		});
	});

	it('come in with a name and the terms accepted, and keep a token', () => {
		const call = joinEvent('ABCDE', 'Ana');
		expect(call.body).toEqual({ name: 'Ana', consent: CONSENT_VERSION });
		expect(call.parse({ token: 't', ticket: 'k' })).toEqual({ token: 't', ticket: 'k' });
		expect(() => call.parse({ ticket: 'k' })).toThrow(ProtocolError);
	});

	it('come back with the token as the session, never in the body', () => {
		const call = returnToEvent('ABCDE');
		expect(call.session).toBe('required');
		expect(call.body).toEqual({});
	});

	it('take the host’s key in the body, never in the address', () => {
		const call = hostEvent('ABCDE', 'secret');
		expect(call.path).not.toContain('secret');
		expect(call.body).toEqual({ key: 'secret' });
	});

	it('open the socket with the ticket escaped', () => {
		expect(eventSocketPath('ABCDE', 'a+b')).toBe('/api/events/ABCDE/ws?ticket=a%2Bb');
	});
});

describe('an event’s messages', () => {
	it('bring the view, and a guest’s own part', () => {
		expect(read({ t: 'welcome', role: 'guest', serverTime: 5, view: VIEW, me: ME })).toEqual({
			t: 'welcome',
			serverTime: 5,
			view: VIEW,
			me: ME,
		});
		expect(read({ t: 'state', serverTime: 5, view: VIEW })).toEqual({
			t: 'state',
			serverTime: 5,
			view: VIEW,
		});
	});

	it('refuse a question without its text, or an answer that isn’t an option', () => {
		const state = (view: object) => ({ t: 'state', serverTime: 5, view: { ...VIEW, ...view } });
		expect(() => read(state({ question: null }))).toThrow(ProtocolError);
		expect(() => read(state({ phase: 'reveal' }))).toThrow(ProtocolError);
		expect(() => read(state({ phase: 'reveal', reveal: { correct: 2, counts: [0, 0] } }))).toThrow(
			ProtocolError,
		);
	});

	it('list who is there and how many answered, to the host', () => {
		expect(read({ t: 'people', people: [{ id: 'a', name: 'Ana' }] })).toEqual({
			t: 'people',
			people: [{ id: 'a', name: 'Ana' }],
		});
		expect(read({ t: 'answered', index: 1, count: 3 })).toEqual({
			t: 'answered',
			index: 1,
			count: 3,
		});
	});

	it('answer an action by its id', () => {
		expect(read({ t: 'ack', cid: '7' })).toEqual({ t: 'ack', cid: '7' });
		expect(read({ t: 'err', cid: '7', code: 'stale' })).toEqual({
			t: 'err',
			cid: '7',
			code: 'stale',
		});
	});

	it('skip a kind this app doesn’t know, and refuse what isn’t JSON', () => {
		expect(read({ t: 'fireworks' })).toBeNull();
		expect(() => readEventMessage('{')).toThrow(ProtocolError);
	});
});

describe('an event’s actions', () => {
	it('say what they saw, so that a second press never skips what came', () => {
		expect(nextInEvent({ phase: 'reveal', index: 2 })).toEqual({
			type: 'next',
			payload: { phase: 'reveal', index: 2 },
		});
	});

	it('go with an id of their own', () => {
		expect(JSON.parse(eventAct('9', answerEvent(1, 3)))).toEqual({
			t: 'act',
			cid: '9',
			type: 'answer',
			payload: { index: 1, choice: 3 },
		});
	});
});

describe('a close of an event’s socket', () => {
	it('is for good only where the server says so', () => {
		expect(eventExitOf(4003, 'event_full')).toBe('full');
		expect(eventExitOf(4003, 'removed')).toBe('removed');
		expect(eventExitOf(4003, 'event_over')).toBe('gone');
		expect(eventExitOf(4009, 'replaced')).toBe('replaced');
		expect(eventExitOf(4010, 'removed')).toBe('removed');
		for (const code of [1000, 1006, 1012, 4000, 4008]) expect(eventExitOf(code, '')).toBeNull();
	});
});
