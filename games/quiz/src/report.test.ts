// Reporting a revealed question: the flag opens its reasons and a second press closes them, as
// Back and the next question do, sending nothing; a pick sends the report without the step, and
// once the room takes it, after "Try again" too, its question is thanked.
import type { ActionOutcome, ActOptions } from '@partydita/game-kit';
import { createAsks } from '@partydita/game-kit';
import { quizReport, type Action } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { askOptionsOf, type AskKind } from './asks';
import { refusalOf, type Refusal } from './refusals';
import { createReports, openOn } from './report';

const ACK: ActionOutcome = {
	ok: true,
	answer: { t: 'ack', cid: 'c-1' } as Extract<ActionOutcome, { ok: true }>['answer'],
};

/** The room's act, answering each action with `outcome`, and every action it was asked. */
function roomOf(outcome: () => Promise<ActionOutcome> = () => Promise.resolve(ACK)) {
	const asked: { action: Action<string>; options: ActOptions | undefined }[] = [];
	return {
		asked,
		act: (action: Action<string>, options?: ActOptions) => {
			asked.push({ action, options });
			return outcome();
		},
	};
}

describe('the report’s reasons', () => {
	it('open under the flag pressed, and close on a second press', () => {
		const reports = createReports(roomOf().act);
		reports.press('reveal:3', 3);
		expect(openOn(reports.state, 'reveal:3')).toBe(3);
		reports.press('reveal:3', 3);
		expect(openOn(reports.state, 'reveal:3')).toBeNull();
	});

	it('close as the next question opens, and stay closed if the same screen came back', () => {
		const reports = createReports(roomOf().act);
		reports.press('reveal:3', 3);
		expect(openOn(reports.state, 'question:4')).toBeNull();
		expect(openOn(reports.state, 'reveal:4')).toBeNull();
		expect(openOn(reports.state, 'game_over:3')).toBeNull();
	});

	it('move to another flag pressed, one open at a time', () => {
		const reports = createReports(roomOf().act);
		reports.press('game_over:9', 2);
		reports.press('game_over:9', 5);
		expect(openOn(reports.state, 'game_over:9')).toBe(5);
	});

	it('open again where a press comes on a new screen, rather than close', () => {
		const reports = createReports(roomOf().act);
		reports.press('reveal:3', 3);
		reports.press('reveal:4', 4);
		expect(openOn(reports.state, 'reveal:4')).toBe(4);
	});

	it('close on Back, and nothing goes to the room unless a reason is picked', () => {
		const room = roomOf();
		const reports = createReports(room.act);
		reports.press('reveal:3', 3);
		reports.close();
		expect(openOn(reports.state, 'reveal:3')).toBeNull();
		reports.press('reveal:3', 3);
		reports.press('reveal:3', 3);
		reports.press('reveal:3', 3);
		// The next question opened over them.
		expect(reports.pick('question:4', 'wrong')).toBeNull();
		expect(room.asked).toEqual([]);
	});

	it('close on a pick, which gives the report of their question for that reason', () => {
		const reports = createReports(roomOf().act);
		reports.press('reveal:3', 3);
		expect(reports.pick('reveal:3', 'unclear')).toEqual(quizReport(3, 'unclear'));
		expect(openOn(reports.state, 'reveal:3')).toBeNull();
		expect(reports.pick('reveal:3', 'other')).toBeNull();
	});
});

describe('a report sent', () => {
	/** The screen's asks over the reports' act, as the game builds them. */
	const asksOver = (reports: ReturnType<typeof createReports>) =>
		createAsks<AskKind, Refusal>(reports.act, refusalOf);

	it('goes without the step', async () => {
		const room = roomOf();
		const reports = createReports(room.act);
		reports.press('reveal:3', 3);
		const report = reports.pick('reveal:3', 'wrong');
		if (!report) throw new Error('no report');
		await asksOver(reports).send('report', report, 7, askOptionsOf('report'));
		expect(room.asked).toEqual([{ action: quizReport(3, 'wrong'), options: {} }]);
	});

	it('is thanked once the room takes it, and not before', async () => {
		let answer: (outcome: ActionOutcome) => void = () => {};
		const room = roomOf(() => new Promise((resolve) => (answer = resolve)));
		const reports = createReports(room.act);
		reports.press('game_over:9', 2);
		const report = reports.pick('game_over:9', 'other');
		if (!report) throw new Error('no report');
		const sent = asksOver(reports).send('report', report, 7, askOptionsOf('report'));
		expect(reports.state.taken).toEqual([]);
		answer(ACK);
		await sent;
		expect(reports.state.taken).toEqual([2]);
	});

	it('is thanked for nothing the room refused, and a flag thanked opens no reasons', async () => {
		const room = roomOf(() => Promise.resolve({ ok: false, why: 'refused', code: 'bad_report' }));
		const reports = createReports(room.act);
		reports.press('game_over:9', 1);
		const refused = reports.pick('game_over:9', 'wrong');
		if (!refused) throw new Error('no report');
		await asksOver(reports).send('report', refused, 7, askOptionsOf('report'));
		expect(reports.state.taken).toEqual([]);

		const taken = createReports(roomOf().act);
		taken.press('game_over:9', 1);
		const report = taken.pick('game_over:9', 'wrong');
		if (!report) throw new Error('no report');
		await asksOver(taken).send('report', report, 7, askOptionsOf('report'));
		taken.press('game_over:9', 1);
		expect(openOn(taken.state, 'game_over:9')).toBeNull();
	});

	it('is thanked once “Try again” lands, where it got no answer first', async () => {
		let tries = 0;
		const room = roomOf(() => Promise.resolve(ACK));
		const unanswered = (): Promise<ActionOutcome> => {
			tries += 1;
			return Promise.resolve({
				ok: false,
				why: 'timed_out',
				retry: () => room.act(quizReport(3, 'wrong')),
			});
		};
		const reports = createReports((action, options) =>
			tries === 0 ? unanswered() : room.act(action, options),
		);
		reports.press('reveal:3', 3);
		const report = reports.pick('reveal:3', 'wrong');
		if (!report) throw new Error('no report');
		const asks = asksOver(reports);
		await asks.send('report', report, 7, askOptionsOf('report'));
		expect(reports.state.taken).toEqual([]);
		asks.retry();
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(reports.state.taken).toEqual([3]);
	});

	it('leaves the room’s answers to every other action as they are', async () => {
		const refused: ActionOutcome = { ok: false, why: 'refused', code: 'not_host' };
		const reports = createReports(roomOf(() => Promise.resolve(refused)).act);
		const finish = { type: 'game.finish', payload: {}, errors: [] } as const;
		expect(await reports.act(finish, { atStep: 7 })).toBe(refused);
		expect(reports.state.taken).toEqual([]);
	});
});

describe('the reports’ state', () => {
	it('tells every change to those who follow it, until they stop', () => {
		const reports = createReports(roomOf().act);
		const seen: (number | null)[] = [];
		const stop = reports.subscribe((state) => seen.push(openOn(state, 'reveal:3')));
		reports.press('reveal:3', 3);
		reports.close();
		stop();
		reports.press('reveal:3', 3);
		expect(seen).toEqual([null, 3, null]);
	});
});
