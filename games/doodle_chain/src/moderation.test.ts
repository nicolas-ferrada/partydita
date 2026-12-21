import type { GameSeat } from '@partydita/game-kit';
import type { DoodleStep } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { goneOf, hideable, reportable, reportStands } from './moderation';

const seat = (id: string, bot = false): GameSeat => ({
	id,
	name: id,
	avatar: null,
	character: { body: 'pink', accessory: 'none', accent: 'pink' },
	bot,
	away: false,
});
const SEATS = new Map([seat('p-me'), seat('p-sol'), seat('@bot:1', true)].map((s) => [s.id, s]));
const seatOf = (id: string) => SEATS.get(id);

const drawing = (
	by: string | null,
	{
		blob = '0:1' as string | null,
		filled = false,
		hidden = false,
	}: { blob?: string | null; filled?: boolean; hidden?: boolean } = {},
): DoodleStep => ({ kind: 'drawing', by, filled, drawing: blob, hidden });
const text: DoodleStep = { kind: 'text', by: 'p-sol', filled: false, text: 'a cat', link: null };

const MEMBER = { you: 'p-me', inAudience: false };
const AUDIENCE = { you: '@publico', inAudience: true };

describe('a drawing’s report', () => {
	it('is a member’s, seated or watching, on another person’s drawing', () => {
		expect(reportable(drawing('p-sol'), MEMBER, seatOf)).toBe(true);
		// One who left, whose seat is gone, still counts as the person they were.
		expect(reportable(drawing('p-gone'), MEMBER, seatOf)).toBe(true);
	});

	it('is never the audience’s', () => {
		expect(reportable(drawing('p-sol'), AUDIENCE, seatOf)).toBe(false);
	});

	it('never takes the player’s own, a bot’s, the game’s, a filled, a blank or a hidden one', () => {
		expect(reportable(drawing('p-me'), MEMBER, seatOf)).toBe(false);
		expect(reportable(drawing('@bot:1'), MEMBER, seatOf)).toBe(false);
		expect(reportable(drawing(null), MEMBER, seatOf)).toBe(false);
		expect(reportable(drawing('p-sol', { blob: null, filled: true }), MEMBER, seatOf)).toBe(false);
		expect(reportable(drawing('p-sol', { blob: null }), MEMBER, seatOf)).toBe(false);
		expect(reportable(drawing('p-sol', { blob: null, hidden: true }), MEMBER, seatOf)).toBe(false);
	});

	it('never takes a text', () => {
		expect(reportable(text, MEMBER, seatOf)).toBe(false);
	});

	it('stands whatever the room answers, but a refusal for going too fast or nothing sent', () => {
		expect(reportStands({ ok: true, answer: { t: 'ack', cid: 'k3j9x0aa' } })).toBe(true);
		expect(reportStands({ ok: false, why: 'refused', code: 'bad_target' })).toBe(true);
		const retry = () => Promise.resolve({ ok: false, why: 'offline', retry } as const);
		expect(reportStands({ ok: false, why: 'timed_out', retry })).toBe(true);
		expect(reportStands({ ok: false, why: 'refused', code: 'rate_limited' })).toBe(false);
		expect(reportStands(null)).toBe(false);
	});
});

describe('the host’s hiding', () => {
	it('takes any drawing with a blob, a bot’s and the game’s too, for the host alone', () => {
		for (const by of ['p-sol', 'p-me', '@bot:1', null]) {
			expect(hideable(drawing(by), true), String(by)).toBe(true);
			expect(hideable(drawing(by), false), String(by)).toBe(false);
		}
	});

	it('never takes a text, a blank drawing or one already hidden', () => {
		expect(hideable(text, true)).toBe(false);
		expect(hideable(drawing('p-sol', { blob: null, filled: true }), true)).toBe(false);
		expect(hideable(drawing('p-sol', { blob: null, hidden: true }), true)).toBe(false);
	});
});

describe('what shows in a drawing’s place', () => {
	const reported = new Set(['0:1']);

	it('says the host hid it, for everyone', () => {
		expect(goneOf(drawing('p-sol', { blob: null, hidden: true }), new Set())).toBe('hidden');
		expect(goneOf(drawing('p-sol', { blob: null, hidden: true }), reported)).toBe('hidden');
	});

	it('says the player reported it, on their screen alone', () => {
		expect(goneOf(drawing('p-sol'), reported)).toBe('reported');
		expect(goneOf(drawing('p-sol'), new Set())).toBeNull();
		expect(goneOf(drawing('p-sol', { blob: '1:1' }), reported)).toBeNull();
	});

	it('is nothing for a text or a blank drawing', () => {
		expect(goneOf(text, reported)).toBeNull();
		expect(goneOf(drawing('p-sol', { blob: null, filled: true }), reported)).toBeNull();
	});
});
