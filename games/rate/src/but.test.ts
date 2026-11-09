import type { ActionOutcome, Timers } from '@partydita/game-kit';
import { RATE_DRAFT } from '@partydita/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createBut, type ButRound } from './but';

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
const OFFLINE: ActionOutcome = {
	ok: false,
	why: 'offline',
	retry: () => Promise.resolve(DONE),
};

const PAUSE = RATE_DRAFT.pauseMs;

/** Lets the room's answers settle. */
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

function setUp() {
	const time = fakeTime();
	// What went out, in order: each draft, each write and each ask for an idea, with the round.
	const sent: { kind: 'draft' | 'write' | 'idea'; round: number; text?: string }[] = [];
	// The room's answer to each, in the same order.
	const answers: ((outcome: ActionOutcome | null) => void)[] = [];
	const out = <Outcome>(entry: (typeof sent)[number]): Promise<Outcome> => {
		sent.push(entry);
		return new Promise((resolve) =>
			answers.push(resolve as (outcome: ActionOutcome | null) => void),
		);
	};
	const but = createBut({
		draft: (round, text) => out<ActionOutcome>({ kind: 'draft', round, text }),
		write: (round, text) => out<ActionOutcome | null>({ kind: 'write', round, text }),
		idea: (round) => out<ActionOutcome | null>({ kind: 'idea', round }),
		clock: time.clock,
		timers: time.timers,
	});
	/** The room answers what went out `which`-th, from 0. */
	const answer = async (which: number, outcome: ActionOutcome | null) => {
		answers[which]?.(outcome);
		await settled();
	};
	/** Round 2, live, with a minute to write, for one dealt a number who sent no but yet. */
	const round = (change: Partial<ButRound> = {}): ButRound => ({
		round: 2,
		writeEndsAt: time.now() + 60_000,
		live: true,
		writes: true,
		held: null,
		...change,
	});
	const of = (kind: (typeof sent)[number]['kind']) => sent.filter((each) => each.kind === kind);
	return { time, but, sent, of, answer, round };
}

describe('createBut', () => {
	describe('the drafts', () => {
		it('sends what the field holds once the player stops typing for the contract’s pause, never at each key', () => {
			const { time, but, sent, round } = setUp();
			but.see(round());
			but.type('s');
			time.advance(PAUSE - 100);
			but.type('sn');
			time.advance(PAUSE - 100);
			but.type('snores ');
			time.advance(PAUSE - 1);
			expect(sent).toEqual([]);
			time.advance(1);
			// As typed, untrimmed: it's the field the server keeps.
			expect(sent).toEqual([{ kind: 'draft', round: 2, text: 'snores ' }]);
			expect(but.state.text).toBe('snores ');
		});

		it('sends an emptied field too, so that an old draft never plays', () => {
			const { time, but, of, round } = setUp();
			but.see(round());
			but.type('snores');
			time.advance(PAUSE);
			but.type('');
			time.advance(PAUSE);
			expect(of('draft').map(({ text }) => text)).toEqual(['snores', '']);
		});

		it('sends nothing for a field back to what the room already has', async () => {
			const { time, but, of, answer, round } = setUp();
			but.see(round());
			but.type('snores');
			time.advance(PAUSE);
			await answer(0, DONE);
			but.type('snore');
			but.type('snores');
			time.advance(PAUSE);
			expect(of('draft')).toHaveLength(1);
		});

		it('sends nothing for an empty field on a round that started with nothing', () => {
			const { time, but, sent, round } = setUp();
			but.see(round());
			but.type('x');
			but.type('');
			time.advance(PAUSE);
			expect(sent).toEqual([]);
		});

		it('sends none of the but the room took from the player, as written or as it keeps it', async () => {
			const { time, but, of, answer, round } = setUp();
			but.see(round());
			but.type('but snores');
			but.send();
			await answer(0, DONE);
			but.see(round({ held: 'snores' }));
			time.advance(PAUSE);
			expect(of('draft')).toEqual([]);
			but.type('snores');
			time.advance(PAUSE);
			expect(of('draft')).toEqual([]);
		});

		it('sends nothing for one who doesn’t write this round', () => {
			const { time, but, sent, round } = setUp();
			but.see(round({ writes: false }));
			but.type('snores');
			time.advance(PAUSE * 2);
			expect(sent).toEqual([]);
		});
	});

	describe('as the room opens again', () => {
		it('sends nothing while it opens again, and what was typed meanwhile once it’s back', () => {
			const { time, but, of, round } = setUp();
			const live = round();
			but.see(live);
			but.see({ ...live, live: false });
			but.type('snores');
			time.advance(PAUSE * 3);
			expect(of('draft')).toEqual([]);
			but.see(live);
			expect(of('draft')).toEqual([{ kind: 'draft', round: 2, text: 'snores' }]);
		});

		it('sends a draft that may not have reached the room again once it’s back', async () => {
			const { time, but, of, answer, round } = setUp();
			const live = round();
			but.see(live);
			but.type('snores');
			time.advance(PAUSE);
			but.see({ ...live, live: false });
			await answer(0, OFFLINE);
			but.see(live);
			expect(of('draft').map(({ text }) => text)).toEqual(['snores', 'snores']);
		});

		it('sends none the room took before it dropped', async () => {
			const { time, but, of, answer, round } = setUp();
			const live = round();
			but.see(live);
			but.type('snores');
			time.advance(PAUSE);
			await answer(0, DONE);
			but.see({ ...live, live: false });
			but.see(live);
			time.advance(PAUSE);
			expect(of('draft')).toHaveLength(1);
		});

		it('sends a draft that didn’t go through with the next change', async () => {
			const { time, but, of, answer, round } = setUp();
			but.see(round());
			but.type('snores');
			time.advance(PAUSE);
			await answer(0, refused('rate_limited'));
			but.type('snores!');
			but.type('snores');
			time.advance(PAUSE);
			expect(of('draft').map(({ text }) => text)).toEqual(['snores', 'snores']);
		});

		it('writes nothing while it opens again', () => {
			const { but, sent, round } = setUp();
			but.see(round({ live: false }));
			but.type('snores');
			but.send();
			but.idea();
			expect(sent).toEqual([]);
		});
	});

	describe('Send', () => {
		it('writes what the field holds, trimmed, and keeps what the room took', async () => {
			const { but, of, answer, round } = setUp();
			but.see(round());
			but.type('  snores like a tractor ');
			but.send();
			expect(of('write')).toEqual([{ kind: 'write', round: 2, text: 'snores like a tractor' }]);
			expect(but.state.wrote).toEqual({ text: 'snores like a tractor', byItself: false });
			expect(but.state.taken).toBeNull();
			await answer(0, DONE);
			expect(but.state.taken).toBe('snores like a tractor');
		});

		it('writes nothing for an empty field', () => {
			const { but, sent, round } = setUp();
			but.see(round());
			but.type('   ');
			but.send();
			expect(sent).toEqual([]);
		});

		it('keeps none the room refused, or didn’t answer', async () => {
			const { but, answer, round } = setUp();
			but.see(round());
			but.type('snores 24/7');
			but.send();
			await answer(0, refused('no_numbers'));
			expect(but.state.taken).toBeNull();
			but.type('snores');
			but.send();
			await answer(1, OFFLINE);
			expect(but.state.taken).toBeNull();
		});

		it('keeps only the latest write’s, whatever order the room answers in', async () => {
			const { but, answer, round } = setUp();
			but.see(round());
			but.type('snores');
			but.send();
			but.type('snores loudly');
			but.send();
			await answer(1, DONE);
			await answer(0, DONE);
			expect(but.state.taken).toBe('snores loudly');
		});
	});

	describe('as the writing’s time runs out', () => {
		it('writes what the field holds, by itself, as the server’s time runs out', () => {
			const { time, but, of, round } = setUp();
			but.see(round({ writeEndsAt: time.now() + 10_000 }));
			but.type('claps when the plane lands');
			time.advance(9_999);
			expect(of('write')).toEqual([]);
			time.advance(1);
			expect(of('write')).toEqual([
				{ kind: 'write', round: 2, text: 'claps when the plane lands' },
			]);
			expect(but.state.wrote).toEqual({ text: 'claps when the plane lands', byItself: true });
			// Once.
			time.advance(10_000);
			expect(of('write')).toHaveLength(1);
		});

		it('writes as the server’s time runs out, where the clock’s estimate of it moved forward since', () => {
			const { time, but, of, round } = setUp();
			but.see(round({ writeEndsAt: time.now() + 10_000 }));
			but.type('claps');
			time.advance(1_000);
			// The pings say the server is 4 s ahead of what the clock took it for: its time runs out 4 s sooner.
			time.correct(4_000);
			time.advance(4_999);
			expect(of('write')).toEqual([]);
			time.advance(1);
			expect(of('write')).toHaveLength(1);
		});

		it('never writes before the server’s time runs out, where the clock’s estimate of it moved back', () => {
			const { time, but, of, round } = setUp();
			but.see(round({ writeEndsAt: time.now() + 10_000 }));
			but.type('claps');
			time.advance(1_000);
			time.correct(-4_000);
			time.advance(12_999);
			expect(of('write')).toEqual([]);
			time.advance(1);
			expect(of('write')).toHaveLength(1);
		});

		it('writes nothing where the field holds nothing, or what the room took', async () => {
			const empty = setUp();
			empty.but.see(empty.round({ writeEndsAt: empty.time.now() + 10_000 }));
			empty.but.type('  ');
			empty.time.advance(10_000);
			expect(empty.of('write')).toEqual([]);

			const taken = setUp();
			taken.but.see(taken.round({ writeEndsAt: taken.time.now() + 10_000 }));
			taken.but.type('but snores ');
			taken.but.send();
			await taken.answer(0, DONE);
			taken.time.advance(10_000);
			expect(taken.of('write')).toHaveLength(1);

			// As the room keeps it, as after a reload.
			const held = setUp();
			held.but.see(held.round({ writeEndsAt: held.time.now() + 10_000, held: 'snores' }));
			held.time.advance(10_000);
			expect(held.of('write')).toEqual([]);
		});

		it('writes what changed since the player sent their but', async () => {
			const { time, but, of, answer, round } = setUp();
			but.see(round({ writeEndsAt: time.now() + 10_000 }));
			but.type('snores');
			but.send();
			await answer(0, DONE);
			but.type('snores like a tractor');
			time.advance(10_000);
			expect(of('write').map(({ text }) => text)).toEqual(['snores', 'snores like a tractor']);
		});

		it('writes once the room is back, where it ran out while the room opened again', () => {
			const { time, but, of, round } = setUp();
			const live = round({ writeEndsAt: time.now() + 10_000 });
			but.see(live);
			but.type('claps');
			but.see({ ...live, live: false });
			time.advance(10_500);
			expect(of('write')).toEqual([]);
			but.see(live);
			expect(of('write')).toEqual([{ kind: 'write', round: 2, text: 'claps' }]);
		});

		it('writes nothing for one who doesn’t write this round', () => {
			const { time, but, sent, round } = setUp();
			but.see(round({ writeEndsAt: time.now() + 10_000, writes: false }));
			but.type('claps');
			time.advance(10_000);
			expect(sent).toEqual([]);
		});

		it('stops with the screen', () => {
			const { time, but, sent, round } = setUp();
			but.see(round({ writeEndsAt: time.now() + 10_000 }));
			but.type('claps');
			but.stop();
			expect(time.pending()).toBe(0);
			time.advance(20_000);
			expect(sent).toEqual([]);
		});
	});

	describe('what the room holds', () => {
		it('fills the field with the player’s but as the round comes, sending nothing for it', () => {
			const { time, but, sent, round } = setUp();
			but.see(round({ held: 'snores' }));
			expect(but.state).toMatchObject({ round: 2, text: 'snores', taken: null, wrote: null });
			time.advance(PAUSE * 2);
			expect(sent).toEqual([]);
		});

		it('comes back into a field left empty and never typed in', () => {
			const { but, round } = setUp();
			but.see(round());
			but.see(round({ live: false }));
			but.see(round({ held: 'snores' }));
			expect(but.state.text).toBe('snores');
		});

		it('never comes over what the player typed, nor into a field they emptied', () => {
			const typed = setUp();
			typed.but.see(typed.round());
			typed.but.type('claps');
			typed.but.see(typed.round({ held: 'snores' }));
			expect(typed.but.state.text).toBe('claps');

			const emptied = setUp();
			emptied.but.see(emptied.round());
			emptied.but.type('claps');
			emptied.but.type('');
			emptied.but.see(emptied.round({ held: 'snores' }));
			expect(emptied.but.state.text).toBe('');
		});

		it('starts the field over with another round', () => {
			const { but, round } = setUp();
			but.see(round());
			but.type('claps');
			but.see(round({ round: 3 }));
			expect(but.state).toEqual({ round: 3, text: '', taken: null, wrote: null, asking: false });
			but.see(round({ round: 3, held: 'snores' }));
			expect(but.state.text).toBe('snores');
		});
	});

	describe('an idea', () => {
		it('goes into the field as if typed, its draft after the pause', () => {
			const { time, but, of, round } = setUp();
			but.see(round());
			but.type('always replies to emails at 3 a.m.');
			time.advance(PAUSE);
			expect(of('draft').map(({ text }) => text)).toEqual(['always replies to emails at 3 a.m.']);
		});

		it('is asked for once while its ask is on its way, however many presses', async () => {
			const { but, of, answer, round } = setUp();
			but.see(round());
			but.idea();
			but.idea();
			expect(of('idea')).toEqual([{ kind: 'idea', round: 2 }]);
			expect(but.state.asking).toBe(true);
			await answer(0, DONE);
			expect(but.state.asking).toBe(false);
			but.idea();
			expect(of('idea')).toHaveLength(2);
		});

		it('may be asked for again once the ask failed, or nothing went', async () => {
			const { but, of, answer, round } = setUp();
			but.see(round());
			but.idea();
			await answer(0, refused('no_ideas_left'));
			but.idea();
			await answer(1, null);
			expect(but.state.asking).toBe(false);
			but.idea();
			expect(of('idea')).toHaveLength(3);
		});

		it('is asked for by none who doesn’t write this round', () => {
			const { but, sent, round } = setUp();
			but.see(round({ writes: false }));
			but.idea();
			expect(sent).toEqual([]);
		});
	});

	describe('privacy', () => {
		afterEach(() => {
			vi.restoreAllMocks();
		});

		it('logs nothing the field holds, whatever goes and however the room answers', async () => {
			const logs = (['debug', 'info', 'log', 'warn', 'error'] as const).map((method) =>
				vi.spyOn(console, method),
			);
			const { time, but, answer, round } = setUp();
			const live = round({ writeEndsAt: time.now() + 10_000 });
			but.see(live);
			but.type('snores like a tractor');
			time.advance(PAUSE);
			await answer(0, OFFLINE);
			but.send();
			await answer(1, refused('blocked_word'));
			but.see({ ...live, live: false });
			but.see({ ...live, held: 'snores' });
			but.idea();
			await answer(3, refused('no_ideas_left'));
			time.advance(10_000);
			await answer(4, refused('too_late'));
			but.stop();
			for (const log of logs) expect(log).not.toHaveBeenCalled();
		});
	});
});
