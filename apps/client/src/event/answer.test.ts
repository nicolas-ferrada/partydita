import type { EventMe, EventView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { choiceOf, mustSend, sendTap, type Tap } from './answer';
import type { EventSnapshot } from './connection';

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
});
