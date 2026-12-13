// "Play again" on a game's end: who sees it, as who sees the way back to the lobby, and what a press
// that didn't go through says, in the lobby's words, or nothing where it only came too late.
import type { ActionOutcome } from '@partydita/core';
import { AGAIN_ERROR_CODES } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { againNote, showsAgain } from './again';

const SEEN = { offered: true, leading: true, watching: false, early: false };

const refused = (code: string): ActionOutcome => ({ ok: false, why: 'refused', code });

describe('showsAgain', () => {
	it('shows to whoever leads the room’s flow with a seat in the game, where the app offers it', () => {
		expect(showsAgain(SEEN)).toBe(true);
	});

	it('shows to no one who only watches, nor to anyone who doesn’t lead, as the audience', () => {
		expect(showsAgain({ ...SEEN, watching: true })).toBe(false);
		expect(showsAgain({ ...SEEN, leading: false })).toBe(false);
	});

	it('shows nowhere the app doesn’t offer it, as on the night’s final, nor after an early end', () => {
		expect(showsAgain({ ...SEEN, offered: false })).toBe(false);
		expect(showsAgain({ ...SEEN, early: true })).toBe(false);
	});
});

describe('againNote', () => {
	it('says nothing once it went through, since the game starts again', () => {
		expect(againNote({ ok: true, answer: { t: 'ack', cid: 'cid-1' } })).toBeUndefined();
	});

	it('says nothing of a press that came too late, the podium over or moved on', () => {
		for (const code of ['no_game', 'wrong_phase', 'stale_action', 'stale']) {
			expect(againNote(refused(code)), code).toBeUndefined();
		}
	});

	it('says why in the lobby’s words, as of a start the room refused', () => {
		expect(againNote(refused('not_enough_players'))).toEqual({
			kind: 'refused',
			text: 'lobby.notEnough',
		});
		expect(againNote(refused('too_many_players'))).toEqual({
			kind: 'refused',
			text: 'lobby.tooMany',
		});
		expect(againNote(refused('not_host'))).toEqual({ kind: 'refused', text: 'lobby.notHost' });
		expect(againNote(refused('spectator'))).toEqual({
			kind: 'refused',
			text: 'kit.refused.watching',
		});
		expect(againNote(refused('servers_full'))).toEqual({
			kind: 'refused',
			text: 'room.serversFull',
		});
		expect(againNote(refused('rate_limited'))).toEqual({ kind: 'refused', text: 'failure.wait' });
	});

	it('has its own words for every code it may be refused with but those that come too late', () => {
		for (const code of AGAIN_ERROR_CODES) {
			const note = againNote(refused(code));
			if (code === 'no_game' || code === 'wrong_phase') expect(note, code).toBeUndefined();
			else expect(note, code).not.toEqual({ kind: 'refused', text: 'failure.unexpected' });
		}
	});

	it('is unexpected for a code this app doesn’t know', () => {
		expect(againNote(refused('podium_on_fire'))).toEqual({
			kind: 'refused',
			text: 'failure.unexpected',
		});
	});

	it('says it got no answer, with the way to send it again with the same id', () => {
		const retry = () => Promise.resolve<ActionOutcome>(refused('no_game'));
		expect(againNote({ ok: false, why: 'timed_out', retry })).toEqual({
			kind: 'unanswered',
			retry,
		});
		expect(againNote({ ok: false, why: 'offline', retry })).toEqual({ kind: 'unanswered', retry });
	});
});
