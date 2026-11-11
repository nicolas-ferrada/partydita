import type { ActionOutcome } from '@partydita/game-kit';
import { impostorCastVote, impostorNextRound } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createImpostorAsks } from './asks';
import { refusalOf } from './refusals';

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const refused = (code: string): ActionOutcome => ({ ok: false, why: 'refused', code });

/** The asks over a room that refuses every action with `code`. */
async function noteAfter(code: string, kind: 'vote' | 'next' = 'vote') {
	const asks = createImpostorAsks(() => Promise.resolve(refused(code)));
	const action = kind === 'vote' ? impostorCastVote(2, 'p-dani') : impostorNextRound(2);
	void asks.send(kind, action, 7);
	await settled();
	return asks.state.note;
}

describe('the Impostor’s asks', () => {
	it.each(['stale', 'stale_action', 'too_late', 'wrong_phase'])(
		'say nothing of a press its moment passed by (%s), as a vote from the audience or a player’s',
		async (code) => {
			expect(await noteAfter(code)).toBeUndefined();
			expect(await noteAfter(code, 'next')).toBeUndefined();
		},
	);

	it.each(['self_vote', 'invalid_target', 'not_host', 'spectator', 'a_newer_code'])(
		'still say why for any other code (%s)',
		async (code) => {
			expect(await noteAfter(code)).toEqual({
				kind: 'refused',
				ask: 'vote',
				text: refusalOf(code),
				step: 7,
			});
		},
	);
});
