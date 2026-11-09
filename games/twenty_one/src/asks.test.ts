import type { ActionOutcome, ActOptions } from '@partydita/game-kit';
import {
	endGame,
	readTwentyOneGame,
	twentyOneFinish,
	twentyOneHit,
	twentyOneStand,
	type Action,
	type TwentyOnePhaseViews,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { askTwentyOne, type AskKind } from './asks';
import { kit, translatorOf, VIEWS } from './fixtures';
import { decisionOf, type Decision } from './mine';
import { sayRefusal } from './refusals';
import { en } from './texts/en';
import { es } from './texts/es';

const STEP = 7;

const played = readTwentyOneGame({ phase: 'play', view: VIEWS.play })
	?.view as TwentyOnePhaseViews['play'];

/** The game's asks over a room that answers every action with `outcome`, and what it was sent. */
function room(outcome: ActionOutcome) {
	const sent: { action: Action<string>; options: ActOptions | undefined }[] = [];
	const asks = askTwentyOne((action, options) => {
		sent.push({ action, options });
		return Promise.resolve(outcome);
	});
	return { asks, sent };
}

const refused = (code: string): ActionOutcome => ({ ok: false, why: 'refused', code });

const ACTIONS: readonly (readonly [AskKind, Action<string>])[] = [
	['decide', twentyOneHit(played)],
	['decide', twentyOneStand(played)],
	['finish', twentyOneFinish()],
	['end', endGame()],
];

describe('asking the room', () => {
	it('sends a hit, a stand, the finish and the game’s end on the step on screen', async () => {
		const { asks, sent } = room({ ok: true, answer: { t: 'ack', cid: 'c1' } });
		for (const [kind, action] of ACTIONS) await asks.send(kind, action, STEP);
		expect(sent.map(({ action }) => action.type)).toEqual([
			'game.hit',
			'game.stand',
			'game.finish',
			'room.end_game',
		]);
		for (const { options } of sent) expect(options).toEqual({ atStep: STEP });
	});

	it('sends a hit and a stand for the hand on screen', () => {
		expect(twentyOneHit(played).payload).toEqual({ hand: 3 });
		expect(twentyOneStand(played).payload).toEqual({ hand: 3 });
	});

	it('says nothing of a refusal that came too late, or whose why the screen already shows', async () => {
		for (const code of ['stale', 'stale_action', 'too_late', 'wrong_phase', 'done']) {
			const { asks } = room(refused(code));
			await asks.send('decide', twentyOneHit(played), STEP);
			expect(asks.state.note, code).toBeUndefined();
		}
	});

	it('says one who watches is watching this hand, in the game’s own words', async () => {
		const { asks } = room(refused('spectator'));
		await asks.send('decide', twentyOneStand(played), STEP);
		const { note } = asks.state;
		if (note?.kind !== 'refused') throw new Error('no refusal');
		expect(note).toMatchObject({ ask: 'decide', step: STEP });
		expect(sayRefusal(translatorOf(en), kit, note.text)).toBe('You’re watching this hand.');
		expect(sayRefusal(translatorOf(es), kit, note.text)).toBe('Estás mirando esta mano.');
	});

	it('sends one card a press: a second press while the first is on its way sends nothing', async () => {
		let answer: (outcome: ActionOutcome) => void = () => {};
		const sent: Action<string>[] = [];
		const asks = askTwentyOne((action) => {
			sent.push(action);
			return new Promise((resolve) => (answer = resolve));
		});
		/** A press, as the hand's screen takes it, while the hand waits on the player. */
		const press = (decision: Decision): void => {
			const deciding = asks.state.waiting.includes('decide');
			const action = decisionOf(played, decision, { open: true, deciding });
			if (action !== null) void asks.send('decide', action, STEP);
		};
		press('hit');
		press('hit');
		press('stand');
		expect(sent).toEqual([twentyOneHit(played)]);
		answer({ ok: true, answer: { t: 'ack', cid: 'c1' } });
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(asks.state.waiting).toEqual([]);
		press('hit');
		expect(sent).toEqual([twentyOneHit(played), twentyOneHit(played)]);
	});

	it('offers “Try again” for a hit that got no answer, which sends the same one again', async () => {
		const retried: string[] = [];
		const unanswered: ActionOutcome = {
			ok: false,
			why: 'timed_out',
			retry: () => {
				// The room sends it again with its own id, which it never deals twice.
				retried.push('c-hit');
				return Promise.resolve({ ok: true, answer: { t: 'ack', cid: 'c-hit' } });
			},
		};
		const { asks, sent } = room(unanswered);
		await asks.send('decide', twentyOneHit(played), STEP);
		expect(asks.state.note).toEqual({ kind: 'unanswered', ask: 'decide', step: STEP });
		asks.retry();
		expect(asks.state.waiting).toEqual(['decide']);
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(retried).toEqual(['c-hit']);
		expect(sent).toHaveLength(1);
		expect(asks.state.note).toBeUndefined();
	});

	it('says why of any other refusal', async () => {
		const { asks } = room(refused('not_host'));
		await asks.send('finish', twentyOneFinish(), STEP);
		expect(asks.state.note).toMatchObject({ kind: 'refused', ask: 'finish' });
	});
});
