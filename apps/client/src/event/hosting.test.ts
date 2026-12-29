import type { EventAction, EventView } from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import type { EventActOutcome, EventConnection } from './connection';
import { createHosting } from './hosting.svelte';

const lobby = { phase: 'lobby', index: 0, total: 3 } as unknown as EventView;

/** A host whose event answers only when told to. */
function host() {
	const asked: { type: EventAction['type']; answer: (outcome: EventActOutcome) => void }[] = [];
	const act = ({ type }: EventAction): Promise<EventActOutcome> =>
		new Promise((answer) => asked.push({ type, answer }));
	const hosting = createHosting({ act } as unknown as EventConnection);
	return { asked, hosting, types: () => asked.map(({ type }) => type) };
}

describe('what the host does', () => {
	it('starts though another press still waits for its answer', () => {
		const { hosting, types } = host();
		hosting.hold(true);
		hosting.next(lobby);
		expect(types()).toEqual(['hold', 'next']);
		expect([hosting.holding, hosting.moving]).toEqual([true, true]);
	});

	it('asks for the same thing once until it hears back', async () => {
		const { asked, hosting, types } = host();
		hosting.next(lobby);
		hosting.next(lobby);
		expect(types()).toEqual(['next']);
		asked[0]?.answer('taken');
		await vi.waitFor(() => expect(hosting.moving).toBe(false));
		hosting.next(lobby);
		expect(types()).toEqual(['next', 'next']);
	});

	it('takes out two people one right after the other', () => {
		const { hosting, types } = host();
		hosting.remove('a');
		hosting.remove('a');
		hosting.remove('b');
		expect(types()).toEqual(['remove', 'remove']);
	});

	it('says when the event didn’t take it, and nothing when it only went on first', async () => {
		const { asked, hosting } = host();
		hosting.next(lobby);
		asked[0]?.answer({ refused: 'stale' });
		await vi.waitFor(() => expect(hosting.moving).toBe(false));
		expect(hosting.note).toBeNull();
		hosting.next(lobby);
		asked[1]?.answer('lost');
		await vi.waitFor(() => expect(hosting.note).toBe('notTaken'));
	});
});
