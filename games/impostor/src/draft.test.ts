import type { ActionOutcome, Timers } from '@partydita/game-kit';
import { IMPOSTOR_CLUE_DRAFT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createClueDraft, type DraftTurn } from './draft';

const { pauseMs, finalMs } = IMPOSTOR_CLUE_DRAFT;

/** Timers and a server's clock that move only when the test moves the time on. */
function fakeTime(start = 1_000_000) {
	let now = start;
	let last = 0;
	const due = new Map<number, { readonly at: number; readonly run: () => void }>();
	const timers: Timers = {
		setTimeout(run, ms) {
			due.set(++last, { at: now + ms, run });
			return last;
		},
		clearTimeout(id) {
			due.delete(id);
		},
	};
	return {
		timers,
		clock: { now: () => now },
		now: () => now,
		advance(ms: number) {
			now += ms;
			for (const [id, timer] of [...due]) {
				if (timer.at > now) continue;
				due.delete(id);
				timer.run();
			}
		},
	};
}

function setUp() {
	const time = fakeTime();
	const sent: { round: number; turn: number; step: number; text: string }[] = [];
	// The room's answer to each draft, by the order they went out, and what the draft said of them.
	const answers: ((outcome: ActionOutcome) => void)[] = [];
	const heard: boolean[] = [];
	const draft = createClueDraft({
		send: ({ round, turn, step }, text) => {
			sent.push({ round, turn, step, text });
			return new Promise((resolve) => answers.push(resolve));
		},
		heard: (tooLong) => heard.push(tooLong),
		clock: time.clock,
		timers: time.timers,
	});
	/** The room answers the draft that went out `which`-th, from 0. */
	const answer = async (which: number, outcome: ActionOutcome) => {
		answers[which]?.(outcome);
		await new Promise((resolve) => setTimeout(resolve, 0));
	};
	/** The player's turn 3 of round 2, live, with a minute to go. */
	const turn = (change: Partial<DraftTurn> = {}): DraftTurn => ({
		round: 2,
		turn: 3,
		step: 9,
		mine: true,
		live: true,
		deadline: time.now() + 60_000,
		...change,
	});
	return { time, sent, draft, turn, answer, heard };
}

describe('createClueDraft', () => {
	it('sends the draft once the player stops typing for the pause the contract gives', () => {
		const { time, sent, draft, turn } = setUp();
		draft.see(turn());
		draft.type('r');
		time.advance(pauseMs - 100);
		draft.type('re');
		time.advance(pauseMs - 100);
		draft.type('red');
		time.advance(pauseMs - 1);
		expect(sent).toEqual([]);
		time.advance(1);
		expect(sent).toEqual([{ round: 2, turn: 3, step: 9, text: 'red' }]);
	});

	it('sends nothing again for the text that already went', () => {
		const { time, sent, draft, turn } = setUp();
		draft.see(turn());
		draft.type('red');
		time.advance(pauseMs);
		draft.type('re');
		draft.type('red');
		time.advance(pauseMs);
		expect(sent.map(({ text }) => text)).toEqual(['red']);
	});

	it('sends every change at once in the turn’s last stretch', () => {
		const { time, sent, draft, turn } = setUp();
		draft.see(turn({ deadline: time.now() + finalMs }));
		draft.type('r');
		draft.type('re');
		expect(sent.map(({ text }) => text)).toEqual(['r', 're']);
		time.advance(pauseMs);
		expect(sent).toHaveLength(2);
	});

	it('waits for the pause just before the last stretch, by the server’s clock', () => {
		const { time, sent, draft, turn } = setUp();
		draft.see(turn({ deadline: time.now() + finalMs + 1 }));
		draft.type('red');
		expect(sent).toEqual([]);
		time.advance(pauseMs);
		expect(sent.map(({ text }) => text)).toEqual(['red']);
	});

	it('sends an emptied field, which clears the draft', () => {
		const { time, sent, draft, turn } = setUp();
		draft.see(turn());
		draft.type('red');
		time.advance(pauseMs);
		draft.type('');
		time.advance(pauseMs);
		expect(sent.map(({ text }) => text)).toEqual(['red', '']);
	});

	it('holds the draft while the room opens again, and sends it as the room comes back', () => {
		const { time, sent, draft, turn } = setUp();
		draft.see(turn());
		draft.see(turn({ live: false }));
		draft.type('red');
		time.advance(pauseMs * 2);
		expect(sent).toEqual([]);
		draft.see(turn({ step: 10 }));
		expect(sent).toEqual([{ round: 2, turn: 3, step: 10, text: 'red' }]);
	});

	it('sends the draft again after a reconnection during the player’s turn', () => {
		const { time, sent, draft, turn } = setUp();
		draft.see(turn());
		draft.type('red');
		time.advance(pauseMs);
		draft.see(turn({ live: false }));
		draft.see(turn());
		expect(sent.map(({ text }) => text)).toEqual(['red', 'red']);
	});

	it('sends nothing as the room comes back when the player typed nothing', () => {
		const { sent, draft, turn } = setUp();
		draft.see(turn());
		draft.see(turn({ live: false }));
		draft.see(turn());
		expect(sent).toEqual([]);
	});

	it('sends nothing for a turn that isn’t the player’s, nor after another turn starts', () => {
		const { time, sent, draft, turn } = setUp();
		draft.see(turn({ mine: false }));
		draft.type('red');
		time.advance(pauseMs);
		draft.see(turn());
		draft.type('red');
		draft.see(turn({ turn: 4, mine: false }));
		time.advance(pauseMs);
		draft.see(turn({ turn: 4, mine: false, live: false }));
		draft.see(turn({ turn: 4, mine: false }));
		expect(sent).toEqual([]);
	});

	it('starts over on another turn of the player’s', () => {
		const { time, sent, draft, turn } = setUp();
		draft.see(turn());
		draft.type('red');
		time.advance(pauseMs);
		draft.see(turn({ turn: 7, step: 12 }));
		draft.see(turn({ turn: 7, step: 12, live: false }));
		draft.see(turn({ turn: 7, step: 12 }));
		draft.type('red');
		time.advance(pauseMs);
		expect(sent).toEqual([
			{ round: 2, turn: 3, step: 9, text: 'red' },
			{ round: 2, turn: 7, step: 12, text: 'red' },
		]);
	});

	it('sends nothing once stopped', () => {
		const { time, sent, draft, turn } = setUp();
		draft.see(turn());
		draft.type('red');
		draft.stop();
		time.advance(pauseMs);
		draft.see(turn({ live: false }));
		draft.see(turn());
		expect(sent).toEqual([]);
	});

	it('says whether the latest draft was too long, never what an older one’s answer says', async () => {
		const { time, draft, turn, answer, heard } = setUp();
		draft.see(turn());
		draft.type('a clue far too long');
		time.advance(pauseMs);
		draft.type('red');
		time.advance(pauseMs);
		await answer(1, { ok: true, answer: { t: 'ack', cid: 'c2' } });
		expect(heard).toEqual([false]);
		await answer(0, { ok: false, why: 'refused', code: 'clue_too_long' });
		expect(heard).toEqual([false]);
	});

	it('says a draft was too long when the latest one was', async () => {
		const { time, draft, turn, answer, heard } = setUp();
		draft.see(turn());
		draft.type('a clue far too long');
		time.advance(pauseMs);
		await answer(0, { ok: false, why: 'refused', code: 'clue_too_long' });
		expect(heard).toEqual([true]);
	});

	it('says nothing of a draft from a turn that’s over', async () => {
		const { time, draft, turn, answer, heard } = setUp();
		draft.see(turn());
		draft.type('a clue far too long');
		time.advance(pauseMs);
		draft.see(turn({ turn: 7, step: 12 }));
		await answer(0, { ok: false, why: 'refused', code: 'clue_too_long' });
		expect(heard).toEqual([]);
	});
});
