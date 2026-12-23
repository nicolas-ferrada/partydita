import type { ActionOutcome, Timers } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { createSheet, SAVE_PAUSE_MS, type SheetRound } from './sheet';

/**
 * Timers and a server's clock that move only when the test moves the time on, each timer at its own
 * time, those set meanwhile included. The server's clock can be corrected, as the pings correct it.
 */
function fakeTime(start = 1_000_000) {
	let now = start;
	// The server's time minus the device's, as the clock estimates it.
	let offset = 0;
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
		clock: { now: () => now + offset },
		now: () => now,
		pending: () => due.size,
		/** The clock's estimate of the server's time moves by `ms`, the device's time staying. */
		correct(ms: number) {
			offset += ms;
		},
		advance(ms: number) {
			const end = now + ms;
			for (;;) {
				const next = [...due].sort(([, a], [, b]) => a.at - b.at)[0];
				if (next === undefined || next[1].at > end) break;
				due.delete(next[0]);
				now = Math.max(now, next[1].at);
				next[1].run();
			}
			now = end;
		},
	};
}

const DONE: ActionOutcome = { ok: true, answer: { t: 'ack', cid: 'c1' } };
const refused = (code: string): ActionOutcome => ({ ok: false, why: 'refused', code });

const CATEGORIES = ['animal', 'color', 'country'];

function setUp() {
	const time = fakeTime();
	// Each save and each STOP! as it went out, and the room's answer to each save, in order.
	const saves: { round: number; answers: Readonly<Record<string, string>> }[] = [];
	const answers: ((outcome: ActionOutcome) => void)[] = [];
	const calls: { round: number; answers: Readonly<Record<string, string>> }[] = [];
	const sheet = createSheet({
		save: (round, sheetAnswers) => {
			saves.push({ round, answers: sheetAnswers });
			return new Promise((resolve) => answers.push(resolve));
		},
		basta: (round, sheetAnswers) => calls.push({ round, answers: sheetAnswers }),
		clock: time.clock,
		timers: time.timers,
	});
	/** The room answers the save that went out `which`-th, from 0. */
	const answer = async (which: number, outcome: ActionOutcome) => {
		answers[which]?.(outcome);
		await new Promise((resolve) => setTimeout(resolve, 0));
	};
	/** Round 2, open and live, with a minute to write and nothing saved. */
	const round = (change: Partial<SheetRound> = {}): SheetRound => ({
		round: 2,
		categories: CATEGORIES,
		open: true,
		writeEndsAt: time.now() + 60_000,
		live: true,
		saved: {},
		...change,
	});
	return { time, sheet, saves, calls, answer, round };
}

/** A sheet with every category, as it goes out. */
const sheetOf = (answers: Readonly<Record<string, string>>) => ({
	animal: '',
	color: '',
	country: '',
	...answers,
});

describe('createSheet', () => {
	it('fills the fields with what the server has as the round comes, sending nothing for it', () => {
		const { time, sheet, saves, round } = setUp();
		sheet.see(round({ saved: { animal: 'Moose' } }));
		expect(sheet.state).toEqual({
			round: 2,
			texts: { animal: 'Moose', color: '', country: '' },
			locked: false,
			delivery: null,
		});
		time.advance(SAVE_PAUSE_MS * 2);
		expect(saves).toEqual([]);
	});

	it('sends the whole sheet once the player stops typing for a moment, never at each key', () => {
		const { time, sheet, saves, round } = setUp();
		sheet.see(round());
		sheet.type('animal', 'M');
		time.advance(SAVE_PAUSE_MS - 100);
		sheet.type('animal', 'Mo');
		time.advance(SAVE_PAUSE_MS - 100);
		sheet.type('animal', 'Moose ');
		time.advance(SAVE_PAUSE_MS - 1);
		expect(saves).toEqual([]);
		time.advance(1);
		expect(saves).toEqual([{ round: 2, answers: sheetOf({ animal: 'Moose' }) }]);
		expect(sheet.state.texts.animal).toBe('Moose ');
	});

	it('sends nothing for a sheet that’s back to what last went out', () => {
		const { time, sheet, saves, round } = setUp();
		sheet.see(round());
		sheet.type('color', 'Mauve');
		time.advance(SAVE_PAUSE_MS);
		sheet.type('color', 'Mauv');
		sheet.type('color', 'Mauve');
		time.advance(SAVE_PAUSE_MS);
		expect(saves).toHaveLength(1);
	});

	it('sends at once as a field loses the focus, only once it changed', () => {
		const { time, sheet, saves, round } = setUp();
		sheet.see(round());
		sheet.leave();
		expect(saves).toEqual([]);
		sheet.type('country', 'Peru');
		sheet.leave();
		expect(saves).toEqual([{ round: 2, answers: sheetOf({ country: 'Peru' }) }]);
		time.advance(SAVE_PAUSE_MS);
		sheet.leave();
		expect(saves).toHaveLength(1);
	});

	it('calls STOP! with the whole sheet, once the save it was waiting to send went', () => {
		const { time, sheet, saves, calls, round } = setUp();
		sheet.see(round());
		sheet.type('animal', 'Moose');
		sheet.type('color', 'Mauve');
		sheet.type('country', 'Mexico');
		sheet.basta();
		expect(calls).toEqual([
			{ round: 2, answers: { animal: 'Moose', color: 'Mauve', country: 'Mexico' } },
		]);
		// Refused, STOP! saves nothing: the server has the sheet all the same, and once.
		time.advance(SAVE_PAUSE_MS);
		sheet.leave();
		expect(saves).toEqual(calls);
	});

	it('calls STOP! alone where the server already has the sheet', () => {
		const { sheet, saves, calls, round } = setUp();
		sheet.see(round());
		sheet.type('animal', 'Moose');
		sheet.leave();
		sheet.basta();
		expect(calls).toHaveLength(1);
		expect(saves).toHaveLength(1);
	});

	it('locks as someone calls STOP!, and sends the whole sheet once more, once', () => {
		const { time, sheet, saves, round } = setUp();
		sheet.see(round());
		sheet.type('animal', 'Moose');
		sheet.see(round({ open: false }));
		expect(sheet.state.locked).toBe(true);
		expect(sheet.state.delivery).toBe('sending');
		expect(saves).toEqual([{ round: 2, answers: sheetOf({ animal: 'Moose' }) }]);
		sheet.type('color', 'Mauve');
		sheet.leave();
		sheet.basta();
		sheet.see(round({ open: false }));
		time.advance(SAVE_PAUSE_MS * 2);
		expect(sheet.state.texts.color).toBe('');
		expect(saves).toHaveLength(1);
	});

	it('locks as the writing’s time runs out on the server’s clock, before the server says so', () => {
		const { time, sheet, saves, round } = setUp();
		sheet.see(round({ writeEndsAt: time.now() + 10_000 }));
		sheet.type('animal', 'Moose');
		time.advance(9_999);
		expect(sheet.state.locked).toBe(false);
		expect(saves).toHaveLength(1);
		sheet.type('color', 'Mauve');
		time.advance(1);
		expect(sheet.state.locked).toBe(true);
		expect(saves).toEqual([
			{ round: 2, answers: sheetOf({ animal: 'Moose' }) },
			{ round: 2, answers: sheetOf({ animal: 'Moose', color: 'Mauve' }) },
		]);
	});

	it('locks as the server’s time runs out, where the clock’s estimate of it moved forward since', () => {
		const { time, sheet, saves, round } = setUp();
		sheet.see(round({ writeEndsAt: time.now() + 10_000 }));
		time.advance(1_000);
		// The pings say the server is 4 s ahead of what the clock took it for: its time runs out 4 s sooner.
		time.correct(4_000);
		time.advance(4_999);
		expect(sheet.state.locked).toBe(false);
		time.advance(1);
		expect(sheet.state.locked).toBe(true);
		expect(saves).toHaveLength(1);
	});

	it('never locks before the server’s time runs out, where the clock’s estimate of it moved back', () => {
		const { time, sheet, saves, round } = setUp();
		sheet.see(round({ writeEndsAt: time.now() + 10_000 }));
		time.advance(1_000);
		time.correct(-4_000);
		time.advance(12_999);
		expect(sheet.state.locked).toBe(false);
		expect(saves).toEqual([]);
		time.advance(1);
		expect(sheet.state.locked).toBe(true);
	});

	it('locks at once on a round whose time already ran out', () => {
		const { time, sheet, saves, round } = setUp();
		sheet.see(round({ writeEndsAt: time.now() - 1, saved: { animal: 'Moose' } }));
		expect(sheet.state.locked).toBe(true);
		expect(saves).toEqual([{ round: 2, answers: sheetOf({ animal: 'Moose' }) }]);
	});

	describe('the last save', () => {
		const locked = () => {
			const set = setUp();
			set.sheet.see(set.round());
			set.sheet.type('animal', 'Moose');
			set.sheet.see(set.round({ open: false }));
			return set;
		};

		it('says it was sent', async () => {
			const { sheet, answer } = locked();
			await answer(0, DONE);
			expect(sheet.state.delivery).toBe('sent');
		});

		it.each(['too_late', 'stale'])('says it came too late (%s)', async (code) => {
			const { sheet, answer } = locked();
			await answer(0, refused(code));
			expect(sheet.state.delivery).toBe('late');
		});

		it('says one that got no answer may not have gone through, and sends it again as it was', async () => {
			const { sheet, saves, answer } = locked();
			const again: string[] = [];
			await answer(0, {
				ok: false,
				why: 'timed_out',
				retry: () => {
					again.push('same id');
					return Promise.resolve(DONE);
				},
			});
			expect(sheet.state.delivery).toBe('unsure');
			sheet.retry();
			expect(sheet.state.delivery).toBe('sending');
			expect(again).toEqual(['same id']);
			expect(saves).toHaveLength(1);
			await new Promise((resolve) => setTimeout(resolve, 0));
			expect(sheet.state.delivery).toBe('sent');
		});

		it('says one refused for another reason may not have gone through, and sends it anew', async () => {
			const { sheet, saves, answer } = locked();
			await answer(0, refused('rate_limited'));
			expect(sheet.state.delivery).toBe('unsure');
			sheet.retry();
			expect(saves).toEqual([
				{ round: 2, answers: sheetOf({ animal: 'Moose' }) },
				{ round: 2, answers: sheetOf({ animal: 'Moose' }) },
			]);
			await answer(1, DONE);
			expect(sheet.state.delivery).toBe('sent');
		});

		it('tries nothing again once it went through', async () => {
			const { sheet, saves, answer } = locked();
			await answer(0, DONE);
			sheet.retry();
			expect(saves).toHaveLength(1);
		});
	});

	it('sends nothing while the room opens again, and back, sends what the player typed', () => {
		const { time, sheet, saves, calls, round } = setUp();
		sheet.see(round());
		sheet.see(round({ live: false }));
		sheet.type('animal', 'Moose');
		time.advance(SAVE_PAUSE_MS);
		sheet.leave();
		sheet.basta();
		expect(saves).toEqual([]);
		expect(calls).toEqual([]);
		expect(sheet.state.texts.animal).toBe('Moose');
		sheet.see(round());
		expect(saves).toEqual([{ round: 2, answers: sheetOf({ animal: 'Moose' }) }]);
	});

	it('holds the last save while the room opens again, and sends it back', () => {
		const { sheet, saves, round } = setUp();
		sheet.see(round());
		sheet.type('animal', 'Moose');
		sheet.see(round({ live: false, open: false }));
		expect(sheet.state.locked).toBe(true);
		expect(sheet.state.delivery).toBe('sending');
		expect(saves).toEqual([]);
		sheet.see(round({ open: false }));
		expect(saves).toEqual([{ round: 2, answers: sheetOf({ animal: 'Moose' }) }]);
	});

	it('sends the last save again as the room comes back, where it may have been lost', async () => {
		const { sheet, saves, answer, round } = setUp();
		sheet.see(round({ open: false, saved: { animal: 'Moose' } }));
		await answer(0, { ok: false, why: 'offline', retry: () => Promise.resolve(DONE) });
		sheet.see(round({ open: false, live: false }));
		sheet.see(round({ open: false }));
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(sheet.state.delivery).toBe('sent');
		expect(saves).toHaveLength(1);
	});

	it('back, sends nothing where the server already has the whole sheet', async () => {
		const { sheet, saves, answer, round } = setUp();
		sheet.see(round());
		sheet.type('animal', 'Moose');
		sheet.leave();
		sheet.see(round({ live: false }));
		await answer(0, { ok: false, why: 'offline', retry: () => Promise.resolve(DONE) });
		sheet.see(round({ saved: { animal: 'Moose' } }));
		expect(saves).toHaveLength(1);
	});

	it('back, sends again a draft that never got its answer', async () => {
		const { sheet, saves, answer, round } = setUp();
		sheet.see(round());
		sheet.type('animal', 'Moose');
		sheet.leave();
		sheet.see(round({ live: false }));
		await answer(0, { ok: false, why: 'offline', retry: () => Promise.resolve(DONE) });
		sheet.see(round());
		expect(saves).toEqual([
			{ round: 2, answers: sheetOf({ animal: 'Moose' }) },
			{ round: 2, answers: sheetOf({ animal: 'Moose' }) },
		]);
	});

	it('refills only the empty fields the player never typed in, never over what they have', () => {
		const { sheet, round } = setUp();
		sheet.see(round());
		sheet.type('animal', 'Mono');
		sheet.type('color', 'Mauve');
		sheet.type('color', '');
		sheet.see(round({ live: false }));
		sheet.see(round({ saved: { animal: 'Moose', color: 'Magenta', country: 'Peru' } }));
		expect(sheet.state.texts).toEqual({ animal: 'Mono', color: '', country: 'Peru' });
	});

	it('takes what the server has as what it last took, as the room comes back', () => {
		const { sheet, saves, round } = setUp();
		sheet.see(round());
		sheet.see(round({ live: false }));
		sheet.see(round({ saved: { country: 'Peru' } }));
		expect(sheet.state.texts.country).toBe('Peru');
		expect(saves).toEqual([]);
	});

	it('starts over with each round, from what the server has of it', () => {
		const { time, sheet, saves, round } = setUp();
		sheet.see(round());
		sheet.type('animal', 'Moose');
		sheet.see(round({ open: false }));
		sheet.see(round({ round: 3, saved: { color: 'Pink' } }));
		expect(sheet.state).toEqual({
			round: 3,
			texts: { animal: '', color: 'Pink', country: '' },
			locked: false,
			delivery: null,
		});
		sheet.type('animal', 'Panda');
		time.advance(SAVE_PAUSE_MS);
		expect(saves.at(-1)).toEqual({
			round: 3,
			answers: sheetOf({ animal: 'Panda', color: 'Pink' }),
		});
	});

	describe('where the device kept the sheet, as in the audience', () => {
		it('fills the fields with it as the round comes, and sends it once, as the server may lack some', () => {
			const { time, sheet, saves, round } = setUp();
			sheet.see(round({ saved: null, kept: { animal: 'Moose', color: 'Mauve' } }));
			expect(sheet.state.texts).toEqual({ animal: 'Moose', color: 'Mauve', country: '' });
			expect(saves).toEqual([{ round: 2, answers: sheetOf({ animal: 'Moose', color: 'Mauve' }) }]);
			time.advance(SAVE_PAUSE_MS * 2);
			expect(saves).toHaveLength(1);
		});

		it('sends nothing for a sheet kept empty, or none', () => {
			const { time, sheet, saves, round } = setUp();
			sheet.see(round({ saved: null, kept: { animal: '' } }));
			sheet.see(round({ saved: null, kept: null }));
			time.advance(SAVE_PAUSE_MS * 2);
			expect(saves).toEqual([]);
		});

		it('sends it as the room comes back, where it opened again as the round came', () => {
			const { sheet, saves, round } = setUp();
			sheet.see(round({ saved: null, kept: { animal: 'Moose' }, live: false }));
			expect(saves).toEqual([]);
			sheet.see(round({ saved: null, kept: { animal: 'Moose' } }));
			expect(saves).toEqual([{ round: 2, answers: sheetOf({ animal: 'Moose' }) }]);
		});

		it('takes what the server has first, where it says', () => {
			const { sheet, saves, round } = setUp();
			sheet.see(round({ saved: { animal: 'Mule' }, kept: { animal: 'Moose', color: 'Mauve' } }));
			expect(sheet.state.texts).toEqual({ animal: 'Mule', color: '', country: '' });
			expect(saves).toEqual([]);
		});

		it('is read only as the round comes, never over what the player types after', () => {
			const { sheet, round } = setUp();
			sheet.see(round({ saved: null, kept: { animal: 'Moose' } }));
			sheet.type('animal', '');
			sheet.see(round({ saved: null, kept: { animal: 'Moose', color: 'Mauve' } }));
			expect(sheet.state.texts).toEqual({ animal: '', color: '', country: '' });
		});

		it('locks on a round whose time already ran out, and sends it as its last save', () => {
			const { sheet, saves, round } = setUp();
			sheet.see(round({ saved: null, kept: { animal: 'Moose' }, open: false }));
			expect(sheet.state.locked).toBe(true);
			expect(saves).toEqual([{ round: 2, answers: sheetOf({ animal: 'Moose' }) }]);
		});
	});

	it('says nothing of an earlier round’s last save', async () => {
		const { sheet, answer, round } = setUp();
		sheet.see(round({ open: false }));
		sheet.see(round({ round: 3 }));
		await answer(0, DONE);
		expect(sheet.state.delivery).toBeNull();
	});

	it('tells its subscribers of every change', () => {
		const { sheet, round } = setUp();
		const seen: string[] = [];
		const stop = sheet.subscribe((state) => seen.push(state.texts.animal ?? '-'));
		sheet.see(round());
		sheet.type('animal', 'M');
		stop();
		sheet.type('animal', 'Mo');
		expect(seen).toEqual(['-', '', 'M']);
	});

	it('stops its timers as the screen goes', () => {
		const { time, sheet, saves, round } = setUp();
		sheet.see(round());
		sheet.type('animal', 'Moose');
		sheet.stop();
		expect(time.pending()).toBe(0);
		time.advance(120_000);
		expect(saves).toEqual([]);
	});
});
