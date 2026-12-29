import type { EventMe, EventView } from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import { choiceOf, mustSend, sendTap, tapSender, type Tap } from './answer';
import type { EventActOutcome, EventSnapshot } from './connection';

const view = {
	phase: 'question',
	index: 2,
	opensAt: 1_000,
	question: { text: '?', options: ['a', 'b'], double: false },
} as unknown as EventView;
const me = { id: 'a', name: 'Ana', choice: null } as unknown as EventMe;
const tap: Tap = { index: 2, opensAt: 1_000, choice: 1, state: 'sending' };
const open: EventSnapshot = { status: 'open', view, me, people: [], answered: 0 };

describe('a guest’s answer', () => {
	it('shows as they tap it, and gives way to the one the event has', () => {
		expect(choiceOf(view, me, null)).toBeNull();
		expect(choiceOf(view, me, tap)).toBe(1);
		expect(choiceOf(view, { ...me, choice: 0 }, tap)).toBe(0);
	});

	it('is another question’s once the event goes on, or plays it again', () => {
		expect(choiceOf({ ...view, index: 3 }, me, tap)).toBeNull();
		expect(choiceOf({ ...view, opensAt: 9_000 }, me, tap)).toBeNull();
	});

	it('goes while the connection is open and the event lacks it', () => {
		expect(mustSend(open, tap)).toBe(true);
		expect(mustSend({ ...open, status: 'reconnecting' }, tap)).toBe(false);
		expect(mustSend({ ...open, me: { ...me, choice: 1 } }, tap)).toBe(false);
		expect(mustSend({ ...open, view: { ...view, phase: 'reveal' } }, tap)).toBe(false);
		expect(mustSend(open, { ...tap, state: 'sent' })).toBe(false);
		expect(mustSend(open, null)).toBe(false);
	});

	it('goes again if it was lost, and counts once', async () => {
		expect(await sendTap(tap, () => Promise.resolve('lost'))).toEqual(tap);
		expect((await sendTap(tap, () => Promise.resolve('taken'))).state).toBe('sent');
		const twice = await sendTap(tap, () => Promise.resolve({ refused: 'already_answered' }));
		expect(twice.state).toBe('sent');
	});

	it('says so when it came late, and stops showing as theirs', async () => {
		const late = await sendTap(tap, () => Promise.resolve({ refused: 'too_late' }));
		expect(late.state).toBe('late');
		expect(choiceOf(view, me, late)).toBeNull();
	});

	it('never waits for an earlier question’s, still on its way', async () => {
		const answers: ((outcome: EventActOutcome) => void)[] = [];
		const settled: [Tap, Tap][] = [];
		const send = tapSender(
			() => new Promise((answer) => answers.push(answer)),
			(sent, after) => settled.push([sent, after]),
		);
		const next: Tap = { ...tap, index: 3, opensAt: 9_000 };
		send(tap);
		send(tap);
		expect(answers).toHaveLength(1);
		send(next);
		expect(answers).toHaveLength(2);
		// The earlier one's end leaves the next one going, not to be sent twice.
		answers[0]?.({ refused: 'stale' });
		await Promise.resolve();
		await Promise.resolve();
		send(next);
		expect(answers).toHaveLength(2);
		answers[1]?.('taken');
		await vi.waitFor(() => expect(settled).toHaveLength(2));
		expect(settled[1]).toEqual([next, { ...next, state: 'sent' }]);
	});

	it('gives a lost one back as another, to send again', async () => {
		const settled: Tap[] = [];
		const send = tapSender(
			() => Promise.resolve('lost'),
			(_, after) => settled.push(after),
		);
		send(tap);
		await vi.waitFor(() => expect(settled).toHaveLength(1));
		expect(settled[0]).toEqual(tap);
		expect(settled[0]).not.toBe(tap);
	});
});
