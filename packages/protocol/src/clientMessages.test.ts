import { describe, expect, it } from 'vitest';
import { actMessage, writeClientMessage, type ClientMessage } from './clientMessages';
import { advanceRoom, leaveRoom, reportPlayer } from './roomActions';
import { buildMoment, type Moment } from './plazaMoments';
import { buildWalk, type Walk } from './walk';

describe('writeClientMessage', () => {
	it('writes the heartbeat exactly as the server knows it', () => {
		expect(writeClientMessage({ t: 'hb' })).toBe('{"t":"hb"}');
	});

	it('writes each message as JSON with its type', () => {
		const messages: ClientMessage[] = [
			{ t: 'ping', cid: 'p1234567' },
			{ t: 'hello' },
			{ t: 'join' },
			actMessage(leaveRoom(), 'k3j9x0aa'),
			{ t: 'walk', ...(buildWalk({ pos: [1.234, 2], to: [3, 4] }) as Walk) },
			{
				t: 'plaza',
				cid: 'k3j9x0ab',
				...(buildMoment({ kind: 'phrase', phrase: 'hello' }) as Moment),
			},
		];
		expect(messages.map((message) => JSON.parse(writeClientMessage(message)))).toEqual([
			{ t: 'ping', cid: 'p1234567' },
			{ t: 'hello' },
			{ t: 'join' },
			{ t: 'act', cid: 'k3j9x0aa', type: 'room.leave' },
			{ t: 'walk', pos: [1.23, 2], to: [3, 4] },
			{ t: 'plaza', cid: 'k3j9x0ab', kind: 'phrase', phrase: 'hello' },
		]);
	});
});

describe('actMessage', () => {
	it('sends an action with its id and payload, and never its error codes', () => {
		expect(actMessage(reportPlayer('5b0f', 'name'), 'k3j9x0aa')).toEqual({
			t: 'act',
			cid: 'k3j9x0aa',
			type: 'room.report',
			payload: { player: '5b0f', reason: 'name' },
		});
	});

	it('adds the view’s step only when given one', () => {
		expect(actMessage(advanceRoom(), 'k3j9x0aa', 7)).toEqual({
			t: 'act',
			cid: 'k3j9x0aa',
			at_step: 7,
			type: 'room.advance',
		});
		expect('at_step' in actMessage(advanceRoom(), 'k3j9x0aa')).toBe(false);
		expect(actMessage(advanceRoom(), 'k3j9x0aa', 0).at_step).toBe(0);
	});
});
