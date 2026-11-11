import type { ActionOutcome } from '@partydita/game-kit';
import {
	tuttiFruttiCallBasta,
	tuttiFruttiReviewReady,
	tuttiFruttiSetObjection,
	tuttiFruttiWriteCategory,
	type Action,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createTuttiFruttiAsks, type AskKind } from './asks';
import { refusalOf } from './refusals';

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const refused = (code: string): ActionOutcome => ({ ok: false, why: 'refused', code });

/** A player's late objection, Ready, category and STOP!, as the screen asks for each. */
const PRESSES: readonly (readonly [AskKind, Action<string>])[] = [
	['objection', tuttiFruttiSetObjection(2, 1, 0, true)],
	['ready', tuttiFruttiReviewReady(2, 1)],
	['category', tuttiFruttiWriteCategory('Rivers')],
	['basta', tuttiFruttiCallBasta(2, {})],
];

/** What the screen says once the room refused `action` with `code`. */
async function noteAfter(kind: AskKind, action: Action<string>, code: string) {
	const asks = createTuttiFruttiAsks(() => Promise.resolve(refused(code)));
	void asks.send(kind, action, 7);
	await settled();
	return asks.state.note;
}

describe('Tutti Frutti’s asks', () => {
	it.each(['stale', 'stale_action', 'too_late', 'wrong_phase'])(
		'say nothing of a press its moment passed by (%s): a late objection, Ready, category or STOP!',
		async (code) => {
			for (const [kind, action] of PRESSES)
				expect(await noteAfter(kind, action, code), kind).toBeUndefined();
		},
	);

	it.each(['blocked_word', 'basta_incomplete', 'too_early', 'not_host', 'a_newer_code'])(
		'still say why for any other code (%s)',
		async (code) => {
			const [kind, action] = PRESSES[3]!;
			expect(await noteAfter(kind, action, code)).toEqual({
				kind: 'refused',
				ask: kind,
				text: refusalOf(code),
				step: 7,
			});
		},
	);
});
