import { describe, expect, it } from 'vitest';
import { AUDIENCE_INVITE_MS, audienceInviteEndsAt, raisedHand, roomAudience } from './audience';
import { ProtocolError } from './parse';

const ana = { id: 'a1b2c3d4-0000-4000-8000-000000000001', name: 'Ana' };
const beto = { id: 'a1b2c3d4-0000-4000-8000-000000000002', name: 'Beto' };
const empty = {
	top: [],
	last: null,
	invite: null,
	first: false,
	count: 0,
	hands: [],
	seats: 9,
	hostPicks: false,
};
const busy = {
	top: [
		{ ...ana, points: 120 },
		{ ...beto, points: 80 },
	],
	last: { game: 'quiz', key: '3', counts: [4, 1, 0, 2], value: 0 },
	invite: { ...beto, at: 1793551000000 },
	first: true,
	count: 7,
	hands: [
		{ ...ana, avatar: 'p:rabbit' },
		{ ...beto, avatar: null },
	],
	seats: 2,
	hostPicks: true,
};

const read = (value: unknown) => roomAudience(value, 'audience');

describe('roomAudience', () => {
	it('reads an empty audience, as a new room has', () => {
		expect(read(empty)).toEqual(empty);
	});

	it('reads its top, its last vote, the invitation, the door option, its hands and its seats', () => {
		expect(read(busy)).toEqual(busy);
	});

	it('reads who gives the places now, as the room says it', () => {
		expect(read({ ...busy, hostPicks: false }).hostPicks).toBe(false);
		expect(read({ ...empty, hostPicks: true }).hostPicks).toBe(true);
	});

	it('reads whether the door that’s on closes with the stream, and leaves it missing where it is', () => {
		expect(read({ ...busy, closesWithStream: true })).toEqual({ ...busy, closesWithStream: true });
		expect(read({ ...busy, closesWithStream: false }).closesWithStream).toBe(false);
		expect('closesWithStream' in read(busy)).toBe(false);
	});

	it('reads a Zapping vote’s key as it came', () => {
		const last = { game: 'shuffle', key: '3@1767225600000:1:0', counts: [0, 2], value: 7 };
		expect(read({ ...busy, last }).last).toEqual(last);
	});

	it('leaves out fields it doesn’t know, at any depth', () => {
		const extra = {
			...busy,
			mood: 'loud',
			top: busy.top.map((entry) => ({ ...entry, level: 3 })),
			last: { ...busy.last, voters: [ana.id] },
			invite: { ...busy.invite, by: ana.id },
			hands: busy.hands.map((hand) => ({ ...hand, platform: 'web' })),
		};
		expect(read(extra)).toEqual(busy);
	});

	it('refuses an off-shape audience', () => {
		const offShape = [
			undefined,
			null,
			[],
			{},
			{ count: 3 },
			...Object.keys(empty).map((key) => ({ ...busy, [key]: undefined })),
			{ ...busy, top: null },
			{ ...busy, top: [{ ...ana }] },
			{ ...busy, top: [{ ...ana, points: '120' }] },
			{ ...busy, top: [{ id: ana.id, points: 120 }] },
			{ ...busy, last: { ...busy.last, game: undefined } },
			{ ...busy, last: { ...busy.last, key: 3 } },
			{ ...busy, last: { ...busy.last, counts: { a: 4 } } },
			{ ...busy, last: { ...busy.last, counts: [4, '1'] } },
			{ ...busy, last: { ...busy.last, value: undefined } },
			{ ...busy, last: { ...busy.last, value: 'B' } },
			{ ...busy, invite: { ...busy.invite, at: undefined } },
			{ ...busy, invite: { ...busy.invite, at: '1793551000000' } },
			{ ...busy, invite: { at: 1793551000000, name: 'Beto' } },
			{ ...busy, first: 'yes' },
			{ ...busy, first: null },
			{ ...busy, count: '7' },
			{ ...busy, hands: null },
			{ ...busy, hands: [{ ...ana }] },
			{ ...busy, hands: [{ ...ana, avatar: 3 }] },
			{ ...busy, seats: null },
			{ ...busy, hostPicks: 'yes' },
			{ ...busy, hostPicks: null },
			{ ...busy, hostPicks: 1 },
			{ ...busy, closesWithStream: 'yes' },
			{ ...busy, closesWithStream: null },
		];
		for (const value of offShape) expect(() => read(value)).toThrow(ProtocolError);
	});

	it('never names a value in its failure, which can hold a player’s data', () => {
		try {
			read({ ...busy, hands: [{ ...ana, avatar: 3 }] });
			expect.unreachable();
		} catch (error) {
			expect((error as ProtocolError).at).toBe('audience.hands[0].avatar');
			expect((error as ProtocolError).message).not.toContain(ana.name);
		}
	});
});

describe('raisedHand', () => {
	it('reads a hand, with or without an avatar', () => {
		const hand = { ...ana, avatar: null };
		expect(raisedHand(hand, 'hand')).toEqual(hand);
		expect(raisedHand({ ...hand, avatar: 'u:1k9xq3zf' }, 'hand').avatar).toBe('u:1k9xq3zf');
	});

	it('refuses an off-shape hand', () => {
		for (const value of [null, { ...ana }, { name: 'Ana', avatar: null }, { ...ana, avatar: 1 }]) {
			expect(() => raisedHand(value, 'hand')).toThrow(ProtocolError);
		}
	});
});

describe('an invitation’s time', () => {
	it('lasts the two minutes the contract documents', () => {
		expect(AUDIENCE_INVITE_MS).toBe(2 * 60 * 1000);
	});

	it('ends that long after the host made it, on the server’s clock', () => {
		expect(audienceInviteEndsAt(busy.invite)).toBe(busy.invite.at + AUDIENCE_INVITE_MS);
	});
});
