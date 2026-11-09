import type { ActionOutcome, ActOptions, Timers } from '@partydita/game-kit';
import { endGame, SHUFFLE_SKIP_AFTER_MS, shuffleSkip, type Action } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { askShuffle } from './asks';
import { VIEWS } from './fixtures';
import { SKIP_MARGIN_MS, skipAgainAt, skipOnceMore } from './skip';

/** When the wheel last spun in these tests, on the server's clock. */
const SPIN_AT = 50_000;

const OK: ActionOutcome = { ok: true, answer: { t: 'ack', cid: 'c' } };
const refused = (code: string): ActionOutcome => ({ ok: false, why: 'refused', code });

/** Lets every answer already given settle. */
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** An answer still on its way, which comes when the test gives it. */
function onItsWay(): { answer: Promise<ActionOutcome>; give(outcome: ActionOutcome): void } {
	let give: (outcome: ActionOutcome) => void = () => undefined;
	const answer = new Promise<ActionOutcome>((resolve) => {
		give = resolve;
	});
	return { answer, give: (outcome) => give(outcome) };
}

/**
 * The server's clock and the page's timers, which only run as the test moves time on, and the
 * room's `act`, which answers each action with the next of `answers` and keeps what it was sent.
 */
function rig(
	answers: (ActionOutcome | Promise<ActionOutcome>)[],
	{ now = SPIN_AT + 300 }: { now?: number | null } = {},
) {
	let clock = now;
	let ids = 0;
	let timers: { id: number; at: number; run: () => void }[] = [];
	const sent: { type: string; payload: unknown; options: ActOptions | undefined }[] = [];
	const page: Timers = {
		setTimeout(run, ms) {
			ids += 1;
			timers.push({ id: ids, at: (clock ?? 0) + ms, run });
			return ids;
		},
		clearTimeout(id) {
			timers = timers.filter((timer) => timer.id !== id);
		},
	};
	const act = (action: Action<string>, options?: ActOptions): Promise<ActionOutcome> => {
		sent.push({ type: action.type, payload: action.payload, options });
		return Promise.resolve(answers.shift() ?? OK);
	};
	const skip = skipOnceMore(act, {
		clock: { now: () => clock },
		timers: page,
		spunAt: () => SPIN_AT,
	});
	const asks = askShuffle(skip.act);
	return {
		sent,
		asks,
		skip,
		/** The host's yes, as the banner sends it: the view's round, without the step. */
		send: () => asks.send('skip', shuffleSkip(VIEWS.round), 7, { atStep: false }),
		/** Moves the server's clock, and the page's time with it, to `to`, running what's due. */
		async to(to: number) {
			clock = to;
			for (;;) {
				const due = timers.filter(({ at }) => at <= to).sort((a, b) => a.at - b.at)[0];
				if (!due) break;
				timers = timers.filter((timer) => timer !== due);
				due.run();
			}
			await settled();
		},
		/** The server's clock becomes known, at `to`. */
		know(to: number) {
			clock = to;
		},
	};
}

describe('the host’s skip', () => {
	it('goes for the view’s round, without the step', async () => {
		const { sent, send, asks } = rig([OK]);
		await send();
		expect(sent).toEqual([
			{ type: 'game.skip_game', payload: { stage: VIEWS.round.stage }, options: {} },
		]);
		expect(asks.state).toEqual({ waiting: [], note: undefined });
	});

	it('waits for the spin’s guard, on the server’s clock, and goes once more after “too soon”', async () => {
		const again = SPIN_AT + SHUFFLE_SKIP_AFTER_MS + SKIP_MARGIN_MS;
		expect(skipAgainAt(SPIN_AT)).toBe(again);
		const { sent, send, asks, to } = rig([refused('too_soon'), OK]);
		const outcome = send();
		await settled();
		expect(sent).toHaveLength(1);
		// Still on its way while it waits, and nothing said of the first answer.
		expect(asks.state).toEqual({ waiting: ['skip'], note: undefined });
		await to(again - 1);
		expect(sent).toHaveLength(1);
		await to(again + 50);
		expect(sent).toHaveLength(2);
		expect(sent[1]).toEqual(sent[0]);
		expect(await outcome).toEqual(OK);
		expect(asks.state).toEqual({ waiting: [], note: undefined });
	});

	it('goes once more at once where the guard has already passed by the answer', async () => {
		const { sent, send } = rig([refused('too_soon'), OK], {
			now: skipAgainAt(SPIN_AT) + 500,
		});
		expect(await send()).toEqual(OK);
		expect(sent).toHaveLength(2);
	});

	it('waits for the server’s clock to be known', async () => {
		const { sent, send, to, know } = rig([refused('too_soon'), OK], { now: null });
		void send();
		await settled();
		know(SPIN_AT + 1_000);
		await to(SPIN_AT + 1_000);
		expect(sent).toHaveLength(1);
		await to(skipAgainAt(SPIN_AT) + 50);
		expect(sent).toHaveLength(2);
	});

	it('goes once more only: a second “too soon” is said under the banner', async () => {
		const { sent, send, asks, to } = rig([refused('too_soon'), refused('too_soon')]);
		const outcome = send();
		await to(skipAgainAt(SPIN_AT) + 50);
		expect(await outcome).toEqual(refused('too_soon'));
		await to(skipAgainAt(SPIN_AT) + 10_000);
		expect(sent).toHaveLength(2);
		expect(asks.state.note).toEqual({
			kind: 'refused',
			ask: 'skip',
			text: { kind: 'unexpected', code: 'too_soon' },
			step: 7,
		});
	});

	it('says nothing of one that came too late, or found nothing to skip, and doesn’t go again', async () => {
		for (const code of ['stale', 'stale_action', 'too_late', 'wrong_phase']) {
			const { sent, send, asks, to } = rig([refused(code)]);
			await send();
			await to(skipAgainAt(SPIN_AT) + 50);
			expect(sent, code).toHaveLength(1);
			expect(asks.state, code).toEqual({ waiting: [], note: undefined });
		}
	});

	it('says any other refusal under the banner, and doesn’t go again', async () => {
		const { sent, send, asks, to } = rig([refused('not_host')]);
		await send();
		await to(skipAgainAt(SPIN_AT) + 50);
		expect(sent).toHaveLength(1);
		expect(asks.state.note).toMatchObject({ kind: 'refused', ask: 'skip', step: 7 });
	});

	it('never sends again once the screen has gone', async () => {
		const { sent, send, skip, to } = rig([refused('too_soon'), OK]);
		const outcome = send();
		await settled();
		skip.stop();
		await to(skipAgainAt(SPIN_AT) + 50);
		expect(sent).toHaveLength(1);
		expect(await outcome).toEqual(refused('too_soon'));
	});

	it('never goes again where the screen went while the first was on its way', async () => {
		const first = onItsWay();
		const { sent, send, skip, to } = rig([first.answer, OK]);
		const outcome = send();
		await settled();
		skip.stop();
		first.give(refused('too_soon'));
		await settled();
		await to(skipAgainAt(SPIN_AT) + 50);
		expect(sent).toHaveLength(1);
		expect(await outcome).toEqual(refused('too_soon'));
	});

	it('never goes again at once where the screen went while the first was on its way, the guard passed', async () => {
		const first = onItsWay();
		const { sent, send, skip } = rig([first.answer, OK], { now: skipAgainAt(SPIN_AT) + 500 });
		const outcome = send();
		await settled();
		skip.stop();
		first.give(refused('too_soon'));
		expect(await outcome).toEqual(refused('too_soon'));
		await settled();
		expect(sent).toHaveLength(1);
	});

	it('leaves the other actions as they go, “End game” included', async () => {
		const { sent, asks, to } = rig([refused('too_soon')]);
		await asks.send('end', endGame(), 7);
		await to(skipAgainAt(SPIN_AT) + 50);
		expect(sent).toEqual([{ type: 'room.end_game', payload: undefined, options: { atStep: 7 } }]);
	});
});
