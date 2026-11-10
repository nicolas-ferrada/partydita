import type { RoomSnapshot } from '@partydita/core';
import type { RoomPlayer, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { isLive, streamsHere } from './liveRoom';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';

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

/** Luna's room, with Sol, each streaming or not. */
function room(luna: Partial<RoomPlayer>, sol: Partial<RoomPlayer>): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 1,
		step: 0,
		hostId: LUNA,
		players: [player(LUNA, 'Luna', luna), player(SOL, 'Sol', sol)],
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
	return { you: LUNA, seq: 1, view, private: null, online: [LUNA, SOL] };
}

describe('a live room', () => {
	it('is live while anyone in it streams, the player included, as its view says', () => {
		expect(isLive(room({}, {}))).toBe(false);
		expect(isLive(room({}, { live: true }))).toBe(true);
		expect(isLive(room({ live: true }, {}))).toBe(true);
	});

	it('isn’t live with no room to tell', () => {
		expect(isLive(undefined)).toBe(false);
	});

	it('says whether the player themselves streams there, and only them', () => {
		expect(streamsHere(room({ live: true }, {}))).toBe(true);
		expect(streamsHere(room({}, { live: true }))).toBe(false);
		expect(streamsHere(room({}, {}))).toBe(false);
		expect(streamsHere(undefined)).toBe(false);
	});

	it('follows the audience’s view too, where the player is no member', () => {
		const watching = { ...room({}, { live: true }), you: 'p-audience', audience: { points: 0 } };
		expect(isLive(watching)).toBe(true);
		expect(streamsHere(watching)).toBe(false);
	});
});
