import type { ActionOutcome, ActOptions } from '@partydita/game-kit';
import { awardsFinish, awardsNext, endGame, type Action } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { askAwards } from './asks';
import { kit, VIEWS } from './fixtures';
import { sayRefusal } from './refusals';

const STEP = 7;

/** The ceremony's asks over a room that answers every action with `outcome`, and what it was sent. */
function room(outcome: ActionOutcome) {
	const sent: { action: Action<string>; options: ActOptions | undefined }[] = [];
	const asks = askAwards((action, options) => {
		sent.push({ action, options });
		return Promise.resolve(outcome);
	});
	return { asks, sent };
}

const refused = (code: string): ActionOutcome => ({ ok: false, why: 'refused', code });

describe('asking the room', () => {
	it('sends the host’s next, the way back from the table and the ceremony’s end on the step on screen', async () => {
		const { asks, sent } = room({ ok: true, answer: { t: 'ack', cid: 'c1' } });
		await asks.send('next', awardsNext(VIEWS.intro), STEP);
		await asks.send('finish', awardsFinish(), STEP);
		await asks.send('end', endGame(), STEP);
		expect(sent.map(({ action }) => [action.type, action.payload])).toEqual([
			['game.next', { index: -1 }],
			['game.finish', {}],
			['room.end_game', undefined],
		]);
		for (const { options } of sent) expect(options).toEqual({ atStep: STEP });
	});

	it('says nothing of a way back from the table that came once the room had left it', async () => {
		const { asks } = room(refused('wrong_phase'));
		await asks.send('finish', awardsFinish(), STEP);
		expect(asks.state.note).toBeUndefined();
	});

	it('says nothing of a refusal that came too late or too soon, or whose why the screen already shows', async () => {
		for (const code of ['stale', 'stale_action', 'too_late', 'too_soon', 'wrong_phase']) {
			const { asks } = room(refused(code));
			await asks.send('next', awardsNext(VIEWS.award), STEP);
			expect(asks.state.note, code).toBeUndefined();
		}
	});

	it('says why of any other refusal, in game-kit’s words', async () => {
		const { asks } = room(refused('not_host'));
		await asks.send('next', awardsNext(VIEWS.intro), STEP);
		const { note } = asks.state;
		if (note?.kind !== 'refused') throw new Error('no refusal');
		expect(note).toMatchObject({ ask: 'next', step: STEP });
		expect(sayRefusal(kit, note.text)).toBe(kit('kit.refused.notHost'));
	});
});
