import type { ActionOutcome } from '@partydita/game-kit';
import { DOODLE_DRAFT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { fakeTime } from './testTime';
import { createWork, type WorkTurn } from './work';

const OK: ActionOutcome = { ok: true, answer: { t: 'ack', cid: 'c1' } };
const OFFLINE: ActionOutcome = { ok: false, why: 'offline', retry: () => Promise.resolve(OK) };
const PAUSE = DOODLE_DRAFT.pauseMs;

/** Lets the room's answers settle. */
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

function setUp(answer: ActionOutcome = OK) {
	const time = fakeTime();
	const sent: { kind: 'draft' | 'done'; turn: number; wire: string }[] = [];
	const work = createWork({
		draft: (turn, wire) => {
			sent.push({ kind: 'draft', turn, wire });
			return Promise.resolve(answer);
		},
		done: (turn, wire) => {
			sent.push({ kind: 'done', turn, wire });
			return Promise.resolve(answer);
		},
		clock: time.clock,
		timers: time.timers,
	});
	const turn = (change: Partial<WorkTurn> = {}): WorkTurn => ({
		turn: 1,
		endsAt: time.now() + 60_000,
		live: true,
		works: true,
		...change,
	});
	return { time, sent, work, turn };
}

describe('the work in a turn', () => {
	it('drafts what’s on screen once it stays the same for the pause', () => {
		const { time, sent, work, turn } = setUp();
		work.see(turn());
		work.change('un gato');
		time.advance(PAUSE - 1);
		work.change('un gato con botas');
		time.advance(PAUSE - 1);
		expect(sent).toEqual([]);
		time.advance(1);
		expect(sent).toEqual([{ kind: 'draft', turn: 1, wire: 'un gato con botas' }]);
	});

	it('drafts nothing for one who doesn’t work this turn, nor while the room opens again', () => {
		const { time, sent, work, turn } = setUp();
		work.see(turn({ works: false }));
		work.change('nada');
		time.advance(PAUSE);
		expect(sent).toEqual([]);
		const live = setUp();
		live.work.see(live.turn({ live: false }));
		live.work.change('luego');
		live.time.advance(PAUSE);
		expect(live.sent).toEqual([]);
	});

	it('drafts again as the room comes back', () => {
		const { time, sent, work, turn } = setUp();
		const endsAt = time.now() + 60_000;
		work.see(turn({ endsAt }));
		work.change('un gato');
		time.advance(PAUSE);
		work.see(turn({ endsAt, live: false }));
		work.see(turn({ endsAt }));
		expect(sent.map(({ wire }) => wire)).toEqual(['un gato', 'un gato']);
	});

	it('delivers on "Listo", and says what the room took', async () => {
		const { sent, work, turn } = setUp();
		work.see(turn());
		work.change('un gato');
		work.deliver();
		expect(sent).toEqual([{ kind: 'done', turn: 1, wire: 'un gato' }]);
		await settled();
		expect(work.state.delivered).toBe('un gato');
	});

	it('takes nothing as delivered where the room didn’t answer', async () => {
		const { work, turn } = setUp(OFFLINE);
		work.see(turn());
		work.change('un gato');
		work.deliver();
		await settled();
		expect(work.state.delivered).toBeNull();
	});

	it('drafts what’s on screen as the time runs out, even after "Listo", and then holds it', () => {
		const { time, sent, work, turn } = setUp();
		work.see(turn({ endsAt: time.now() + 10_000 }));
		work.change('un gato');
		work.deliver();
		time.advance(10_000);
		expect(sent).toEqual([
			{ kind: 'done', turn: 1, wire: 'un gato' },
			{ kind: 'draft', turn: 1, wire: 'un gato' },
		]);
		expect(work.state.ended).toBe(true);
		work.change('otra cosa');
		expect(work.state.wire).toBe('un gato');
	});

	it('follows a clock brought forward, as most delivered', () => {
		const { time, sent, work, turn } = setUp();
		work.see(turn({ endsAt: time.now() + 60_000 }));
		work.change('un gato');
		time.advance(PAUSE);
		work.see(turn({ endsAt: time.now() + 2_000 }));
		time.advance(2_000);
		expect(sent.filter(({ kind }) => kind === 'draft')).toHaveLength(2);
	});

	it('sends nothing as the time runs out for one who made nothing on this screen', () => {
		const { time, sent, work, turn } = setUp();
		work.see(turn({ endsAt: time.now() + 1_000 }));
		time.advance(1_000);
		expect(sent).toEqual([]);
		expect(work.state.ended).toBe(true);
	});

	it('sends the last draft as the room comes back after the time ran out', () => {
		const { time, sent, work, turn } = setUp();
		const endsAt = time.now() + 1_000;
		work.see(turn({ endsAt }));
		work.change('un gato');
		work.see(turn({ endsAt, live: false }));
		time.advance(1_000);
		expect(sent).toEqual([]);
		work.see(turn({ endsAt }));
		expect(sent).toEqual([{ kind: 'draft', turn: 1, wire: 'un gato' }]);
	});

	it('starts over on another turn', () => {
		const { work, turn } = setUp();
		work.see(turn());
		work.change('un gato');
		work.see(turn({ turn: 2 }));
		expect(work.state).toEqual({ turn: 2, wire: '', delivered: null, ended: false });
	});
});
