import type { ActionOutcome } from '@partydita/core';
import type { Action, AckMessage } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	askFor,
	busyIn,
	choicesFor,
	createMemberMenu,
	refusalOf,
	type MenuStep,
} from './memberMenu';
import type { Member } from './roomMembers';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const BOT = '@bot:1';

function member(id: string, extra: Partial<Member> = {}): Member {
	return {
		id,
		name: id,
		avatar: null,
		host: false,
		away: false,
		watching: false,
		you: false,
		bot: false,
		level: null,
		live: false,
		team: false,
		...extra,
	};
}

const ACK: AckMessage = { t: 'ack', cid: 'cid-1' };
const DONE: ActionOutcome = { ok: true, answer: ACK };
const refused = (code: string): ActionOutcome => ({ ok: false, why: 'refused', code });

/**
 * A room that takes each action and answers it once the test says how it went, and the menu for
 * Sol, from Luna's screen.
 */
function setUp() {
	const sent: { readonly type: string; readonly payload: unknown }[] = [];
	const waiting: ((outcome: ActionOutcome) => void)[] = [];
	let closed = 0;
	const menu = createMemberMenu({
		member: SOL,
		act: (action: Action<string>) => {
			sent.push({ type: action.type, payload: action.payload });
			return new Promise((resolve) => waiting.push(resolve));
		},
		onDone: () => {
			closed += 1;
		},
	});
	const steps: MenuStep[] = [];
	menu.subscribe((step) => steps.push(step));
	return {
		menu,
		sent,
		steps,
		closed: () => closed,
		/** Answers the oldest action still waiting, and lets the menu take it in. */
		async answer(outcome: ActionOutcome) {
			const settle = waiting.shift();
			if (!settle) throw new Error('No action waits for an answer');
			settle(outcome);
			await new Promise((resolve) => setTimeout(resolve, 0));
		},
	};
}

describe('a member’s menu', () => {
	const host = member(LUNA, { you: true, host: true });
	const guest = member(LUNA, { you: true });

	it('offers the host making them host, removing them and blocking them, besides reporting them', () => {
		const sol = member(SOL);
		expect(choicesFor([host, sol], sol)).toEqual(['makeHost', 'remove', 'block', 'report']);
	});

	it('offers anyone else only reporting them, the host included', () => {
		const sol = member(SOL, { host: true });
		expect(choicesFor([guest, sol], sol)).toEqual(['report']);
	});

	it('offers anyone in a public room, which has no host, only reporting them', () => {
		const sol = member(SOL);
		expect(choicesFor([guest, sol], sol)).toEqual(['report']);
	});

	it('offers nothing for the player themselves, nor for a bot', () => {
		const bot = member(BOT, { bot: true });
		expect(choicesFor([host, bot], host)).toEqual([]);
		expect(choicesFor([host, bot], bot)).toEqual([]);
	});
});

describe('the host’s actions', () => {
	it.each([
		['makeHost', 'room.transfer_host', { to: SOL }],
		['remove', 'room.remove', { player: SOL }],
		['block', 'room.block', { player: SOL }],
	] as const)('%s asks first, and sends %s once confirmed', async (choice, type, payload) => {
		const { menu, sent, answer, closed } = setUp();
		menu.choose(choice);
		expect(menu.step).toEqual({ kind: 'confirm', action: choice, sending: false });
		expect(sent).toEqual([]);

		const confirmed = menu.confirm();
		expect(sent).toEqual([{ type, payload }]);
		expect(menu.busy).toBe(true);
		await answer(DONE);
		await confirmed;
		// Done: the panel shows what it did, and the menu closes.
		expect(menu.step).toEqual({ kind: 'done' });
		expect(closed()).toBe(1);
	});

	it('sends nothing more while one is on its way', async () => {
		const { menu, sent, answer } = setUp();
		menu.choose('remove');
		const confirmed = menu.confirm();
		void menu.confirm();
		menu.choose('block');
		expect(sent).toHaveLength(1);
		await answer(DONE);
		await confirmed;
	});

	it.each([
		['not_host', 'member.notHost'],
		['bad_target', 'member.gone'],
		['player_offline', 'member.offline'],
		['too_few_players', 'member.tooFew'],
		['public_room', 'member.publicRoom'],
		['rate_limited', 'failure.wait'],
		['in_game', 'failure.unexpected'],
	] as const)('refused with %s, says why: %s', async (code, text) => {
		const { menu, answer, closed } = setUp();
		menu.choose('makeHost');
		const confirmed = menu.confirm();
		await answer(refused(code));
		await confirmed;
		expect(menu.step).toEqual({ kind: 'refused', text });
		expect(closed()).toBe(0);
	});

	it('with no answer, sends it again with the same id on "Try again"', async () => {
		const { menu, answer, closed } = setUp();
		let retries = 0;
		menu.choose('block');
		const confirmed = menu.confirm();
		await answer({
			ok: false,
			why: 'timed_out',
			retry: () => {
				retries += 1;
				return Promise.resolve(DONE);
			},
		});
		await confirmed;
		expect(menu.step).toEqual({ kind: 'unanswered', sending: false });

		await menu.retry();
		expect(retries).toBe(1);
		expect(menu.step).toEqual({ kind: 'done' });
		expect(closed()).toBe(1);
	});
});

describe('a report', () => {
	it('asks why, sends the reason, and says it was sent', async () => {
		const { menu, sent, answer, closed } = setUp();
		menu.choose('report');
		expect(menu.step).toEqual({ kind: 'reasons' });
		expect(sent).toEqual([]);

		const reported = menu.report('behavior');
		expect(menu.step).toEqual({ kind: 'reasons', sending: 'behavior' });
		expect(sent).toEqual([{ type: 'room.report', payload: { player: SOL, reason: 'behavior' } }]);
		await answer(DONE);
		await reported;
		expect(menu.step).toEqual({ kind: 'reported' });
		// It stays open, to say so.
		expect(closed()).toBe(0);
	});

	it('repeated, says the same: the room ignores a repeat and answers it the same', async () => {
		for (const reason of ['name', 'name'] as const) {
			const { menu, sent, answer } = setUp();
			menu.choose('report');
			const reported = menu.report(reason);
			await answer(DONE);
			await reported;
			expect(sent).toEqual([{ type: 'room.report', payload: { player: SOL, reason } }]);
			expect(menu.step).toEqual({ kind: 'reported' });
		}
	});

	it('of someone no longer in the room says so', async () => {
		const { menu, answer } = setUp();
		menu.choose('report');
		const reported = menu.report('other');
		await answer(refused('bad_target'));
		await reported;
		expect(menu.step).toEqual({ kind: 'refused', text: 'member.gone' });
	});

	it('with no answer, says it was sent once it goes through again', async () => {
		const { menu, answer } = setUp();
		menu.choose('report');
		const reported = menu.report('avatar');
		await answer({ ok: false, why: 'offline', retry: () => Promise.resolve(DONE) });
		await reported;
		await menu.retry();
		expect(menu.step).toEqual({ kind: 'reported' });
	});
});

describe('what the host’s actions ask first', () => {
	const LOBBY = { game: null };
	const PLAYING = { game: { id: 'impostor', phase: 'clues', deadline: null, view: {} } };
	const sol = member(SOL);
	const watching = member(SOL, { watching: true });

	it('says, while a game runs with them seated, that their points still count', () => {
		expect(askFor('remove', PLAYING, sol)).toEqual({
			ask: 'member.removeAsk',
			means: 'member.removeMeansInGame',
		});
		expect(askFor('block', PLAYING, sol)).toEqual({
			ask: 'member.blockAsk',
			means: 'member.blockMeansInGame',
		});
	});

	it('asks as it always does in the lobby, and of one who only watches the game', () => {
		for (const [view, who] of [
			[LOBBY, sol],
			[PLAYING, watching],
		] as const) {
			expect(askFor('remove', view, who)).toEqual({
				ask: 'member.removeAsk',
				means: 'member.removeMeans',
			});
			expect(askFor('block', view, who)).toEqual({
				ask: 'member.blockAsk',
				means: 'member.blockMeans',
			});
		}
	});

	it('asks the same of handing them the host’s role, mid-game or not', () => {
		const makeHost = { ask: 'member.makeHostAsk', means: 'member.makeHostMeans' };
		expect(askFor('makeHost', LOBBY, sol)).toEqual(makeHost);
		expect(askFor('makeHost', PLAYING, sol)).toEqual(makeHost);
	});
});

describe('going back to the choices', () => {
	it('closes a question unanswered, sending nothing', () => {
		const { menu, sent } = setUp();
		menu.choose('remove');
		menu.back();
		expect(menu.step).toEqual({ kind: 'choices' });
		menu.choose('report');
		menu.back();
		expect(menu.step).toEqual({ kind: 'choices' });
		expect(sent).toEqual([]);
	});

	it('comes from what an action came to: sent, refused, or with no answer', async () => {
		const { menu, answer } = setUp();
		menu.choose('report');
		const reported = menu.report('name');
		await answer(DONE);
		await reported;
		menu.back();
		expect(menu.step).toEqual({ kind: 'choices' });

		menu.choose('makeHost');
		const refusedOnce = menu.confirm();
		await answer(refused('not_host'));
		await refusedOnce;
		menu.back();
		expect(menu.step).toEqual({ kind: 'choices' });

		let retries = 0;
		menu.choose('block');
		const unanswered = menu.confirm();
		await answer({
			ok: false,
			why: 'timed_out',
			retry: () => {
				retries += 1;
				return Promise.resolve(DONE);
			},
		});
		await unanswered;
		menu.back();
		expect(menu.step).toEqual({ kind: 'choices' });
		// What got no answer is no longer sent again.
		await menu.retry();
		expect(retries).toBe(0);
	});

	it('waits while an action is on its way, and does nothing once the host’s is done', async () => {
		const { menu, answer, closed } = setUp();
		menu.choose('remove');
		const confirmed = menu.confirm();
		menu.back();
		expect(menu.step).toEqual({ kind: 'confirm', action: 'remove', sending: true });
		await answer(DONE);
		await confirmed;
		menu.back();
		expect(menu.step).toEqual({ kind: 'done' });
		expect(closed()).toBe(1);
	});
});

describe('what’s on its way', () => {
	it('is the confirmed action, the report or the retry being sent', () => {
		expect(busyIn({ kind: 'choices' })).toBe(false);
		expect(busyIn({ kind: 'confirm', action: 'remove', sending: false })).toBe(false);
		expect(busyIn({ kind: 'confirm', action: 'remove', sending: true })).toBe(true);
		expect(busyIn({ kind: 'reasons' })).toBe(false);
		expect(busyIn({ kind: 'reasons', sending: 'name' })).toBe(true);
		expect(busyIn({ kind: 'unanswered', sending: true })).toBe(true);
		expect(busyIn({ kind: 'reported' })).toBe(false);
	});
});

describe('a refusal’s code', () => {
	it('that the menu doesn’t know, or names Object’s own keys, is unexpected', () => {
		expect(refusalOf('something_new')).toBe('failure.unexpected');
		expect(refusalOf('constructor')).toBe('failure.unexpected');
	});
});
