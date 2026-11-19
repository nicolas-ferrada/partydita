import type { RoomSnapshot, ServerClock, Timers } from '@partydita/core';
import {
	AUDIENCE_INVITE_MS,
	type RoomAudience,
	type RoomPlayer,
	type RoomView,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { audienceCardOf, readAsInvitationEnds } from './inAudience';

const LUNA = 'p-5b0f3c2e';
const BETO = 'p-9e4a1b77';
const CARO = 'p-1c2d3e4f';
const BOT = '@bot:1';
/** When the host made the invitation, on the server's clock. */
const AT = Date.UTC(2026, 10, 10, 20);

const player = (id: string, name: string, extra: Partial<RoomPlayer> = {}): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
	...extra,
});

const AUDIENCE: RoomAudience = {
	top: [],
	last: null,
	invite: null,
	first: false,
	count: 2,
	hands: [],
	seats: 3,
	hostPicks: false,
};

/**
 * Luna's room as Beto sees it from its audience, with `points` of his own, the view's audience
 * changed by `audience`, and its members `players`.
 */
function inAudience(
	audience: Partial<RoomAudience> = {},
	{ points = 0, players = [player(LUNA, 'Luna')] } = {},
): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 4,
		step: 0,
		hostId: LUNA,
		players,
		contentLocale: 'en',
		selectedGame: null,
		game: null,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: { ...AUDIENCE, ...audience },
	};
	return { you: BETO, seq: 4, view, private: null, online: [LUNA], audience: { points } };
}

const hand = (id: string, name: string) => ({ id, name, avatar: null });

describe('the audience’s card', () => {
	it('is only for a player in the room’s audience', () => {
		const { you, seq, view, private: hidden, online } = inAudience();
		const member: RoomSnapshot = { you, seq, view, private: hidden, online };
		expect(audienceCardOf({ ...member, you: LUNA }, AT)).toBeUndefined();
		expect(audienceCardOf(inAudience(), AT)).toBeDefined();
	});

	it('shows the player’s points as the room last sent them', () => {
		expect(audienceCardOf(inAudience({}, { points: 0 }), AT)?.points).toBe(0);
		expect(audienceCardOf(inAudience({}, { points: 1250 }), AT)?.points).toBe(1250);
	});

	it('takes a free seat where the view says the audience takes them, and raises the hand where the host picks', () => {
		expect(audienceCardOf(inAudience({ hostPicks: false }), AT)?.play).toBe('take');
		expect(audienceCardOf(inAudience({ hostPicks: true }), AT)?.play).toBe('raise');
	});

	it('takes nothing where the audience takes the seats and the room has none to give', () => {
		expect(audienceCardOf(inAudience({ hostPicks: false, seats: 0 }), AT)?.play).toBe('none');
	});

	it('still raises the hand where the host picks and the room has no seat to give', () => {
		expect(audienceCardOf(inAudience({ hostPicks: true, seats: 0 }), AT)?.play).toBe('raise');
	});

	it('says the room is full while it has no seat to give, as the view counts them', () => {
		expect(audienceCardOf(inAudience({ seats: 0 }), AT)?.full).toBe(true);
		expect(audienceCardOf(inAudience({ seats: 1 }), AT)?.full).toBe(false);
	});

	it('follows the view’s raised hands for the player’s own, while the host picks', () => {
		const others = [hand(CARO, 'Caro')];
		expect(audienceCardOf(inAudience({ hostPicks: true, hands: others }), AT)?.asked).toBe(false);
		const mine = [hand(CARO, 'Caro'), hand(BETO, 'Beto')];
		expect(audienceCardOf(inAudience({ hostPicks: true, hands: mine }), AT)?.asked).toBe(true);
	});

	it('asks nothing with a hand left up once the host no longer picks, and takes a free seat', () => {
		const mine = [hand(BETO, 'Beto')];
		const after = audienceCardOf(inAudience({ hostPicks: false, hands: mine }), AT);
		expect(after?.asked).toBe(false);
		expect(after?.play).toBe('take');
		const full = audienceCardOf(inAudience({ hostPicks: false, hands: mine, seats: 0 }), AT);
		expect(full?.asked).toBe(false);
		expect(full?.play).toBe('none');
	});

	it('says nobody is playing while no person is one of the room’s members, bots aside', () => {
		const none = inAudience({}, { players: [] });
		const bots = inAudience({}, { players: [player(BOT, 'Pixel', { platform: 'bot' })] });
		const away = inAudience({}, { players: [player(LUNA, 'Luna')] });
		expect(audienceCardOf(none, AT)?.nobody).toBe(true);
		expect(audienceCardOf(bots, AT)?.nobody).toBe(true);
		expect(audienceCardOf({ ...away, online: [] }, AT)?.nobody).toBe(false);
	});
});

describe('the host’s invitation on the audience’s card', () => {
	const invited = inAudience({ invite: { id: BETO, name: 'Beto', at: AT } });

	it('shows to the invited while it lasts, on the server’s clock', () => {
		expect(audienceCardOf(invited, AT)?.invited).toBe(true);
		expect(audienceCardOf(invited, AT + AUDIENCE_INVITE_MS - 1)?.invited).toBe(true);
		expect(audienceCardOf(invited, AT + AUDIENCE_INVITE_MS)?.invited).toBe(false);
	});

	it('never shows to anyone else in the audience', () => {
		const other = inAudience({ invite: { id: CARO, name: 'Caro', at: AT } });
		expect(audienceCardOf(other, AT)?.invited).toBe(false);
	});

	it('doesn’t show before the server’s clock is known', () => {
		expect(audienceCardOf(invited, null)?.invited).toBe(false);
	});

	/**
	 * The device's time, which timers run on only as the test moves it on, and the server's clock
	 * as the connection estimates it, the device's time plus an offset, which a new estimate moves.
	 */
	function fakeTime(serverStart: number) {
		let device = 0;
		let offset = serverStart;
		let last = 0;
		const due = new Map<number, { readonly at: number; readonly run: () => void }>();
		const timers: Timers = {
			setTimeout(run, ms) {
				due.set(++last, { at: device + ms, run });
				return last;
			},
			clearTimeout(id) {
				due.delete(id);
			},
		};
		const clock: ServerClock = { now: () => device + offset };
		return {
			clock,
			timers,
			pending: () => due.size,
			/** Moves the time on until the server's clock reads `to`, running each timer due. */
			advanceTo(to: number) {
				const until = to - offset;
				for (;;) {
					const found = [...due]
						.filter(([, timer]) => timer.at <= until)
						.sort(([, a], [, b]) => a.at - b.at)[0];
					if (!found) break;
					due.delete(found[0]);
					device = found[1].at;
					found[1].run();
				}
				device = until;
			},
			/** A new estimate of the server's clock, which moves it with no time passing. */
			estimate(to: number) {
				offset = to - device;
			},
		};
	}

	it('reads the clock again as the invitation stops showing, and the card no longer shows it', () => {
		const time = fakeTime(AT + 1_000);
		const shown: boolean[] = [];
		const read = () => shown.push(audienceCardOf(invited, time.clock.now())?.invited ?? false);
		readAsInvitationEnds(invited, time.clock, read, time.timers);
		read();
		time.advanceTo(AT + AUDIENCE_INVITE_MS - 1);
		expect(shown).toEqual([true]);
		time.advanceTo(AT + AUDIENCE_INVITE_MS + 100);
		expect(shown).toEqual([true, false]);
		expect(time.pending()).toBe(0);
	});

	it('reads again later where a new estimate moved the server’s clock back', () => {
		const time = fakeTime(AT + 1_000);
		const shown: boolean[] = [];
		const read = () => shown.push(audienceCardOf(invited, time.clock.now())?.invited ?? false);
		readAsInvitationEnds(invited, time.clock, read, time.timers);
		time.estimate(AT);
		time.advanceTo(AT + AUDIENCE_INVITE_MS - 500);
		expect(shown).toEqual([true]);
		time.advanceTo(AT + AUDIENCE_INVITE_MS + 100);
		expect(shown).toEqual([true, false]);
	});

	it('stops reading as the card stops waiting on it', () => {
		const time = fakeTime(AT + 1_000);
		let reads = 0;
		const stop = readAsInvitationEnds(invited, time.clock, () => (reads += 1), time.timers);
		stop();
		time.advanceTo(AT + AUDIENCE_INVITE_MS + 100);
		expect(reads).toBe(0);
	});

	it('waits on nothing without an invitation to the player', () => {
		const time = fakeTime(AT);
		const other = inAudience({ invite: { id: CARO, name: 'Caro', at: AT } });
		readAsInvitationEnds(other, time.clock, () => {}, time.timers);
		readAsInvitationEnds(inAudience(), time.clock, () => {}, time.timers);
		expect(time.pending()).toBe(0);
	});
});
