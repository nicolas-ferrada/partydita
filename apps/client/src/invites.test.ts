import {
	LOCALES,
	translator,
	type InviteOutcome,
	type RoomSnapshot,
	type Timers,
} from '@partydita/core';
import type { RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	createInviteNotes,
	INVITE_NOTE_MS,
	inviteWords,
	linkWords,
	offersInvite,
	type InviteNote,
} from './invites';

const LUNA = 'p-5b0f3c2e';

/** Luna's room, as a member, or from its audience. */
function room(audience: boolean): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'KMRT',
		seq: 1,
		step: 0,
		hostId: null,
		players: [],
		contentLocale: 'en',
		selectedGame: null,
		game: null,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: {
			top: [],
			last: null,
			invite: null,
			first: false,
			count: 0,
			hands: [],
			seats: 0,
			hostPicks: false,
		},
	};
	return {
		you: LUNA,
		seq: 1,
		view,
		private: null,
		online: [],
		...(audience ? { audience: { points: 0 } } : {}),
	};
}

describe('offersInvite', () => {
	it('lets a member invite, in the room, getting in, or after the stay', () => {
		expect(offersInvite('in', room(false))).toBe(true);
		expect(offersInvite('reconnecting', room(false))).toBe(true);
		expect(offersInvite('connecting', undefined)).toBe(true);
		expect(offersInvite('out', room(false))).toBe(true);
		expect(offersInvite('out', undefined)).toBe(true);
	});

	it('never lets the room’s audience invite, nor a player still at a live room’s door', () => {
		expect(offersInvite('in', room(true))).toBe(false);
		expect(offersInvite('out', room(true))).toBe(false);
		expect(offersInvite('door', undefined)).toBe(false);
	});
});

describe.each(LOCALES)('inviteWords in %s', (locale) => {
	const t = translator(locale);

	it('says the invitation was copied, or the code to tell where it failed', () => {
		expect(inviteWords({ t }, 'copied', 'KMRT')).toBe(t('room.inviteCopied'));
		expect(inviteWords({ t }, 'failed', 'KMRT')).toBe(t('room.inviteFailed', { code: 'KMRT' }));
		expect(inviteWords({ t }, 'failed', 'KMRT')).toContain('KMRT');
	});

	it('says nothing where the platform says it itself, or nothing went yet', () => {
		for (const outcome of ['dialog', 'shared', 'cancelled', undefined] as const)
			expect(inviteWords({ t }, outcome, 'KMRT')).toBe('');
	});
});

describe.each(LOCALES)('linkWords in %s', (locale) => {
	const t = translator(locale);

	it('says the link was copied, in words of its own, or the code to tell where it couldn’t', () => {
		expect(linkWords({ t }, true, 'KMRT')).toBe(t('room.linkCopied'));
		expect(linkWords({ t }, true, 'KMRT')).not.toBe(t('room.inviteCopied'));
		expect(linkWords({ t }, false, 'KMRT')).toBe(t('room.linkFailed', { code: 'KMRT' }));
		expect(linkWords({ t }, false, 'KMRT')).toContain('KMRT');
	});
});

/** Timers that run only when the test moves the time on. */
function fakeClock() {
	let now = 0;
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
		advance(ms: number) {
			now += ms;
			for (const [id, timer] of [...due].sort(([, a], [, b]) => a.at - b.at)) {
				if (timer.at > now) continue;
				due.delete(id);
				timer.run();
			}
		},
	};
}

/** An invite the test settles. */
function pending() {
	let settle: (outcome: InviteOutcome) => void = () => {};
	const sent = new Promise<InviteOutcome>((resolve) => (settle = resolve));
	return { sent, settle };
}

/** Lets the settled invites' callbacks run. */
const settled = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe('createInviteNotes', () => {
	it('shows a copied invite and a failed one, with the room’s code, for a few seconds', async () => {
		const clock = fakeClock();
		const notes = createInviteNotes(clock.timers);
		const seen: (InviteNote | null)[] = [];
		notes.subscribe((note) => seen.push(note));
		notes.follow('KMRT', Promise.resolve('copied'));
		await settled();
		expect(notes.state).toEqual({ outcome: 'copied', code: 'KMRT' });
		clock.advance(INVITE_NOTE_MS - 1);
		expect(notes.state).not.toBeNull();
		clock.advance(1);
		expect(notes.state).toBeNull();
		notes.follow('KMRT', Promise.resolve('failed'));
		await settled();
		expect(notes.state).toEqual({ outcome: 'failed', code: 'KMRT' });
		expect(seen).toEqual([
			null,
			{ outcome: 'copied', code: 'KMRT' },
			null,
			{ outcome: 'failed', code: 'KMRT' },
		]);
	});

	it('shows nothing where the platform says it itself, or the player closed the sheet', async () => {
		const notes = createInviteNotes(fakeClock().timers);
		for (const outcome of ['dialog', 'shared', 'cancelled'] as const) {
			notes.follow('KMRT', Promise.resolve(outcome));
			await settled();
			expect(notes.state).toBeNull();
		}
	});

	it('takes the last note away as the player invites again, and keeps the new one its time', async () => {
		const clock = fakeClock();
		const notes = createInviteNotes(clock.timers);
		notes.follow('KMRT', Promise.resolve('copied'));
		await settled();
		clock.advance(INVITE_NOTE_MS - 1);
		const again = pending();
		notes.follow('KMRT', again.sent);
		expect(notes.state).toBeNull();
		again.settle('failed');
		await settled();
		clock.advance(1);
		expect(notes.state).toEqual({ outcome: 'failed', code: 'KMRT' });
		clock.advance(INVITE_NOTE_MS - 1);
		expect(notes.state).toBeNull();
	});

	it('never shows an earlier press that settles after a later one', async () => {
		const notes = createInviteNotes(fakeClock().timers);
		const first = pending();
		const second = pending();
		notes.follow('KMRT', first.sent);
		notes.follow('QX7P', second.sent);
		second.settle('copied');
		await settled();
		first.settle('failed');
		await settled();
		expect(notes.state).toEqual({ outcome: 'copied', code: 'QX7P' });
	});
});
